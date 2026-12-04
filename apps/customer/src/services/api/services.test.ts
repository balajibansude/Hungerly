import { isServiceError } from '@hungerly/app-core';
import type { CartItem } from '@hungerly/types';

import { ApiError, type HttpClient, type Method, type RequestOptions } from '@/lib/api';
import { getAccessToken, getStoredRefreshToken, storeTokens } from '@/lib/tokens';

import { createApiServices } from '.';
import { couponOffers, zoneDeliveryOffers } from './account';
import { createApiContext } from './context';
import { estimateDeliveryFee } from './mappers';
import { cartSignature } from './orders';

const mockStore = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (key: string) => mockStore.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => {
    mockStore.set(key, value);
  }),
  deleteItemAsync: jest.fn(async (key: string) => {
    mockStore.delete(key);
  }),
}));

// ---------------------------------------------------------------------------------------------
// A fake HTTP client: routes "METHOD /path" to handlers and records every call.

type Handler = (opts: RequestOptions) => unknown;

function fakeHttp(routes: Record<string, Handler>) {
  const calls: { method: Method; path: string; opts: RequestOptions }[] = [];
  const http: HttpClient = {
    async request<T>(method: Method, path: string, opts: RequestOptions = {}): Promise<T> {
      calls.push({ method, path, opts });
      const handler = routes[`${method} ${path}`];
      if (!handler) throw new ApiError(404, 'route.not_found', `No route for ${method} ${path}`);
      return (await handler(opts)) as T;
    },
  };
  return { http, calls, called: (key: string) => calls.filter((c) => `${c.method} ${c.path}` === key) };
}

function servicesWith(routes: Record<string, Handler>, signedIn = true) {
  const fake = fakeHttp(routes);
  const ctx = createApiContext({ http: fake.http, isSignedIn: () => signedIn });
  return { ...fake, ctx, services: createApiServices(ctx) };
}

const m = (amount_minor: number) => ({ amount_minor, currency: 'INR' });
const RID = '11111111-1111-4111-8111-111111111111';
const wireRestaurant = {
  id: RID,
  slug: 'the-dosa-republic',
  name: 'The Dosa Republic',
  cuisines: ['South Indian'],
  image_url: 'https://img/dosa.jpg',
  logo_url: null,
  rating: { average: 4.4, count: 120 },
  delivery_time_minutes: { min: 25, max: 35 },
  distance_m: 1780,
  price_level: 1,
  cost_for_two: m(30000),
  is_open: true,
  is_pure_veg: true,
  description: 'Crisp dosas',
  locality: 'Koregaon Park',
  minimum_order: m(9900),
  packaging_fee: m(1000),
};
const zoneOffers = {
  free_delivery_above_minor: 50000,
  cod: true,
  base_distance_m: 1000,
  base_fee_minor: 1000,
  per_100m_fee_minor: 100,
  free_delivery_until: null,
};
const dish = {
  id: 'dish-1',
  category_id: 'cat-1',
  name: 'Mysore Masala Dosa',
  description: null,
  price: m(14900),
  food_type: 'veg',
  image_url: 'https://img/masala.jpg',
  is_available: true,
  is_bestseller: true,
  option_groups: [
    {
      id: 'g1',
      name: 'Add-ons',
      min_select: 0,
      max_select: 2,
      options: [{ id: 'opt-cheese', name: 'Cheese', price_delta: m(3500), is_available: true }],
    },
  ],
};
const address = {
  id: 'addr-1',
  label: 'home',
  line1: 'Flat 402, Amar Residency',
  line2: null,
  landmark: 'Near Osho Garden',
  locality: 'Koregaon Park',
  city: 'Pune',
  state: 'Maharashtra',
  postal_code: '411001',
  location: { lat: 18.5362, lng: 73.8939 },
};
const bill = {
  subtotal_minor: 36800,
  packaging_fee_minor: 1000,
  delivery_fee_minor: 1780,
  night_fee_minor: 0,
  rain_fee_minor: 0,
  platform_fee_minor: 500,
  tax_minor: 1840,
  discount_minor: 0,
  tip_minor: 0,
  penalty_fee_minor: 0,
  total_minor: 41920,
};
const cart = (over: Record<string, unknown> = {}) => ({
  restaurant: { id: RID, name: 'The Dosa Republic', is_open: true },
  items: [{ id: 'ci-1', menu_item_id: 'dish-1', quantity: 2, is_available: true, name: 'Mysore Masala Dosa' }],
  address,
  bill,
  can_checkout: true,
  blocking_reasons: [],
  ...over,
});
const orderSummary = {
  id: 'order-1',
  order_number: 'HGR-ABC2345',
  restaurant_id: RID,
  restaurant_name: 'The Dosa Republic',
  status: 'placed',
  payment_method: 'cod',
  payment_status: 'pending',
  lines: [{ name: 'Mysore Masala Dosa', quantity: 2, line_total: m(36800) }],
  total: m(41920),
  placed_at: '2026-11-13T10:00:00Z',
};

