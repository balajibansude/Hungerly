import { clearTokens, getAccessToken, getStoredRefreshToken, storeTokens } from './tokens';

/**
 * The customer app's REST client for the SwadNow API (`Hungerly-Backend`, base `/api/v1`).
 * Screens never use it directly: they go through `services/contracts.ts`, whose API
 * implementations (`services/api/*`) map the snake_case JSON to the app's domain types.
 *
 * - Errors are RFC 9457 problem documents with a stable `code` (e.g. `order.price_changed`),
 *   an optional `detail` for people, `errors: [{field, code, message}]` for validation, and
 *   extra members (e.g. the fresh `bill`) which are kept in `ApiError.extra`.
 * - Auth: bearer access token; on a 401 the client refreshes once (`POST /auth/refresh`
 *   with the refresh token in the body and `client_app: "customer"`, as a native app does —
 *   the cookie flow is only for the website) and retries. Refresh tokens rotate and are
 *   single use, so concurrent callers share one refresh.
 * - Every request says which app it comes from (`X-Client-App: customer`).
 *
 * Mock mode: when no API URL is configured (or EXPO_PUBLIC_USE_MOCK=true) the app runs on
 * the mock services, so this client must never be called; it fails loudly if it is.
 */

/** Pure so it can be tested; the app's values are read below. */
export function isMockMode(env: { apiUrl?: string; useMock?: string }): boolean {
  return !env.apiUrl?.trim() || env.useMock === 'true';
}

// `process.env.EXPO_PUBLIC_*` must be read literally so Expo can inline the values.
/** API base URL including `/api/v1`, from `EXPO_PUBLIC_API_URL` (see .env.example). */
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '') || null;

export const IS_MOCK_MODE = isMockMode({
  apiUrl: process.env.EXPO_PUBLIC_API_URL,
  useMock: process.env.EXPO_PUBLIC_USE_MOCK,
});

export const CLIENT_APP = 'customer';

/** A failed API call. `code` is the server's stable code, or `network` / `invalid_response`. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  /** First validation message per field (dotted path), when the server sent any. */
  readonly fieldErrors: Record<string, string>;
  /** Extra problem members, e.g. `bill` on `order.price_changed`, `blocking_reasons`. */
  readonly extra: Record<string, unknown>;

  constructor(
    status: number,
    code: string,
    message: string,
    fieldErrors: Record<string, string> = {},
    extra: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.extra = extra;
  }
}

export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError;
}

export type Query = Record<string, string | number | boolean | undefined | null>;

export interface RequestOptions {
  body?: unknown;
  query?: Query;
  headers?: Record<string, string>;
  /** Skip the bearer token (sign-in, refresh and public catalog endpoints). */
  anonymous?: boolean;
  signal?: AbortSignal;
}

export type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface HttpClient {
  /** Resolves with the parsed JSON body, or `undefined` for 204 responses. */
  request<T = unknown>(method: Method, path: string, options?: RequestOptions): Promise<T>;
}

export interface TokenStoreLike {
  getAccessToken(): string | null;
  getStoredRefreshToken(): Promise<string | null>;
  storeTokens(pair: { accessToken: string; refreshToken: string }): Promise<void>;
  clearTokens(): Promise<void>;
}

const defaultTokens: TokenStoreLike = { getAccessToken, getStoredRefreshToken, storeTokens, clearTokens };

export interface CustomerApi {
  api: HttpClient;
  /**
   * Exchanges the stored refresh token for a new pair. Resolves false when there is no
   * session or the server rejected it (tokens are then cleared). Throws on network/server
   * failures so a temporary outage never signs the customer out.
   */
  refreshTokens(): Promise<boolean>;
  /** Registers what to do when the session cannot be renewed (the session store signs out). */
  setSessionExpiredHandler(handler: (() => void) | null): void;
}

function buildQuery(query: Query | undefined): string {
  if (!query) return '';
  const params = Object.entries(query)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  return params.length ? `?${params.join('&')}` : '';
}

/** Turns a problem document (or anything else) into an ApiError. */
export async function problemToError(response: Response): Promise<ApiError> {
  let body: Record<string, unknown> | null = null;
  try {
    body = (await response.json()) as Record<string, unknown>;
  } catch {
    body = null;
  }
  if (!body || typeof body.code !== 'string') {
    return new ApiError(response.status, 'internal', 'Something went wrong. Please try again.');
  }
  const { type: _t, title, status: _s, code, detail, errors, request_id: _r, ...extra } = body;
  const fieldErrors: Record<string, string> = {};
  if (Array.isArray(errors)) {
    for (const e of errors as { field?: string | null; message?: string }[]) {
      const key = e.field ?? '_';
      if (e.message && !(key in fieldErrors)) fieldErrors[key] = e.message;
    }
  }
  const message =
    typeof detail === 'string' && detail ? detail : typeof title === 'string' ? title : 'Something went wrong.';
  return new ApiError(response.status, code, message, fieldErrors, extra);
}

