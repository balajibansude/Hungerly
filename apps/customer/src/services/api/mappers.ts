import type {
  Address,
  Category,
  Food,
  FoodType,
  Menu,
  Money,
  OrderDeliveryAddress,
  OrderStatus,
  OrderSummary,
  PriceLevel,
  Restaurant,
  RestaurantSummary,
} from '@hungerly/types';

import type { OrderDetails, OrderReview, RiderStage } from '../contracts';
import type {
  WireAddress,
  WireBill,
  WireMenu,
  WireMenuItem,
  WireMoney,
  WireOrderDetail,
  WireOrderSummary,
  WireRestaurant,
  WireRestaurantSummary,
  WireReview,
  WireZoneOffers,
} from './wire';

/** Pure functions from the API's snake_case JSON to the app's domain types. */

export const inr = (amountMinor: number): Money => ({ amountMinor, currency: 'INR' });
export const toMoney = (m: WireMoney | null | undefined): Money => inr(m?.amount_minor ?? 0);

const FOOD_TYPES: readonly FoodType[] = ['veg', 'non_veg', 'egg', 'jain'];
const toFoodType = (value: string): FoodType =>
  (FOOD_TYPES as readonly string[]).includes(value) ? (value as FoodType) : 'veg';

const toPriceLevel = (value: number): PriceLevel => (value <= 1 ? 1 : value >= 3 ? 3 : 2);

export function toRestaurantSummary(r: WireRestaurantSummary): RestaurantSummary {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    cuisines: r.cuisines,
    image: { uri: r.image_url ?? '', alt: `${r.name}` },
    ...(r.logo_url ? { logo: { uri: r.logo_url, alt: `${r.name} logo` } } : {}),
    rating: { average: r.rating.average, count: r.rating.count },
    deliveryTimeMinutes: { min: r.delivery_time_minutes.min, max: r.delivery_time_minutes.max },
    distanceMeters: r.distance_m ?? 0,
    priceLevel: toPriceLevel(r.price_level),
    costForTwo: toMoney(r.cost_for_two),
    isOpen: r.is_open,
    isPureVeg: r.is_pure_veg,
    // Our menus have no Jain marking yet; never inferred from dish names.
    hasJainItems: false,
  };
}

/**
 * Delivery fee estimate for a distance, from the zone's published terms: a base fee for the
 * first `base_distance_m`, then `per_100m_fee_minor` per 100 m counted to the metre. The
 * server's bill (late-night/rain fees, free-delivery amount) is what the customer pays.
 */
export function estimateDeliveryFee(terms: WireZoneOffers | null, distanceM: number | null): Money {
  if (!terms || distanceM === null) return inr(0);
  if (terms.free_delivery_until) return inr(0);
  const extra = Math.max(0, distanceM - terms.base_distance_m);
  return inr(terms.base_fee_minor + Math.floor((extra * terms.per_100m_fee_minor + 50) / 100));
}

export function toRestaurant(r: WireRestaurant, terms: WireZoneOffers | null): Restaurant {
  return {
    ...toRestaurantSummary(r),
    description: r.description ?? '',
    locality: r.locality,
    deliveryFee: estimateDeliveryFee(terms, r.distance_m),
    minimumOrder: toMoney(r.minimum_order),
  };
}

export function toFood(m: WireMenuItem, restaurantId: string): Food {
  return {
    id: m.id,
    restaurantId,
    categoryId: m.category_id,
    name: m.name,
    description: m.description ?? '',
    price: toMoney(m.price),
    foodType: toFoodType(m.food_type),
    ...(m.image_url ? { image: { uri: m.image_url, alt: m.name } } : {}),
    isAvailable: m.is_available,
    isBestseller: m.is_bestseller,
    optionGroups: m.option_groups.map((g) => ({
      id: g.id,
      name: g.name,
      minSelect: g.min_select,
      maxSelect: g.max_select,
      options: g.options.map((o) => ({
        id: o.id,
        name: o.name,
        priceDelta: toMoney(o.price_delta),
        isAvailable: o.is_available,
      })),
    })),
  };
}

export function toMenu(menu: WireMenu): Menu {
  return {
    restaurantId: menu.restaurant_id,
    categories: menu.categories.map((c) => ({
      id: c.id,
      name: c.name,
      foods: c.foods.map((f) => toFood(f, menu.restaurant_id)),
    })),
  };
}

