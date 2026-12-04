import { readSecret, writeSecret } from './secureStorage';

/**
 * A random, app-install-scoped device id. The API asks for one on every OTP request and
 * sign-in (per-device rate limits, the "signed-in devices" list). It identifies this
 * install only: nothing about the phone itself is read.
 */
export const DEVICE_ID_KEY = 'swaadone.customer.deviceId';

let cached: string | null = null;

function randomId(): string {
  const bytes = new Uint8Array(16);
  const cryptoApi = (globalThis as { crypto?: { getRandomValues?: (a: Uint8Array) => Uint8Array } }).crypto;
  if (cryptoApi?.getRandomValues) cryptoApi.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  return `cust-${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

export async function getDeviceId(): Promise<string> {
  if (cached) return cached;
  const stored = await readSecret(DEVICE_ID_KEY);
  if (stored && /^[A-Za-z0-9._:-]{8,128}$/.test(stored)) {
    cached = stored;
    return stored;
  }
  cached = randomId();
  await writeSecret(DEVICE_ID_KEY, cached).catch(() => undefined);
  return cached;
}

/** Tests only. */
export function resetDeviceIdForTests(): void {
  cached = null;
}
