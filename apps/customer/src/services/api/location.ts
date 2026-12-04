import { ServiceError } from '@hungerly/app-core';
import type { Address, GeoPoint } from '@hungerly/types';

import { validateAddress } from '@/features/addresses/validation';

import type { LocationService } from '../contracts';
import type { ApiContext } from './context';
import { translated } from './errors';
import { toAddress } from './mappers';
import type { WireAddress } from './wire';

/**
 * Saved addresses (`/customer/addresses`). The selected delivery address lives on the
 * server cart (`PUT /customer/cart/address`), so checkout and every device agree on it.
 *
 * The app has no map picker yet, so a new address without a location is pinned at the
 * customer's current browse location (the selected address, else the default area). Our
 * API needs a point to check the zone and price delivery; the rider still navigates by the
 * address text. An edited address keeps its saved point.
 */

export function createApiLocationService(ctx: ApiContext): LocationService {
  const requireSignedIn = () => {
    if (!ctx.isSignedIn()) {
      throw new ServiceError('not_found', 'Log in to choose a delivery address.');
    }
  };

  async function stateFor(at: GeoPoint): Promise<string> {
    try {
      const place = await ctx.http.request<{ city: string | null; state: string | null }>('GET', '/catalog/place', {
        query: { lat: at.lat, lng: at.lng },
        anonymous: true,
      });
      return place.state || 'Maharashtra';
    } catch {
      return 'Maharashtra';
    }
  }

  const service: LocationService = {
    getDeliveryAddress: () =>
      translated(async () => {
        requireSignedIn();
        const { selected } = await ctx.addresses();
        if (!selected) throw new ServiceError('not_found', 'Add a delivery address to see what delivers to you.');
        return toAddress(selected);
      }),

    listAddresses: () =>
      translated(async () => {
        requireSignedIn();
        const { addresses, selected } = await ctx.addresses();
        return { addresses: addresses.map(toAddress), selectedId: selected?.id ?? '' };
      }),

    saveAddress: ({ id, location, ...fields }) =>
      translated(async (): Promise<Address> => {
        requireSignedIn();
        const result = validateAddress({ ...fields, line2: fields.line2 ?? '', landmark: fields.landmark ?? '' });
        if (!result.valid) throw new ServiceError('validation', Object.values(result.errors)[0]!);
        const v = result.value;
        const existing = id ? (await ctx.addresses()).addresses.find((a) => a.id === id) : undefined;
        if (id && !existing) throw new ServiceError('not_found', 'This address no longer exists.');
        const point = location ?? existing?.location ?? (await ctx.browseLocation());
        const body = {
          label: v.label,
          line1: v.line1,
          line2: v.line2 ?? null,
          landmark: v.landmark ?? null,
          locality: v.locality,
          city: v.city,
          state: existing?.state ?? (await stateFor(point)),
          postal_code: v.postalCode,
          location: { lat: point.lat, lng: point.lng },
        };
        const saved = id
          ? await ctx.http.request<WireAddress>('PATCH', `/customer/addresses/${encodeURIComponent(id)}`, { body })
          : await ctx.http.request<WireAddress>('POST', '/customer/addresses', { body });
        ctx.invalidateAddresses();
        return toAddress(saved);
      }),

    deleteAddress: (id) =>
      translated(async () => {
        requireSignedIn();
        const { addresses } = await ctx.addresses();
        if (!addresses.some((a) => a.id === id)) throw new ServiceError('not_found', 'This address no longer exists.');
        if (addresses.length === 1) {
          throw new ServiceError('validation', 'Add another address before removing this one.');
        }
        await ctx.http.request('DELETE', `/customer/addresses/${encodeURIComponent(id)}`);
        ctx.invalidateAddresses();
      }),

    setDeliveryAddress: (id) =>
      translated(async () => {
        requireSignedIn();
        const cart = await ctx.http.request<{ address: WireAddress | null }>('PUT', '/customer/cart/address', {
          body: { address_id: id },
        });
        ctx.invalidateAddresses();
        if (!cart.address) throw new ServiceError('not_found', 'This address no longer exists.');
        return toAddress(cart.address);
      }),
  };
  return service;
}
