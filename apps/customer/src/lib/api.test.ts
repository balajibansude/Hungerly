import { createCustomerApi, isApiError, isMockMode, problemToError } from './api';
import { clearTokens, getAccessToken, getStoredRefreshToken, storeTokens } from './tokens';

// In-memory stand-in for the device keychain (same approach as tokens.test.ts).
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

const BASE = 'https://api.test/api/v1';
const REFRESH_URL = `${BASE}/auth/refresh`;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
/** Our API's RFC 9457 problem document. */
const problem = (status: number, code: string, extra: Record<string, unknown> = {}) =>
  json(status, { type: `https://docs.hungerly.app/errors/${code}`, title: 'Error', status, code, request_id: 'r1', ...extra });

const tokenOut = (n: number) => ({
  access_token: `access-${n}`,
  access_token_expires_in: 900,
  refresh_token: `refresh-token-${n}-${'x'.repeat(24)}`,
  user: { id: 'u1', full_name: 'Asha', email: null, roles: ['customer'], is_new_user: false },
});

type Handler = (url: string, init: RequestInit) => Response | Promise<Response>;

function setup(handler: Handler) {
  const fetchImpl = jest.fn((input: RequestInfo | URL, init?: RequestInit) =>
    Promise.resolve(handler(String(input), init ?? {})),
  );
  const expired = jest.fn();
  const customer = createCustomerApi({ baseUrl: BASE, fetchImpl: fetchImpl as unknown as typeof fetch });
  customer.setSessionExpiredHandler(expired);
  const calls = (url: string) => fetchImpl.mock.calls.filter(([u]) => String(u) === url);
  return { ...customer, fetchImpl, expired, calls };
}

const headersOf = (init: RequestInit) => init.headers as Record<string, string>;

beforeEach(async () => {
  await clearTokens();
  mockStore.clear();
});

describe('isMockMode', () => {
  it('is on without an API URL or when forced', () => {
    expect(isMockMode({})).toBe(true);
    expect(isMockMode({ apiUrl: '  ' })).toBe(true);
    expect(isMockMode({ apiUrl: 'http://x/api/v1', useMock: 'true' })).toBe(true);
    expect(isMockMode({ apiUrl: 'http://x/api/v1' })).toBe(false);
  });
});

describe('customer API client', () => {
  it('sends the bearer token, the client app header and JSON', async () => {
    await storeTokens({ accessToken: 'access-1', refreshToken: 'r'.repeat(30) });
    const { api, fetchImpl } = setup(() => json(200, { ok: true }));
    await expect(api.request('POST', '/customer/cart/items', { body: { a: 1 }, query: { x: 1, y: undefined } })).resolves.toEqual({ ok: true });
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe(`${BASE}/customer/cart/items?x=1`);
    expect(headersOf(init!)).toMatchObject({
      Authorization: 'Bearer access-1',
      'X-Client-App': 'customer',
      'Content-Type': 'application/json',
    });
    expect(init!.body).toBe('{"a":1}');
  });

  it('never sends the token on anonymous calls and returns undefined for 204', async () => {
    await storeTokens({ accessToken: 'access-1', refreshToken: 'r'.repeat(30) });
    const { api, fetchImpl } = setup(() => new Response(null, { status: 204 }));
    await expect(api.request('GET', '/catalog/cuisines', { anonymous: true })).resolves.toBeUndefined();
    expect(headersOf(fetchImpl.mock.calls[0]![1]!).Authorization).toBeUndefined();
  });

  it('refreshes with the body flow once on 401, stores the rotated pair and retries', async () => {
    await storeTokens({ accessToken: 'stale', refreshToken: 'refresh-0'.padEnd(30, 'x') });
    const { api, calls } = setup((url, init) => {
      if (url === REFRESH_URL) {
        expect(JSON.parse(String(init.body))).toEqual({ refresh_token: 'refresh-0'.padEnd(30, 'x'), client_app: 'customer' });
        return json(200, tokenOut(2));
      }
      return headersOf(init).Authorization === 'Bearer access-2' ? json(200, { id: 'me' }) : problem(401, 'auth.token_invalid');
    });
    // Two calls at once share one refresh (refresh tokens are single use).
    const [a, b] = await Promise.all([api.request('GET', '/me'), api.request('GET', '/customer/orders')]);
    expect(a).toEqual({ id: 'me' });
    expect(b).toEqual({ id: 'me' });
    expect(calls(REFRESH_URL)).toHaveLength(1);
    expect(getAccessToken()).toBe('access-2');
    expect(await getStoredRefreshToken()).toBe(tokenOut(2).refresh_token);
  });

  it('ends the session when the refresh token is rejected', async () => {
    await storeTokens({ accessToken: 'stale', refreshToken: 'r'.repeat(30) });
    const { api, expired } = setup((url) =>
      url === REFRESH_URL ? problem(401, 'auth.session_revoked') : problem(401, 'auth.token_expired'),
    );
    await expect(api.request('GET', '/me')).rejects.toMatchObject({ status: 401 });
    expect(expired).toHaveBeenCalledTimes(1);
    expect(await getStoredRefreshToken()).toBeNull();
  });

  it('keeps the stored session when the refresh fails for a temporary reason', async () => {
    await storeTokens({ accessToken: 'stale', refreshToken: 'r'.repeat(30) });
    const { refreshTokens } = setup(() => problem(503, 'service.unavailable'));
    await expect(refreshTokens()).rejects.toMatchObject({ code: 'service.unavailable' });
    expect(await getStoredRefreshToken()).toBe('r'.repeat(30));
  });

  it('turns problem documents into ApiErrors with field errors and extras', async () => {
    const { api } = setup(() =>
      problem(409, 'order.price_changed', { detail: 'Prices changed. Review your bill.', bill: { total_minor: 100 } }),
    );
    const error = await api.request('POST', '/customer/orders').catch((e: unknown) => e);
    expect(isApiError(error)).toBe(true);
    expect(error).toMatchObject({ status: 409, code: 'order.price_changed', message: 'Prices changed. Review your bill.' });
    expect((error as { extra: Record<string, unknown> }).extra).toEqual({ bill: { total_minor: 100 } });

    const validation = await problemToError(
      problem(422, 'validation.failed', {
        errors: [{ field: 'phone_e164', code: 'value_error', message: 'Value error, only valid Indian mobile numbers are supported' }],
      }),
    );
    expect(validation.fieldErrors).toEqual({ phone_e164: 'Value error, only valid Indian mobile numbers are supported' });
  });

  it('reports network failures with a stable code', async () => {
    const customer = createCustomerApi({
      baseUrl: BASE,
      fetchImpl: (() => Promise.reject(new TypeError('Failed to fetch'))) as unknown as typeof fetch,
    });
    await expect(customer.api.request('GET', '/catalog/cuisines', { anonymous: true })).rejects.toMatchObject({
      status: 0,
      code: 'network',
    });
  });
});