const cartItem: CartItem = {
  lineId: 'dish-1|opt-cheese',
  foodId: 'dish-1',
  restaurantId: RID,
  name: 'Mysore Masala Dosa',
  foodType: 'veg',
  basePrice: { amountMinor: 14900, currency: 'INR' },
  selectedOptions: [
    { groupId: 'g1', groupName: 'Add-ons', optionId: 'opt-cheese', optionName: 'Cheese', priceDelta: { amountMinor: 3500, currency: 'INR' } },
  ],
  quantity: 2,
};
const placeInput = (totalMinor: number) => ({
  restaurantId: RID,
  items: [cartItem],
  deliveryAddressId: 'addr-1',
  paymentMethod: 'cod' as const,
  total: { amountMinor: totalMinor, currency: 'INR' as const },
});

beforeEach(() => mockStore.clear());

// ---------------------------------------------------------------------------------------------

describe('auth over the API', () => {
  it('requests and verifies an OTP as the customer app with a device id', async () => {
    const { services, called } = servicesWith(
      {
        'POST /auth/otp/request': () => ({ otp_request_id: 'req-1', expires_in: 300, resend_after: 30 }),
        'POST /auth/otp/verify': () => ({
          access_token: 'acc',
          refresh_token: 'ref'.padEnd(40, 'x'),
          access_token_expires_in: 900,
          user: { id: 'u1', full_name: null, email: null, roles: ['customer'], is_new_user: true },
        }),
      },
      false,
    );
    const challenge = await services.auth.requestOtp('+919876543210');
    expect(challenge).toEqual({ requestId: 'req-1', expiresInSeconds: 300, resendAfterSeconds: 30 });
    const req = called('POST /auth/otp/request')[0]!.opts;
    expect(req.anonymous).toBe(true);
    expect(req.body).toMatchObject({ phone_e164: '+919876543210', client_app: 'customer' });
    const deviceId = (req.body as { device_id: string }).device_id;
    expect(deviceId).toMatch(/^[A-Za-z0-9._:-]{8,128}$/);

    const session = await services.auth.verifyOtp('req-1', '123456');
    expect(called('POST /auth/otp/verify')[0]!.opts.body).toEqual({
      otp_request_id: 'req-1',
      phone_e164: '+919876543210',
      otp: '123456',
      client_app: 'customer',
      device_id: deviceId,
    });
    expect(session).toMatchObject({ isNewUser: true, user: { id: 'u1', phoneE164: '+919876543210', fullName: null } });
    expect(getAccessToken()).toBe('acc');
    expect(await getStoredRefreshToken()).toBe('ref'.padEnd(40, 'x'));
  });

  it('maps OTP errors to service errors with readable messages', async () => {
    const { services } = servicesWith(
      {
        'POST /auth/otp/request': () => ({ otp_request_id: 'req-2', expires_in: 300, resend_after: 30 }),
        'POST /auth/otp/verify': () => {
          throw new ApiError(400, 'auth.otp_invalid', 'The code is incorrect.');
        },
      },
      false,
    );
    await services.auth.requestOtp('+919876543210');
    await expect(services.auth.verifyOtp('req-2', '000000')).rejects.toMatchObject({
      code: 'auth.otp_invalid',
      message: 'The code is incorrect.',
    });
    // An unknown challenge is an expired one.
    await expect(services.auth.verifyOtp('nope', '123456')).rejects.toMatchObject({ code: 'auth.otp_expired' });
  });

  it('updates the profile, signs out and deletes the account', async () => {
    await storeTokens({ accessToken: 'acc', refreshToken: 'ref'.padEnd(40, 'x') });
    const { services, called } = servicesWith({
      'PATCH /me': (o) => ({ id: 'u1', phone_e164: '+919876543210', full_name: (o.body as { full_name: string }).full_name, email: 'a@b.in', roles: [] }),
      'POST /auth/logout': () => undefined,
      'DELETE /me': () => undefined,
    });
    await expect(services.auth.updateProfile({ fullName: 'Asha Rao', email: 'a@b.in' })).resolves.toMatchObject({
      fullName: 'Asha Rao',
      email: 'a@b.in',
      phoneE164: '+919876543210',
    });
    expect(called('PATCH /me')[0]!.opts.body).toEqual({ full_name: 'Asha Rao', email: 'a@b.in' });

    await services.auth.requestAccountDeletion();
    expect(called('DELETE /me')).toHaveLength(1);
    expect(getAccessToken()).toBeNull();
    expect(await getStoredRefreshToken()).toBeNull();
  });

  it('keeps the account when deletion is refused', async () => {
    await storeTokens({ accessToken: 'acc', refreshToken: 'ref'.padEnd(40, 'x') });
    const { services } = servicesWith({
      'DELETE /me': () => {
        throw new ApiError(409, 'account.active_orders', 'You have an order on its way.');
      },
    });
    await expect(services.auth.requestAccountDeletion()).rejects.toMatchObject({ message: 'You have an order on its way.' });
    expect(getAccessToken()).toBe('acc');
  });
});

