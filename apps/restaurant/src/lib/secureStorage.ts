import * as SecureStore from 'expo-secure-store';

/**
 * Small key/value store for the session's long-lived secrets (refresh token, device id).
 *
 * - iOS/Android: the device keychain/keystore through expo-secure-store.
 * - Web (the Expo web preview of the partner app): expo-secure-store has no web implementation, so values go
 *   to `sessionStorage`: scoped to the tab and gone when it closes. The website proper uses
 *   an HttpOnly cookie instead; this preview is a development tool, not a product surface.
 *
 * Every function swallows storage failures: a broken keychain must never block sign-out,
 * and a failed read simply means "no saved session".
 */

/** `process.env.EXPO_OS` is inlined by Expo's Babel preset ('web' | 'ios' | 'android'). */
const IS_WEB = process.env.EXPO_OS === 'web';

function webStore(): Storage | null {
  try {
    return typeof globalThis.sessionStorage === 'undefined' ? null : globalThis.sessionStorage;
  } catch {
    return null;
  }
}

export async function readSecret(key: string): Promise<string | null> {
  try {
    if (IS_WEB) return webStore()?.getItem(key) ?? null;
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

export async function writeSecret(key: string, value: string): Promise<void> {
  if (IS_WEB) {
    try {
      webStore()?.setItem(key, value);
    } catch {
      // Private mode / quota: the session simply won't survive a reload.
    }
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

export async function deleteSecret(key: string): Promise<void> {
  try {
    if (IS_WEB) webStore()?.removeItem(key);
    else await SecureStore.deleteItemAsync(key);
  } catch {
    // Never block sign-out on storage errors.
  }
}