export function createCustomerApi(options: {
  baseUrl: string;
  fetchImpl?: typeof fetch;
  tokens?: TokenStoreLike;
  timeoutMs?: number;
}): CustomerApi {
  const base = options.baseUrl.replace(/\/+$/, '');
  const fetchImpl = options.fetchImpl ?? ((...args: Parameters<typeof fetch>) => fetch(...args));
  const tokens = options.tokens ?? defaultTokens;
  const timeoutMs = options.timeoutMs ?? 20_000;
  let refreshInFlight: Promise<boolean> | null = null;
  let onExpired: (() => void) | null = null;

  async function send(method: Method, path: string, opts: RequestOptions, useToken: boolean): Promise<Response> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'X-Client-App': CLIENT_APP,
      ...opts.headers,
    };
    let body: string | undefined;
    if (opts.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(opts.body);
    }
    const token = useToken ? tokens.getAccessToken() : null;
    if (token) headers.Authorization = `Bearer ${token}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    opts.signal?.addEventListener('abort', () => controller.abort());
    try {
      return await fetchImpl(`${base}${path}${buildQuery(opts.query)}`, {
        method,
        headers,
        body,
        signal: controller.signal,
      });
    } catch (cause) {
      const error = new ApiError(0, 'network', 'Could not reach SwadNow. Check your connection and try again.');
      (error as { cause?: unknown }).cause = cause;
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  async function doRefresh(): Promise<boolean> {
    const refreshToken = await tokens.getStoredRefreshToken();
    if (!refreshToken) return false;
    const response = await send(
      'POST',
      '/auth/refresh',
      { body: { refresh_token: refreshToken, client_app: CLIENT_APP } },
      false,
    );
    if (response.ok) {
      const pair = (await response.json()) as { access_token: string; refresh_token: string };
      await tokens.storeTokens({ accessToken: pair.access_token, refreshToken: pair.refresh_token });
      return true;
    }
    // Only a definite rejection ends the session; 429/5xx keep the stored token.
    if (response.status === 401 || response.status === 403) {
      await tokens.clearTokens();
      return false;
    }
    throw await problemToError(response);
  }

  function sharedRefresh(): Promise<boolean> {
    refreshInFlight ??= doRefresh().finally(() => {
      refreshInFlight = null;
    });
    return refreshInFlight;
  }

  const api: HttpClient = {
    async request<T>(method: Method, path: string, opts: RequestOptions = {}): Promise<T> {
      const authed = !opts.anonymous;
      let response = await send(method, path, opts, authed);
      if (response.status === 401 && authed) {
        // No access token yet (app restart) or it expired: renew once, then retry.
        const renewed = await sharedRefresh();
        if (renewed) response = await send(method, path, opts, true);
        if (!renewed || response.status === 401) {
          onExpired?.();
          if (!renewed) throw new ApiError(401, 'auth.session_expired', 'Please log in again.');
        }
      }
      if (!response.ok) throw await problemToError(response);
      if (response.status === 204) return undefined as T;
      const text = await response.text();
      if (!text) return undefined as T;
      try {
        return JSON.parse(text) as T;
      } catch {
        throw new ApiError(response.status, 'invalid_response', 'The app received data it does not understand.');
      }
    },
  };

  return {
    api,
    refreshTokens: sharedRefresh,
    setSessionExpiredHandler: (handler) => {
      onExpired = handler;
    },
  };
}

const rejectInMockMode: typeof fetch = () =>
  Promise.reject(new Error('The API is disabled in mock mode (EXPO_PUBLIC_API_URL is not set).'));

const customerApi = createCustomerApi({
  baseUrl: API_BASE_URL ?? 'http://mock.swaadone.invalid/api/v1',
  fetchImpl: IS_MOCK_MODE ? rejectInMockMode : undefined,
});

export const api = customerApi.api;
export const setSessionExpiredHandler = customerApi.setSessionExpiredHandler;

/** At startup: exchanges the stored refresh token for an access token. */
export function restoreTokens(): Promise<boolean> {
  return customerApi.refreshTokens();
}