describe('catalog over the API', () => {
  const routes: Record<string, Handler> = {
    'GET /catalog/home': () => ({
      serviceable: true,
      offers: zoneOffers,
      cuisines: [{ slug: 'south-indian', name: 'South Indian', restaurants: 3, image_url: 'https://img/si.jpg' }],
      dishes: [{ ...dish, restaurant: { id: RID, name: 'The Dosa Republic', rating: 4.4, is_pure_veg: true } }],
    }),
    'GET /catalog/restaurants': () => ({ items: [wireRestaurant], serviceable: true, next_cursor: null }),
    [`GET /catalog/restaurants/${RID}`]: () => wireRestaurant,
    'GET /catalog/cuisines': () => [{ id: 'c1', name: 'South Indian', slug: 'south-indian' }],
    'GET /customer/addresses': () => [address],
    'GET /customer/cart': () => cart(),
  };

  it('builds the home feed for the selected address', async () => {
    const { services, called } = servicesWith(routes);
    const feed = await services.catalog.getHomeFeed();
    expect(called('GET /catalog/home')[0]!.opts.query).toMatchObject({ lat: 18.5362, lng: 73.8939 });
    expect(feed.categories).toEqual([
      { id: 'south-indian', slug: 'south-indian', name: 'South Indian', image: { uri: 'https://img/si.jpg', alt: 'South Indian' } },
    ]);
    expect(feed.nearby[0]).toMatchObject({ id: RID, distanceMeters: 1780, priceLevel: 1, isOpen: true, isPureVeg: true });
    const popular = feed.popularFoods[0]!;
    expect(popular.food).toMatchObject({ id: 'dish-1', restaurantId: RID, price: { amountMinor: 14900 }, foodType: 'veg' });
    // The full restaurant: minimum order and a delivery fee estimate from the zone's terms.
    expect(popular.restaurant).toMatchObject({ minimumOrder: { amountMinor: 9900 }, deliveryFee: { amountMinor: 1780 } });
    expect(feed.promotions.map((p) => p.offer.rule.kind)).toEqual(['free_delivery']);
  });

  it('uses the default area for guests', async () => {
    const { services, called } = servicesWith(routes, false);
    await services.catalog.getHomeFeed();
    expect(called('GET /customer/addresses')).toHaveLength(0);
    expect(called('GET /catalog/home')[0]!.opts.query).toMatchObject({ lat: 18.5362, lng: 73.894 });
  });

  it('lists restaurants with the cuisine slug and filters the API cannot apply', async () => {
    const { services, called } = servicesWith(routes);
    const page = await services.restaurants.list({ cuisine: 'South Indian', pureVeg: true, minRating: 4.5 });
    expect(called('GET /catalog/restaurants')[0]!.opts.query).toMatchObject({ cuisine: 'south-indian', veg_only: true });
    expect(page.items).toEqual([]); // rated 4.4
    const all = await services.restaurants.list({ minRating: 4 });
    expect(all.items.map((r) => r.id)).toEqual([RID]);
  });

  it('skips one-letter searches and maps results', async () => {
    const { services, called } = servicesWith({
      ...routes,
      'GET /catalog/dishes': () => ({ serviceable: true, items: [{ ...dish, restaurant: { id: RID, name: 'x', rating: 4, is_pure_veg: true } }] }),
    });
    expect(await services.catalog.search('d')).toEqual({ restaurants: [], foods: [] });
    expect(called('GET /catalog/dishes')).toHaveLength(0);
    const res = await services.catalog.search('dosa');
    expect(res.restaurants).toHaveLength(1);
    expect(res.foods[0]!.food.name).toBe('Mysore Masala Dosa');
  });

  it('maps the pricing config and treats a waived night fee as off', async () => {
    const night = { enabled: true, is_night_now: true, charge_type: 'fixed', amount_minor: 2500, percent_bps: null, night_start: '23:00', night_end: '06:00' };
    const { services } = servicesWith({
      ...routes,
      'GET /catalog/pricing': () => ({ serviceable: true, night_charge: { ...night, waived_by_offer: false } }),
    });
    expect((await services.catalog.getPricingConfig()).nightCharge).toEqual({
      enabled: true,
      isNightNow: true,
      chargeType: 'fixed',
      amountMinor: 2500,
      percentBps: null,
      nightStart: '23:00',
      nightEnd: '06:00',
    });
    const waived = servicesWith({
      ...routes,
      'GET /catalog/pricing': () => ({ serviceable: true, night_charge: { ...night, waived_by_offer: true } }),
    });
    expect((await waived.services.catalog.getPricingConfig()).nightCharge.enabled).toBe(false);
  });

  it('loads a dish with its restaurant, and deals (none yet)', async () => {
    const { services } = servicesWith({
      ...routes,
      'GET /catalog/dishes/dish-1': () => ({ ...dish, category: 'Dosas', restaurant_id: RID }),
      'GET /catalog/deals': () => ({ serviceable: true, items: [] }),
    });
    const res = await services.foods.get('dish-1');
    expect(res.food.optionGroups[0]!.options[0]).toMatchObject({ id: 'opt-cheese', priceDelta: { amountMinor: 3500 } });
    expect(res.restaurant.name).toBe('The Dosa Republic');
    expect(await services.catalog.listDeals()).toEqual([]);
  });

  it('estimates the delivery fee to the metre like the server', () => {
    expect(estimateDeliveryFee(zoneOffers, 700).amountMinor).toBe(1000);
    expect(estimateDeliveryFee(zoneOffers, 1780).amountMinor).toBe(1780);
    expect(estimateDeliveryFee({ ...zoneOffers, free_delivery_until: '2026-11-20' }, 5000).amountMinor).toBe(0);
  });
});

