import type { GeoPoint, Restaurant } from '@hungerly/types';

import { api as defaultApi, type HttpClient } from '@/lib/api';
import { getAccessToken } from '@/lib/tokens';

import { toRestaurant } from './mappers';
import type { WireAddress, WireCart, WireHome, WireRestaurant, WireZoneOffers } from './wire';

/**
 * State the API services share:
 *
 * - **Where the customer is.** Catalog endpoints are location-based (restaurants that deliver
 *   to a point). Signed in, that point is the selected delivery address; as a guest (or before
 *   any address exists) it is the default browse location, Pune (Koregaon Park) unless
 *   `EXPO_PUBLIC_DEFAULT_LAT/LNG` say otherwise.
 * - **The selected delivery address.** Our API keeps it on the server cart
 *   (`PUT /customer/cart/address`), so the choice follows the customer across devices.
 * - Short-lived caches for restaurant details and the zone's delivery terms, so cards that
 *   need a full restaurant (minimum order, delivery fee) don't each cost a request.
 */

const envNumber = (value: string | undefined): number | null => {
  const n = value === undefined ? NaN : Number(value);
  return Number.isFinite(n) ? n : null;
};

export const DEFAULT_LOCATION: GeoPoint = {
  lat: envNumber(process.env.EXPO_PUBLIC_DEFAULT_LAT) ?? 18.5362,
  lng: envNumber(process.env.EXPO_PUBLIC_DEFAULT_LNG) ?? 73.894,
};

const CACHE_MS = 60_000;

export interface SelectedAddresses {
  addresses: WireAddress[];
  selected: WireAddress | null;
}

export interface ApiContext {
  http: HttpClient;
  isSignedIn(): boolean;
  /** The point catalog requests are made for (selected address, else the default). */
  browseLocation(): Promise<GeoPoint>;
  /** Saved addresses plus the selected one (cached until `invalidateAddresses`). */
  addresses(): Promise<SelectedAddresses>;
  invalidateAddresses(): void;
  /** Forget everything account-specific (sign-in, sign-out, account deletion). */
  resetAccount(): void;
  zoneTerms(at: GeoPoint): Promise<WireZoneOffers | null>;
  /** Restaurant details for the browse location; `fresh` skips the short cache. */
  restaurant(id: string, options?: { fresh?: boolean }): Promise<Restaurant>;
}

export function createApiContext({
  http = defaultApi,
  isSignedIn = () => getAccessToken() !== null,
  now = () => Date.now(),
}: { http?: HttpClient; isSignedIn?: () => boolean; now?: () => number } = {}): ApiContext {
  let addressPromise: Promise<SelectedAddresses> | null = null;
  const zoneCache = new Map<string, { at: number; value: Promise<WireZoneOffers | null> }>();
  const restaurantCache = new Map<string, { at: number; value: Promise<Restaurant> }>();

  const keyOf = (p: GeoPoint) => `${p.lat.toFixed(3)},${p.lng.toFixed(3)}`;

  function loadAddresses(): Promise<SelectedAddresses> {
    return Promise.all([
      http.request<WireAddress[]>('GET', '/customer/addresses'),
      http.request<WireCart>('GET', '/customer/cart'),
    ]).then(([addresses, cart]) => {
      const selected =
        addresses.find((a) => a.id === cart.address?.id) ?? addresses[0] ?? null;
      return { addresses, selected };
    });
  }

  const ctx: ApiContext = {
    http,
    isSignedIn,
    async browseLocation() {
      if (!isSignedIn()) return DEFAULT_LOCATION;
      try {
        const { selected } = await ctx.addresses();
        return selected ? selected.location : DEFAULT_LOCATION;
      } catch {
        // Browsing never fails because the address book couldn't load.
        return DEFAULT_LOCATION;
      }
    },
    addresses() {
      addressPromise ??= loadAddresses().catch((error: unknown) => {
        addressPromise = null;
        throw error;
      });
      return addressPromise;
    },
    invalidateAddresses() {
      addressPromise = null;
      restaurantCache.clear(); // distances and fees depend on the address
    },
    resetAccount() {
      addressPromise = null;
      restaurantCache.clear();
    },
    zoneTerms(at) {
      const key = keyOf(at);
      const hit = zoneCache.get(key);
      if (hit && now() - hit.at < CACHE_MS) return hit.value;
      const value = http
        .request<WireHome>('GET', '/catalog/home', { query: { lat: at.lat, lng: at.lng }, anonymous: true })
        .then((home) => home.offers)
        .catch((error: unknown) => {
          zoneCache.delete(key);
          throw error;
        });
      zoneCache.set(key, { at: now(), value });
      return value;
    },
    async restaurant(id, options) {
      const hit = restaurantCache.get(id);
      if (hit && !options?.fresh && now() - hit.at < CACHE_MS) return hit.value;
      const value = (async () => {
        const at = await ctx.browseLocation();
        const [wire, terms] = await Promise.all([
          http.request<WireRestaurant>('GET', `/catalog/restaurants/${encodeURIComponent(id)}`, {
            query: { lat: at.lat, lng: at.lng },
            anonymous: true,
          }),
          ctx.zoneTerms(at).catch(() => null),
        ]);
        return toRestaurant(wire, terms);
      })();
      restaurantCache.set(id, { at: now(), value });
      value.catch(() => restaurantCache.delete(id));
      return value;
    },
  };
  return ctx;
}
