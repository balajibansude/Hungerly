import { deleteSecret, readSecret, writeSecret } from './secureStorage';

/**
 * Customer session tokens:
 *
 * - The short-lived access token lives only in memory and is gone after a restart.
 * - The refresh token is kept in the device keychain/keystore (see `secureStorage`) so the
 *   session survives restarts. The SwadNow API rotates it on every refresh (the old one is
 *   then rejected, and reusing it revokes the session), so callers always store the new pair.
 *
 * The key is customer-specific so it can never be confused with the partner app's token.
 */
export const REFRESH_TOKEN_KEY = 'swaadone.customer.refreshToken';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  /** Seconds until the access token expires (informational; a 401 triggers a refresh). */
  accessExpiresInSeconds?: number;
}

let accessToken: string | null = null;

/** Saves a new token pair: access token in memory, refresh token in secure storage. */
export async function storeTokens(tokens: TokenPair): Promise<void> {
  accessToken = tokens.accessToken;
  await writeSecret(REFRESH_TOKEN_KEY, tokens.refreshToken);
}

/** The in-memory access token, or null before sign-in/refresh or after a restart. */
export function getAccessToken(): string | null {
  return accessToken;
}

/** The stored refresh token, or null when there is none or storage cannot be read. */
export async function getStoredRefreshToken(): Promise<string | null> {
  return readSecret(REFRESH_TOKEN_KEY);
}

/** True when a refresh token is stored, i.e. a previous session may be restored. */
export async function hasStoredSession(): Promise<boolean> {
  return (await getStoredRefreshToken()) !== null;
}

/** Forgets both tokens. Never throws: a failed delete must not block signing out. */
export async function clearTokens(): Promise<void> {
  accessToken = null;
  await deleteSecret(REFRESH_TOKEN_KEY);
}