describe('addresses over the API', () => {
  it('lists addresses with the cart address selected', async () => {
    const other = { ...address, id: 'addr-2', label: 'work' };
    const { services } = servicesWith({
      'GET /customer/addresses': () => [address, other],
      'GET /customer/cart': () => cart({ address: other }),
    });
    const saved = await services.location.listAddresses();
    expect(saved.selectedId).toBe('addr-2');
    expect(saved.addresses[0]).toEqual({
      id: 'addr-1',
      label: 'home',
      line1: 'Flat 402, Amar Residency',
      landmark: 'Near Osho Garden',
      locality: 'Koregaon Park',
      city: 'Pune',
      postalCode: '411001',
      location: { lat: 18.5362, lng: 73.8939 },
    });
  });

  it('saves a new address at the browse location with the state from the place lookup', async () => {
    const { services, called } = servicesWith({
      'GET /customer/addresses': () => [address],
      'GET /customer/cart': () => cart(),
      'GET /catalog/place': () => ({ city: 'Pune', state: 'Maharashtra' }),
      'POST /customer/addresses': (o) => ({ ...(o.body as object), id: 'addr-9', serviceable: true }),
    });
    const created = await services.location.saveAddress({
      label: 'work',
      line1: 'Office 7B, Panchshil Tech Park',
      locality: 'Yerwada',
      city: 'Pune',
      postalCode: '411006',
    });
    expect(called('POST /customer/addresses')[0]!.opts.body).toMatchObject({
      label: 'work',
      state: 'Maharashtra',
      postal_code: '411006',
      location: { lat: 18.5362, lng: 73.8939 },
      line2: null,
    });
    expect(created.id).toBe('addr-9');
    await expect(
      services.location.saveAddress({ label: 'home', line1: '', locality: 'x', city: 'Pune', postalCode: '1' }),
    ).rejects.toMatchObject({ code: 'validation' });
  });

  it('refuses to remove the last address and selects through the cart', async () => {
    const { services, called } = servicesWith({
      'GET /customer/addresses': () => [address],
      'GET /customer/cart': () => cart(),
      'PUT /customer/cart/address': () => cart(),
    });
    await expect(services.location.deleteAddress('addr-1')).rejects.toMatchObject({ code: 'validation' });
    await expect(services.location.setDeliveryAddress('addr-1')).resolves.toMatchObject({ id: 'addr-1' });
    expect(called('PUT /customer/cart/address')[0]!.opts.body).toEqual({ address_id: 'addr-1' });
  });

  it('has no delivery address for guests', async () => {
    const { services } = servicesWith({}, false);
    await expect(services.location.getDeliveryAddress()).rejects.toMatchObject({ code: 'not_found' });
  });
});

