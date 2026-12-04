import type { FavoritesService, OfferListing, OfferService } from '../contracts';
import type { ApiContext } from './context';
import { translated } from './errors';
import { inr, toRestaurantSummary } from './mappers';
import type { WireRestaurantSummary, WireZoneOffers } from './wire';

/** Favourite restaurants (`/customer/favorites`, idempotent add/remove). */
export function createApiFavoritesService(ctx: ApiContext): FavoritesService {
  return {
    list: () =>
      translated(async () => {
        const at = await ctx.browseLocation();
        const res = await ctx.http.request<{ items: WireRestaurantSummary[] }>('GET', '/customer/favorites', {
          query: { lat: at.lat, lng: at.lng },
        });
        return res.items.map(toRestaurantSummary);
      }),
    add: (restaurantId) =>
      translated(async () => {
        await ctx.http.request('PUT', `/customer/favorites/${encodeURIComponent(restaurantId)}`);
      }),
    remove: (restaurantId) =>
      translated(async () => {
        await ctx.http.request('DELETE', `/customer/favorites/${encodeURIComponent(restaurantId)}`);
      }),
  };
}

/** One kind of offer. New kinds (e.g. restaurant coupons) are added as another source. */
export type OfferSource = (ctx: ApiContext) => Promise<OfferListing[]>;

/** "20 Nov 2026" from an India date "2026-11-20". */
const formatIndiaDate = (isoDate: string) =>
  new Date(`${isoDate}T00:00:00+05:30`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });

/** The zone's delivery offers, as published on `/catalog/home` (`offers`). */
export function zoneDeliveryOffers(terms: WireZoneOffers | null): OfferListing[] {
  if (!terms) return [];
  const listings: OfferListing[] = [];
  if (terms.free_delivery_until) {
    listings.push({
      offer: {
        id: `zone-free-delivery-${terms.free_delivery_until}`,
        label: 'Free delivery on every order',
        description: `No delivery fee on any order until ${formatIndiaDate(terms.free_delivery_until)}`,
        rule: { kind: 'free_delivery', minimumOrder: inr(0) },
        // The offer runs to the end of its last India day.
        endsAt: new Date(`${terms.free_delivery_until}T23:59:59+05:30`).toISOString(),
      },
    });
  }
  if (terms.free_delivery_above_minor !== null && terms.free_delivery_above_minor > 0) {
    const min = inr(terms.free_delivery_above_minor);
    listings.push({
      offer: {
        id: `zone-free-delivery-above-${terms.free_delivery_above_minor}`,
        label: 'Free delivery on bigger orders',
        description: `No delivery fee when your items add up to ₹${(min.amountMinor / 100).toFixed(0)} or more`,
        rule: { kind: 'free_delivery', minimumOrder: min },
      },
    });
  }
  return listings;
}

export const zoneOfferSource: OfferSource = async (ctx) =>
  zoneDeliveryOffers(await ctx.zoneTerms(await ctx.browseLocation()));

/** A restaurant coupon as `GET /customer/coupons` returns it (one row per coupon and restaurant). */
export interface WireCustomerCoupon {
  id: string;
  code: string;
  title: string;
  description: string;
  label: string;
  discount: { type: 'percent' | 'flat'; percent_bps: number | null; max_discount_minor: number | null; amount_minor: number | null };
  min_order_minor: number;
  starts_at: string;
  ends_at: string;
  uses_left: number | null;
  applies_to_some_items: boolean;
  restaurant: { id: string; name: string; image_url: string | null };
}

/** Restaurant coupons as offers. The code is applied at checkout (`PUT /customer/cart/coupon`); the server decides. */
export function couponOffers(items: WireCustomerCoupon[]): OfferListing[] {
  return items.map((c) => {
    const minimumOrder = inr(c.min_order_minor);
    const rule =
      c.discount.type === 'flat'
        ? { kind: 'flat' as const, amount: inr(c.discount.amount_minor ?? 0), minimumOrder }
        : {
            kind: 'percent' as const,
            percentBps: c.discount.percent_bps ?? 0,
            ...(c.discount.max_discount_minor !== null ? { maxDiscount: inr(c.discount.max_discount_minor) } : {}),
            minimumOrder,
          };
    const notes = [c.description, c.applies_to_some_items ? 'On selected dishes only.' : '', c.uses_left !== null ? `You can use it ${c.uses_left} more time${c.uses_left === 1 ? '' : 's'}.` : '']
      .filter(Boolean)
      .join(' ');
    return {
      offer: {
        id: `coupon-${c.id}-${c.restaurant.id}`,
        label: `${c.label} · ${c.code}`,
        description: notes || c.title,
        code: c.code,
        restaurantId: c.restaurant.id,
        rule,
        startsAt: c.starts_at,
        endsAt: c.ends_at,
      },
      restaurant: {
        id: c.restaurant.id,
        name: c.restaurant.name,
        ...(c.restaurant.image_url ? { image: { uri: c.restaurant.image_url, alt: c.restaurant.name } } : {}),
      },
    };
  });
}

/** Coupons of the restaurants around the customer (needs a signed-in customer; signed out it simply adds none). */
export const couponOfferSource: OfferSource = async (ctx) => {
  const at = await ctx.browseLocation();
  const res = await ctx.http.request<{ items: WireCustomerCoupon[] }>('GET', '/customer/coupons', {
    query: { lat: at.lat, lng: at.lng },
  });
  return couponOffers(res.items);
};

/** Offers from every source; a failing source never hides the others. */
export function createApiOfferService(ctx: ApiContext, sources: OfferSource[] = [zoneOfferSource, couponOfferSource]): OfferService {
  return {
    listAvailable: () =>
      translated(async () => {
        const results = await Promise.allSettled(sources.map((source) => source(ctx)));
        const fulfilled = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
        if (fulfilled.length === 0) {
          const failed = results.find((r) => r.status === 'rejected');
          if (failed && failed.status === 'rejected') throw failed.reason;
        }
        return fulfilled;
      }),
  };
}
