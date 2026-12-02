import type { Category, RestaurantSummary } from '@hungerly/types';

import type {
  CatalogService,
  FoodService,
  FoodWithRestaurant,
  OfferService,
  RestaurantQuery,
  RestaurantService,
} from '../contracts';
import type { ApiContext } from './context';
import { translated } from './errors';
import { toCategory, toFood, toMenu, toRestaurantSummary } from './mappers';
import type { WireDishWithRestaurant, WireHome, WireMenu, WireMenuItem, WirePricing, WireRestaurantSummary } from './wire';

/** Catalog, restaurants and dishes over the public `/catalog/*` endpoints. */

interface RestaurantListResponse {
  items: WireRestaurantSummary[];
  serviceable: boolean;
  next_cursor: string | null;
}

const slugify = (name: string) =>
  name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** Filters the API can't apply itself (it filters by veg, cuisine and text). */
function applyClientFilters(items: RestaurantSummary[], query: RestaurantQuery): RestaurantSummary[] {
  return items
    .filter((r) => !query.nonVeg || !r.isPureVeg)
    .filter((r) => !query.jain || r.hasJainItems === true)
    .filter((r) => query.minRating === undefined || r.rating.average >= query.minRating)
    .filter(
      (r) => query.maxDeliveryMinutes === undefined || r.deliveryTimeMinutes.max <= query.maxDeliveryMinutes,
    )
    .filter((r) => !query.hasOffer || r.offer !== undefined);
}

export function createApiRestaurantService(ctx: ApiContext): RestaurantService & {
  /** Cuisine name → API slug (from `/catalog/cuisines`, cached). */
  cuisineSlug(name: string): Promise<string>;
} {
  let cuisines: Promise<{ id: string; name: string; slug: string }[]> | null = null;
  const loadCuisines = () => {
    cuisines ??= ctx.http
      .request<{ id: string; name: string; slug: string }[]>('GET', '/catalog/cuisines', { anonymous: true })
      .catch((error: unknown) => {
        cuisines = null;
        throw error;
      });
    return cuisines;
  };

  const service = {
    async cuisineSlug(name: string) {
      const list = await loadCuisines().catch(() => []);
      const wanted = name.trim().toLowerCase();
      return list.find((c) => c.name.toLowerCase() === wanted || c.slug === wanted)?.slug ?? slugify(name);
    },

    list: (query: RestaurantQuery = {}) =>
      translated(async () => {
        const at = await ctx.browseLocation();
        const cuisine = query.cuisine ? await service.cuisineSlug(query.cuisine) : undefined;
        const res = await ctx.http.request<RestaurantListResponse>('GET', '/catalog/restaurants', {
          query: {
            lat: at.lat,
            lng: at.lng,
            veg_only: query.pureVeg ? true : undefined,
            cuisine,
            sort: query.sort ?? 'relevance',
            limit: Math.min(query.limit ?? 50, 50),
          },
          anonymous: true,
        });
        const items = applyClientFilters(res.items.map(toRestaurantSummary), query);
        return { items, nextCursor: res.next_cursor };
      }),

    get: (id: string) => translated(() => ctx.restaurant(id, { fresh: true })),

    getMenu: (id: string) =>
      translated(async () =>
        toMenu(
          await ctx.http.request<WireMenu>('GET', `/catalog/restaurants/${encodeURIComponent(id)}/menu`, {
            anonymous: true,
          }),
        ),
      ),
  };
  return service;
}

/** Dishes carry their full restaurant (open state, minimum order) so cards can add to the cart. */
async function withRestaurants(ctx: ApiContext, dishes: WireDishWithRestaurant[]): Promise<FoodWithRestaurant[]> {
  const ids = [...new Set(dishes.map((d) => d.restaurant.id))];
  const restaurants = new Map(
    await Promise.all(
      ids.map(async (id) => [id, await ctx.restaurant(id).catch(() => null)] as const),
    ),
  );
  return dishes.flatMap((d) => {
    const restaurant = restaurants.get(d.restaurant.id);
    return restaurant ? [{ food: toFood(d, d.restaurant.id), restaurant }] : [];
  });
}