describe('placing an order over the API', () => {
  const orderRoutes = (over: Record<string, Handler> = {}) => ({
    'DELETE /customer/cart': () => undefined,
    'POST /customer/cart/items': () => cart(),
    'PUT /customer/cart/address': () => cart(),
    'POST /customer/orders': () => ({ order: orderSummary, next_action: 'none' }),
    ...over,
  });

  it('syncs the cart, and places the order when the totals agree', async () => {
    const { services, calls, called } = servicesWith(orderRoutes());
    const order = await services.orders.placeOrder(placeInput(41920));
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'DELETE /customer/cart',
      'POST /customer/cart/items',
      'PUT /customer/cart/address',
      'POST /customer/orders',
    ]);
    expect(called('POST /customer/cart/items')[0]!.opts.body).toEqual({
      menu_item_id: 'dish-1',
      quantity: 2,
      option_ids: ['opt-cheese'],
      replace_cart: true,
    });
    const place = called('POST /customer/orders')[0]!.opts;
    expect(place.body).toEqual({ payment_method: 'cod', expected_total_minor: 41920 });
    expect(place.headers!['Idempotency-Key']).toMatch(/^[a-f0-9]{32}$/);
    expect(order).toMatchObject({
      id: 'order-1',
      orderNumber: 'HGR-ABC2345',
      status: 'placed',
      total: { amountMinor: 41920 },
      deliveryAddress: { line1: 'Flat 402, Amar Residency', city: 'Pune' },
    });
  });

  it('shows the server bill when it differs, and places it on confirmation', async () => {
    const { services, called } = servicesWith(orderRoutes());
    const first = await services.orders.placeOrder(placeInput(38800)).catch((e: unknown) => e);
    expect(isServiceError(first)).toBe(true);
    const message = (first as Error).message;
    expect(message).toContain('₹419.20');
    expect(message).toContain('₹388');
    expect(message).toMatch(/Place order again/);
    expect(called('POST /customer/orders')).toHaveLength(0);

    // Same cart, same estimate: the customer has now seen the real total, so it is placed.
    await expect(services.orders.placeOrder(placeInput(38800))).resolves.toMatchObject({ id: 'order-1' });
    expect(called('POST /customer/orders')[0]!.opts.body).toEqual({ payment_method: 'cod', expected_total_minor: 41920 });
  });

  it('explains why a cart cannot be ordered', async () => {
    const { services, called } = servicesWith(
      orderRoutes({ 'PUT /customer/cart/address': () => cart({ can_checkout: false, blocking_reasons: ['address.unserviceable'] }) }),
    );
    await expect(services.orders.placeOrder(placeInput(41920))).rejects.toMatchObject({
      code: 'validation',
      message: expect.stringContaining("doesn't deliver to the selected address"),
    });
    expect(called('POST /customer/orders')).toHaveLength(0);
  });

  it('surfaces a price change caught by the server at placement', async () => {
    const { services } = servicesWith(
      orderRoutes({
        'POST /customer/orders': () => {
          throw new ApiError(409, 'order.price_changed', 'Prices changed.', {}, { bill: { ...bill, total_minor: 43000, night_fee_minor: 1080, delivery_fee_minor: 2860 } });
        },
      }),
    );
    await expect(services.orders.placeOrder(placeInput(41920))).rejects.toMatchObject({
      message: expect.stringContaining('late-night ₹10.80'),
    });
  });

  it('refuses online payment before touching the server cart', async () => {
    const { services, calls } = servicesWith(orderRoutes());
    await expect(services.orders.placeOrder({ ...placeInput(41920), paymentMethod: 'online' })).rejects.toMatchObject({
      code: 'validation',
    });
    expect(calls).toHaveLength(0);
  });

  it('signs a cart by its content, not its order', () => {
    const a = cartSignature(placeInput(1));
    expect(cartSignature({ ...placeInput(2), items: [{ ...cartItem }] })).toBe(a);
    expect(cartSignature({ ...placeInput(1), items: [{ ...cartItem, quantity: 3 }] })).not.toBe(a);
  });
});

