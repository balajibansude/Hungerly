import { ServiceError, type ServiceErrorCode } from '@hungerly/app-core';

import { isApiError, type ApiError } from '@/lib/api';

/**
 * Turns SwadNow API failures into `ServiceError`s, so `userMessage()` shows a sentence a
 * customer understands. Server `detail` texts are written for people and are used as is;
 * codes without one get a message here. Anything that isn't an `ApiError` passes through.
 */

const CODE_MAP: Record<string, ServiceErrorCode> = {
  network: 'network',
  'validation.failed': 'validation',
  'auth.otp_invalid': 'auth.otp_invalid',
  'auth.otp_expired': 'auth.otp_expired',
  'auth.otp_attempts_exceeded': 'auth.otp_rate_limited',
  'auth.otp_rate_limited': 'auth.otp_rate_limited',
  rate_limited: 'auth.otp_rate_limited',
};

const FALLBACK_MESSAGES: Record<string, string> = {
  network: 'Could not reach SwadNow. Check your connection and try again.',
  rate_limited: 'Too many requests. Please wait a minute and try again.',
  'auth.otp_rate_limited': 'Too many code requests. Please wait a minute and try again.',
  'auth.otp_invalid': 'That code is not right. Please check it and try again.',
  'auth.otp_expired': 'This code has expired. Request a new one.',
  'auth.account_suspended': 'This account is suspended. Please contact SwadNow support.',
  'auth.session_expired': 'Your session has ended. Please log in again.',
  'auth.session_revoked': 'Your session has ended. Please log in again.',
  'auth.token_missing': 'Please log in to continue.',
  'auth.forbidden': 'This account can’t do that in the customer app.',
  'restaurant.not_found': 'This restaurant is no longer available.',
  'menu.item_not_found': 'This dish is no longer on the menu.',
  'order.not_found': 'This order could not be found.',
  'address.not_found': 'This address no longer exists.',
  'cart.empty': 'Your cart is empty.',
  'idempotency.conflict': 'This order is already being placed. Check your orders in a moment.',
  'payment.method_unavailable': 'Online payment is coming soon. Choose cash on delivery.',
  'service.unavailable': 'SwadNow is busy right now. Please try again in a moment.',
  'internal.error': 'Something went wrong on our side. Please try again.',
  internal: 'Something went wrong. Please try again.',
  invalid_response: 'The app received data it does not understand. Please update the app.',
};

/** "Value error, only valid Indian mobile numbers are supported" → "Only valid Indian…". */
function humanize(message: string): string {
  const text = message.replace(/^Value error,\s*/i, '').trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

export function serviceCodeFor(error: ApiError): ServiceErrorCode {
  const mapped = CODE_MAP[error.code];
  if (mapped) return mapped;
  if (error.code.endsWith('.not_found') || error.status === 404) return 'not_found';
  if (error.status === 422) return 'validation';
  if (error.status === 0) return 'network';
  return 'unknown';
}

export function messageFor(error: ApiError): string {
  if (error.code === 'validation.failed') {
    const first = Object.values(error.fieldErrors)[0];
    return first ? humanize(first) : 'Some details are not valid. Please check and try again.';
  }
  // A server detail is always preferred; the fallback covers bare codes (and the title).
  const generic = ['Bad request', 'Unauthorized', 'Forbidden', 'Not found', 'Conflict', 'Validation failed',
    'Too many requests', 'Gone', 'Internal server error', 'Service unavailable', 'Error'];
  if (error.message && !generic.includes(error.message)) return error.message;
  return FALLBACK_MESSAGES[error.code] ?? 'Something went wrong. Please try again.';
}

export function toServiceError(error: unknown): unknown {
  if (!isApiError(error)) return error;
  return new ServiceError(serviceCodeFor(error), messageFor(error));
}

/** Runs an API call and rethrows failures as `ServiceError`s. */
export async function translated<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (error) {
    throw toServiceError(error);
  }
}
