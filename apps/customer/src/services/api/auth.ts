import { ServiceError } from '@hungerly/app-core';
import type { User } from '@hungerly/types';

import { isApiError, restoreTokens as defaultRestoreTokens } from '@/lib/api';
import { getDeviceId as defaultGetDeviceId } from '@/lib/device';
import { clearTokens, hasStoredSession, storeTokens } from '@/lib/tokens';

import type { AuthService } from '../contracts';
import type { ApiContext } from './context';
import { toServiceError, translated } from './errors';
import type { WireMe, WireTokenPair } from './wire';

/**
 * Customer sign-in over the SwadNow API: phone OTP (`/auth/otp/request` and
 * `/auth/otp/verify` with `client_app: "customer"` and this install's device id), then
 * rotating refresh tokens kept in secure storage (see `@/lib/api`).
 */

function toUser(me: WireMe, phone: string | null, verifiedAt?: string): User {
  return {
    id: me.id,
    phoneE164: me.phone_e164 ?? phone ?? '',
    ...(verifiedAt ? { phoneVerifiedAt: verifiedAt } : {}),
    fullName: me.full_name,
    email: me.email,
  };
}

/** A server answer that means "this stored session is no longer usable". */
const isSessionRejected = (error: unknown) =>
  isApiError(error) && (error.status === 401 || error.status === 403);

export function createApiAuthService({
  ctx,
  restoreTokens = defaultRestoreTokens,
  getDeviceId = defaultGetDeviceId,
}: {
  ctx: ApiContext;
  restoreTokens?: () => Promise<boolean>;
  getDeviceId?: () => Promise<string>;
}): AuthService {
  const { http } = ctx;
  /** OTP request id → the phone it was sent to (verify needs both). */
  const challenges = new Map<string, string>();

  return {
    async requestOtp(phoneE164) {
      const deviceId = await getDeviceId();
      const res = await translated(() =>
        http.request<{ otp_request_id: string; expires_in: number; resend_after: number }>(
          'POST',
          '/auth/otp/request',
          { body: { phone_e164: phoneE164, client_app: 'customer', device_id: deviceId }, anonymous: true },
        ),
      );
      challenges.set(res.otp_request_id, phoneE164);
      return {
        requestId: res.otp_request_id,
        expiresInSeconds: res.expires_in,
        resendAfterSeconds: res.resend_after,
      };
    },

    async verifyOtp(requestId, code) {
      const phone = challenges.get(requestId);
      if (!phone) throw new ServiceError('auth.otp_expired', 'This code has expired. Request a new one.');
      const deviceId = await getDeviceId();
      const res = await translated(() =>
        http.request<WireTokenPair>('POST', '/auth/otp/verify', {
          body: {
            otp_request_id: requestId,
            phone_e164: phone,
            otp: code,
            client_app: 'customer',
            device_id: deviceId,
          },
          anonymous: true,
        }),
      );
      challenges.delete(requestId);
      // Stored before the session is returned, so the first authenticated call works.
      await storeTokens({ accessToken: res.access_token, refreshToken: res.refresh_token });
      ctx.resetAccount();
      const user = toUser(
        { id: res.user.id, phone_e164: phone, full_name: res.user.full_name, email: res.user.email, roles: res.user.roles },
        phone,
        new Date().toISOString(),
      );
      return { user, isNewUser: res.user.is_new_user || !res.user.full_name };
    },

    async restoreSession() {
      if (!(await hasStoredSession())) return null;
      // false: no usable session (a rejected refresh already cleared the tokens).
      // Network/5xx failures throw and keep the stored token for the next launch.
      const renewed = await translated(() => restoreTokens());
      if (!renewed) return null;
      try {
        const me = await http.request<WireMe>('GET', '/me');
        ctx.resetAccount();
        return { user: toUser(me, null), isNewUser: !me.full_name };
      } catch (error) {
        if (isSessionRejected(error)) {
          await clearTokens();
          return null;
        }
        throw toServiceError(error);
      }
    },

    async updateProfile({ fullName, email }) {
      const body: Record<string, string> = { full_name: fullName };
      // Our API can set an email (unverified) but not clear one, so an empty field is ignored.
      if (email?.trim()) body.email = email.trim();
      const me = await translated(() => http.request<WireMe>('PATCH', '/me', { body }));
      return toUser(me, null);
    },

    async signOut() {
      try {
        await http.request('POST', '/auth/logout');
      } catch {
        // Offline or already expired: the device still forgets the session below.
      } finally {
        await clearTokens();
        ctx.resetAccount();
      }
    },

    async requestAccountDeletion() {
      // DELETE /me revokes every session at once and erases personal data immediately;
      // orders and payments are kept anonymised. Resolves only once the server accepted it.
      await translated(() => http.request('DELETE', '/me'));
      await clearTokens();
      ctx.resetAccount();
    },
  };
}