describe('tracking, reviews and instructions over the API', () => {
  const detail = {
    ...orderSummary,
    status: 'picked_up',
    bill,
    delivery_address: { line1: 'Flat 402', locality: 'Koregaon Park', city: 'Pune', postal_code: '411001' },
    timeline: [
      { status: 'placed', at: '2026-11-13T10:00:00Z' },
      { status: 'preparing', at: '2026-11-13T10:02:00Z' },
      { status: 'picked_up', at: '2026-11-13T10:20:00Z' },
    ],
    delivery_otp: '4821',
    estimated_delivery_at: '2026-11-13T10:40:00Z',
    delivery: { status: 'on_the_way', partner: { first_name: 'Arjun', vehicle_type: 'motorcycle', masked_phone: '+91••••••0001' } },
    cancellable: false,
  };

  it('maps a live order with its rider and delivery code', async () => {
    const { services, called } = servicesWith({ 'GET /customer/orders/order-1': () => detail });
    const order = await services.orders.getOrder('order-1');
    expect(order).toMatchObject({
      status: 'picked_up',
      deliveryCode: '4821',
      rider: { firstName: 'Arjun', vehicleType: 'motorcycle', maskedPhone: '+91••••••0001', stage: 'on_the_way' },
      bill: { total: { amountMinor: 41920 }, deliveryFee: { amountMinor: 1780 } },
      canReview: false,
      review: null,
    });
    expect(order.timeline.map((t) => t.status)).toEqual(['placed', 'preparing', 'picked_up']);
    expect(called('GET /customer/orders/order-1/review')).toHaveLength(0); // not delivered yet
  });

  it('reads the review state of a delivered order and posts a review', async () => {
    const { services, called } = servicesWith({
      'GET /customer/orders/order-1': () => ({ ...detail, status: 'delivered', delivery_otp: null, delivery: null }),
      'GET /customer/orders/order-1/review': () => ({ review: null, can_review: true }),
      'POST /customer/orders/order-1/review': (o) => ({ ...(o.body as object), comment: 'Crisp', created_at: 'now', reply_text: null }),
    });
    const order = await services.orders.getOrder('order-1');
    expect(order).toMatchObject({ status: 'delivered', canReview: true, rider: null, deliveryCode: null });
    await expect(services.orders.reviewOrder('order-1', { rating: 5, comment: '  Crisp ' })).resolves.toMatchObject({
      rating: 5,
      comment: 'Crisp',
    });
    expect(called('POST /customer/orders/order-1/review')[0]!.opts.body).toEqual({ rating: 5, comment: 'Crisp' });
  });

  it('saves instructions in the API shape', async () => {
    const { services, called } = servicesWith({ 'PUT /customer/orders/order-1/instructions': () => ({}) });
    await services.orders.saveInstructions('order-1', {
      restaurant: { options: ['less_spicy'], note: ' Less oil please ', voiceNote: null },
      delivery: { options: ['leave_at_door'], note: '', voiceNote: { durationSeconds: 7.4 } },
    });
    expect(called('PUT /customer/orders/order-1/instructions')[0]!.opts.body).toEqual({
      restaurant: { options: ['less_spicy'], note: 'Less oil please', voice_note_seconds: null },
      delivery: { options: ['leave_at_door'], note: '', voice_note_seconds: 7 },
    });
  });

  it('lists past orders', async () => {
    const { services } = servicesWith({
      'GET /customer/orders': () => ({ items: [orderSummary], next_cursor: 'c2' }),
    });
    const page = await services.orders.listOrders();
    expect(page.nextCursor).toBe('c2');
    expect(page.items[0]).toMatchObject({ orderNumber: 'HGR-ABC2345', restaurantName: 'The Dosa Republic' });
  });
});