export function toCategory(c: { slug: string; name: string; id?: string; image_url?: string | null }): Category {
  return {
    id: c.id ?? c.slug,
    slug: c.slug,
    name: c.name,
    ...(c.image_url ? { image: { uri: c.image_url, alt: c.name } } : {}),
  };
}

export function toAddress(a: WireAddress): Address {
  return {
    id: a.id,
    label: a.label,
    line1: a.line1,
    ...(a.line2 ? { line2: a.line2 } : {}),
    ...(a.landmark ? { landmark: a.landmark } : {}),
    locality: a.locality,
    city: a.city,
    postalCode: a.postal_code,
    location: { lat: a.location.lat, lng: a.location.lng },
  };
}

const ORDER_STATUSES: readonly OrderStatus[] = [
  'pending_payment',
  'placed',
  'preparing',
  'ready_for_pickup',
  'picked_up',
  'delivered',
  'cancelled',
];
export const toOrderStatus = (value: string): OrderStatus =>
  (ORDER_STATUSES as readonly string[]).includes(value) ? (value as OrderStatus) : 'placed';

export function toOrderSummary(o: WireOrderSummary, deliveryAddress?: OrderDeliveryAddress): OrderSummary {
  return {
    id: o.id,
    orderNumber: o.order_number,
    restaurantId: o.restaurant_id,
    restaurantName: o.restaurant_name ?? 'Restaurant',
    status: toOrderStatus(o.status),
    lines: o.lines.map((l) => ({ name: l.name, quantity: l.quantity, lineTotal: toMoney(l.line_total) })),
    total: toMoney(o.total),
    placedAt: o.placed_at,
    ...(deliveryAddress ? { deliveryAddress } : {}),
  };
}

export function toBill(b: WireBill): OrderDetails['bill'] {
  return {
    subtotal: inr(b.subtotal_minor),
    packagingFee: inr(b.packaging_fee_minor),
    deliveryFee: inr(b.delivery_fee_minor),
    nightFee: inr(b.night_fee_minor),
    rainFee: inr(b.rain_fee_minor),
    platformFee: inr(b.platform_fee_minor),
    tax: inr(b.tax_minor),
    discount: inr(b.discount_minor),
    tip: inr(b.tip_minor),
    penaltyFee: inr(b.penalty_fee_minor),
    total: inr(b.total_minor),
  };
}

const RIDER_STAGES: readonly RiderStage[] = [
  'accepted',
  'arrived_at_restaurant',
  'picked_up',
  'on_the_way',
  'arrived_at_customer',
  'returning',
];

export function toReview(r: WireReview): OrderReview {
  return { rating: r.rating, comment: r.comment, createdAt: r.created_at, reply: r.reply_text };
}

/** The snapshot keeps what the order was delivered to; a missing location stays unknown. */
function toOrderAddress(a: WireOrderDetail['delivery_address'], fallback?: OrderDeliveryAddress): OrderDeliveryAddress | undefined {
  if (fallback) return fallback;
  if (!a?.line1) return undefined;
  const label = a.label === 'home' || a.label === 'work' ? a.label : 'other';
  return {
    label,
    line1: a.line1,
    ...(a.line2 ? { line2: a.line2 } : {}),
    ...(a.landmark ? { landmark: a.landmark } : {}),
    locality: a.locality ?? '',
    city: a.city ?? '',
    postalCode: a.postal_code ?? '',
    // The customer API returns the address text, not its map point.
    location: { lat: 0, lng: 0 },
  };
}

export function toOrderDetails(
  o: WireOrderDetail,
  review: { review: WireReview | null; can_review: boolean } | null,
  knownAddress?: OrderDeliveryAddress,
): OrderDetails {
  const stage = o.delivery?.status;
  const address = toOrderAddress(o.delivery_address, knownAddress);
  return {
    ...toOrderSummary(o, address),
    paymentMethod: o.payment_method,
    bill: toBill(o.bill),
    deliveryCode: o.delivery_otp,
    rider:
      o.delivery && stage && (RIDER_STAGES as readonly string[]).includes(stage)
        ? {
            firstName: o.delivery.partner.first_name,
            vehicleType: o.delivery.partner.vehicle_type,
            maskedPhone: o.delivery.partner.masked_phone,
            stage: stage as RiderStage,
          }
        : null,
    timeline: o.timeline.map((t) => ({ status: toOrderStatus(t.status), at: t.at })),
    estimatedDeliveryAt: o.estimated_delivery_at,
    cancellable: o.cancellable,
    review: review?.review ? toReview(review.review) : null,
    canReview: review?.can_review ?? false,
  };
}
