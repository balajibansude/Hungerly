/**
 * The SwadNow API's JSON (snake_case), as the customer endpoints return it. Only the fields
 * the app reads are listed. Mapping to domain types happens in `mappers.ts`.
 */

export interface WireMoney {
  amount_minor: number;
  currency: string;
}

export interface WireRestaurantSummary {
  id: string;
  slug: string;
  name: string;
  cuisines: string[];
  image_url: string | null;
  logo_url: string | null;
  rating: { average: number; count: number };
  delivery_time_minutes: { min: number; max: number };
  distance_m: number | null;
  price_level: number;
  cost_for_two: WireMoney;
  is_open: boolean;
  is_pure_veg: boolean;
}

export interface WireRestaurant extends WireRestaurantSummary {
  description: string | null;
  locality: string;
  minimum_order: WireMoney;
  packaging_fee: WireMoney;
}

export interface WireOption {
  id: string;
  name: string;
  price_delta: WireMoney;
  is_available: boolean;
}

export interface WireOptionGroup {
  id: string;
  name: string;
  min_select: number;
  max_select: number;
  options: WireOption[];
}

export interface WireMenuItem {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price: WireMoney;
  food_type: string;
  image_url: string | null;
  is_available: boolean;
  is_bestseller: boolean;
  option_groups: WireOptionGroup[];
}

export interface WireDishWithRestaurant extends WireMenuItem {
  restaurant: { id: string; name: string; rating: number; is_pure_veg: boolean };
  category?: string;
}

export interface WireMenu {
  restaurant_id: string;
  is_open: boolean;
  categories: { id: string; name: string; foods: WireMenuItem[] }[];
}

export interface WireZoneOffers {
  free_delivery_above_minor: number | null;
  cod: boolean;
  base_distance_m: number;
  base_fee_minor: number;
  per_100m_fee_minor: number;
  /** Last day (India date, YYYY-MM-DD) of a free delivery offer running now. */
  free_delivery_until: string | null;
}

export interface WireHome {
  serviceable: boolean;
  offers: WireZoneOffers | null;
  cuisines: { slug: string; name: string; restaurants: number; image_url: string | null }[];
  dishes: WireDishWithRestaurant[];
}

export interface WireAddress {
  id: string;
  label: 'home' | 'work' | 'other';
  line1: string;
  line2: string | null;
  landmark: string | null;
  locality: string;
  city: string;
  state: string;
  postal_code: string;
  location: { lat: number; lng: number };
  serviceable?: boolean;
}

export interface WireBill {
  subtotal_minor: number;
  packaging_fee_minor: number;
  delivery_fee_minor: number;
  night_fee_minor: number;
  rain_fee_minor: number;
  platform_fee_minor: number;
  tax_minor: number;
  discount_minor: number;
  tip_minor: number;
  penalty_fee_minor: number;
  total_minor: number;
}

export interface WireCart {
  restaurant: { id: string; name: string; is_open: boolean } | null;
  items: { id: string; menu_item_id: string; quantity: number; is_available: boolean; name: string }[];
  address: WireAddress | null;
  bill: WireBill;
  can_checkout: boolean;
  blocking_reasons: string[];
}

export interface WireOrderSummary {
  id: string;
  order_number: string;
  restaurant_id: string;
  restaurant_name: string | null;
  status: string;
  payment_method: 'cod' | 'online';
  payment_status: string;
  lines: { name: string; quantity: number; line_total: WireMoney }[];
  total: WireMoney;
  placed_at: string;
}

export interface WireOrderDetail extends WireOrderSummary {
  bill: WireBill;
  delivery_address: {
    /** home | work | other; missing on orders placed before it was kept. */
    label?: string | null;
    line1?: string | null;
    line2?: string | null;
    landmark?: string | null;
    locality?: string | null;
    city?: string | null;
    postal_code?: string | null;
  } | null;
  timeline: { status: string; at: string }[];
  delivery_otp: string | null;
  estimated_delivery_at: string | null;
  delivery: {
    status: string;
    partner: { first_name: string; vehicle_type: string | null; masked_phone: string | null };
  } | null;
  cancellable: boolean;
}

export interface WireReview {
  rating: number;
  comment: string | null;
  created_at: string;
  reply_text: string | null;
}

export interface WireReviewState {
  review: WireReview | null;
  can_review: boolean;
}

export interface WireTokenPair {
  access_token: string;
  refresh_token: string;
  access_token_expires_in: number;
  user: { id: string; full_name: string | null; email: string | null; roles: string[]; is_new_user: boolean };
}

export interface WireMe {
  id: string;
  phone_e164: string | null;
  full_name: string | null;
  email: string | null;
  roles: string[];
}

export interface WirePricing {
  serviceable: boolean;
  night_charge: {
    enabled: boolean;
    is_night_now: boolean;
    charge_type: 'fixed' | 'percent';
    amount_minor: number;
    percent_bps: number | null;
    night_start: string;
    night_end: string;
    waived_by_offer: boolean;
  };
}