export function createApiCatalogService(
  ctx: ApiContext,
  deps: { offers: OfferService },
): CatalogService {
  return {
    getHomeFeed: () =>
      translated(async () => {
        const at = await ctx.browseLocation();
        const where = { lat: at.lat, lng: at.lng };
        const [home, nearby, promotions] = await Promise.all([
          ctx.http.request<WireHome>('GET', '/catalog/home', { query: where, anonymous: true }),
          ctx.http.request<RestaurantListResponse>('GET', '/catalog/restaurants', {
            query: { ...where, sort: 'distance', limit: 10 },
            anonymous: true,
          }),
          deps.offers.listAvailable().catch(() => []),
        ]);
        const categories: Category[] = home.cuisines.map(toCategory);
        return {
          categories,
          promotions,
          popularFoods: await withRestaurants(ctx, home.dishes.slice(0, 8)),
          nearby: nearby.items.slice(0, 5).map(toRestaurantSummary),
        };
      }),

    listCuisines: () =>
      translated(async () => {
        const at = await ctx.browseLocation();
        const [all, home] = await Promise.all([
          ctx.http.request<{ id: string; name: string; slug: string }[]>('GET', '/catalog/cuisines', {
            anonymous: true,
          }),
          ctx.http
            .request<WireHome>('GET', '/catalog/home', { query: { lat: at.lat, lng: at.lng }, anonymous: true })
            .catch(() => null),
        ]);
        // Photos come from the best restaurant serving each cuisine nearby, when there is one.
        const images = new Map((home?.cuisines ?? []).map((c) => [c.slug, c.image_url]));
        return all.map((c) => toCategory({ ...c, image_url: images.get(c.slug) ?? null }));
      }),

    search: (query) =>
      translated(async () => {
        const term = query.trim();
        // The API searches from two characters; one letter matches too much to be useful.
        if (term.length < 2) return { restaurants: [], foods: [] };
        const at = await ctx.browseLocation();
        const where = { lat: at.lat, lng: at.lng, q: term.slice(0, 60) };
        const [restaurants, dishes] = await Promise.all([
          ctx.http.request<RestaurantListResponse>('GET', '/catalog/restaurants', {
            query: { ...where, limit: 30 },
            anonymous: true,
          }),
          ctx.http.request<{ items: WireDishWithRestaurant[] }>('GET', '/catalog/dishes', {
            query: { ...where, limit: 30 },
            anonymous: true,
          }),
        ]);
        return {
          restaurants: restaurants.items.map(toRestaurantSummary),
          foods: await withRestaurants(ctx, dishes.items),
        };
      }),

    listDeals: () =>
      translated(async () => {
        const at = await ctx.browseLocation();
        // Always empty today: menu items have no "was" price yet (see the endpoint's docs).
        const res = await ctx.http.request<{ items: WireDishWithRestaurant[] }>('GET', '/catalog/deals', {
          query: { lat: at.lat, lng: at.lng },
          anonymous: true,
        });
        return withRestaurants(ctx, res.items);
      }),

    getPricingConfig: () =>
      translated(async () => {
        const at = await ctx.browseLocation();
        const res = await ctx.http.request<WirePricing>('GET', '/catalog/pricing', {
          query: { lat: at.lat, lng: at.lng },
          anonymous: true,
        });
        const n = res.night_charge;
        return {
          nightCharge: {
            // A running free-delivery offer can waive the night fee; then nothing is added.
            enabled: n.enabled && !n.waived_by_offer,
            isNightNow: n.is_night_now,
            chargeType: n.charge_type,
            amountMinor: n.amount_minor,
            percentBps: n.percent_bps,
            nightStart: n.night_start,
            nightEnd: n.night_end,
          },
        };
      }),
  };
}

export function createApiFoodService(ctx: ApiContext): FoodService {
  return {
    get: (foodId) =>
      translated(async () => {
        const dish = await ctx.http.request<WireMenuItem & { restaurant_id: string }>(
          'GET',
          `/catalog/dishes/${encodeURIComponent(foodId)}`,
          { anonymous: true },
        );
        const restaurant = await ctx.restaurant(dish.restaurant_id);
        return { food: toFood(dish, dish.restaurant_id), restaurant };
      }),
  };
}