describe('favourites and offers over the API', () => {
  it('lists, adds and removes favourites', async () => {
    const { services, called } = servicesWith({
      'GET /customer/addresses': () => [address],
      'GET /customer/cart': () => cart(),
      'GET /customer/favorites': () => ({ items: [wireRestaurant] }),
      [`PUT /customer/favorites/${RID}`]: () => undefined,
      [`DELETE /customer/favorites/${RID}`]: () => undefined,
    });
    expect((await services.favorites.list()).map((r) => r.name)).toEqual(['The Dosa Republic']);
    await services.favorites.add(RID);
    await services.favorites.remove(RID);
    expect(called(`PUT /customer/favorites/${RID}`)).toHaveLength(1);
    expect(called(`DELETE /customer/favorites/${RID}`)).toHaveLength(1);
  });

  it('turns zone delivery terms into offers', () => {
    expect(zoneDeliveryOffers(null)).toEqual([]);
    const listings = zoneDeliveryOffers({ ...zoneOffers, free_delivery_until: '2026-11-20' });
    expect(listings.map((l) => l.offer.label)).toEqual(['Free delivery on every order', 'Free delivery on bigger orders']);
    expect(listings[0]!.offer.endsAt).toBe('2026-11-20T18:29:59.000Z');
    expect(listings[1]!.offer.rule).toEqual({ kind: 'free_delivery', minimumOrder: { amountMinor: 50000, currency: 'INR' } });
  });

  it('turns restaurant coupons into offers with their code and restaurant', () => {
    const base = {
      id: 'c1', code: 'SAVE10', title: 'Weekend treat', description: 'On thalis', label: '10% off up to ₹50',
      min_order_minor: 20000, starts_at: '2026-11-13T00:00:00Z', ends_at: '2026-11-20T00:00:00Z', uses_left: 1,
      applies_to_some_items: false, restaurant: { id: RID, name: 'Masala Mantra', image_url: null },
    };
    const [capped, uncapped, flat] = couponOffers([
      { ...base, discount: { type: 'percent', percent_bps: 1000, max_discount_minor: 5000, amount_minor: null } },
      { ...base, discount: { type: 'percent', percent_bps: 5000, max_discount_minor: null, amount_minor: null } },
      { ...base, uses_left: null, discount: { type: 'flat', percent_bps: null, max_discount_minor: null, amount_minor: 7500 } },
    ]);
    expect(capped!.offer).toMatchObject({ code: 'SAVE10', restaurantId: RID, label: '10% off up to ₹50 · SAVE10' });
    expect(capped!.offer.rule).toEqual({
      kind: 'percent', percentBps: 1000, maxDiscount: { amountMinor: 5000, currency: 'INR' }, minimumOrder: { amountMinor: 20000, currency: 'INR' },
    });
    expect(capped!.offer.description).toContain('1 more time');
    expect(uncapped!.offer.rule).not.toHaveProperty('maxDiscount');
    expect(flat!.offer.rule).toEqual({ kind: 'flat', amount: { amountMinor: 7500, currency: 'INR' }, minimumOrder: { amountMinor: 20000, currency: 'INR' } });
    expect(flat!.restaurant).toEqual({ id: RID, name: 'Masala Mantra' });
  });
});
