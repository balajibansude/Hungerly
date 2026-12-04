import { ServiceError } from '@hungerly/app-core';
import type { CartItem, Id, OrderDeliveryAddress } from '@hungerly/types';
import { formatMoney } from '@hungerly/utils';

import { isApiError } from '@/lib/api';

import type { InstructionSet, OrderService, PlaceOrderInput } from '../contracts';
import type { ApiContext } from './context';
import { toServiceError, translated } from './errors';
import { inr, toAddress, toOrderDetails, toOrderSummary, toReview } from './mappers';
import type { WireBill, WireCart, WireOrderDetail, WireOrderSummary, WireReview, WireReviewState } from './wire';

/**
 * Orders over the SwadNow API.
 *
 * The app keeps its cart on the device. At checkout `placeOrder` copies it to the server
 * cart (`/customer/cart*`), sets the delivery address, and lets the server price it. The
 * server's bill always wins: if its total differs from the estimate the customer saw, no
 * order is placed and the error explains the real bill; placing again with the same cart
 * confirms that total. The order is then created with `expected_total_minor` set to it, so a
 * price change in between is caught by the server too (`order.price_changed`).
 */

/** Same cart + same address ⇒ same signature (quantities and options included). */
export function cartSignature(input: Pick<PlaceOrderInput, 'restaurantId' | 'items' | 'deliveryAddressId'>): string {
  const lines = input.items
    .map((i) => `${i.foodId}:${i.quantity}:${i.selectedOptions.map((o) => o.optionId).sort().join(',')}:${i.notes ?? ''}`)
    .sort();
  return [input.restaurantId, input.deliveryAddressId, ...lines].join('|');
}

const BLOCKING_MESSAGES: Record<string, (cart: WireCart) => string> = {
  'cart.empty': () => 'Your cart is empty or has changed. Please add the dishes again.',
  'cart.item_unavailable': (c) =>
    `${c.items.filter((i) => !i.is_available).map((i) => i.name).join(', ') || 'An item'} is out of stock right now. Remove it to continue.`,
  'restaurant.closed': (c) => `${c.restaurant?.name ?? 'The restaurant'} isn't taking orders right now.`,
  'address.missing': () => 'Choose a delivery address to place your order.',
  'address.unserviceable': (c) =>
    `${c.restaurant?.name ?? 'This restaurant'} doesn't deliver to the selected address. Choose another address or restaurant.`,
  'cart.below_minimum': () => 'Your order is below the restaurant’s minimum order amount.',
};

export function blockingMessage(cart: WireCart): string {
  const reason = cart.blocking_reasons[0] ?? 'cart.empty';
  return (BLOCKING_MESSAGES[reason] ?? (() => 'This order can’t be placed right now.'))(cart);
}

/** "Items ₹368.00 · Packaging ₹15.00 · Delivery ₹17.80 (incl. late-night ₹25.00) · …" */
export function billBreakdown(b: WireBill): string {
  const parts = [`Items ${formatMoney(inr(b.subtotal_minor))}`];
  if (b.packaging_fee_minor) parts.push(`packaging ${formatMoney(inr(b.packaging_fee_minor))}`);
  if (b.delivery_fee_minor) {
    const extras = [
      b.night_fee_minor ? `late-night ${formatMoney(inr(b.night_fee_minor))}` : null,
      b.rain_fee_minor ? `rain ${formatMoney(inr(b.rain_fee_minor))}` : null,
    ].filter(Boolean);
    parts.push(
      `delivery ${formatMoney(inr(b.delivery_fee_minor))}${extras.length ? ` (incl. ${extras.join(', ')})` : ''}`,
    );
  } else parts.push('free delivery');
  if (b.platform_fee_minor) parts.push(`platform fee ${formatMoney(inr(b.platform_fee_minor))}`);
  if (b.tax_minor) parts.push(`taxes ${formatMoney(inr(b.tax_minor))}`);
  if (b.discount_minor) parts.push(`discount −${formatMoney(inr(b.discount_minor))}`);
  if (b.penalty_fee_minor) parts.push(`earlier cancellation fee ${formatMoney(inr(b.penalty_fee_minor))}`);
  return parts.join(' · ');
}

export function priceChangeMessage(bill: WireBill, estimateMinor: number): string {
  return (
    `Your final bill is ${formatMoney(inr(bill.total_minor))} (you saw ${formatMoney(inr(estimateMinor))}): ` +
    `${billBreakdown(bill)}. Nothing has been ordered yet — tap Place order again to confirm ` +
    `${formatMoney(inr(bill.total_minor))}.`
  );
}

function newIdempotencyKey(): string {
  const bytes = new Uint8Array(16);
  const c = (globalThis as { crypto?: { getRandomValues?: (a: Uint8Array) => Uint8Array } }).crypto;
  if (c?.getRandomValues) c.getRandomValues(bytes);
  else for (let i = 0; i < 16; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

const instructionSetBody = (set: InstructionSet) => ({
  options: set.options,
  note: set.note.trim(),
  voice_note_seconds: set.voiceNote ? Math.max(1, Math.min(30, Math.round(set.voiceNote.durationSeconds))) : null,
});

export function createApiOrderService(ctx: ApiContext): OrderService {
  const { http } = ctx;
  /** The server total the customer was last shown for a cart, by cart signature. */
  let quote: { signature: string; totalMinor: number } | null = null;
  /** One idempotency key per cart until it is ordered, so a retried request can't order twice. */
  const keys = new Map<string, string>();
  /** Addresses of orders placed in this session (the order API returns text only). */
  const placedAddresses = new Map<Id, OrderDeliveryAddress>();

  async function syncCart(input: PlaceOrderInput): Promise<WireCart> {
    await http.request('DELETE', '/customer/cart');
    let cart: WireCart | null = null;
    for (const [index, item] of input.items.entries()) {
      cart = await http.request<WireCart>('POST', '/customer/cart/items', {
        body: {
          menu_item_id: item.foodId,
          quantity: item.quantity,
          option_ids: item.selectedOptions.map((o) => o.optionId),
          ...(item.notes ? { notes: item.notes } : {}),
          replace_cart: index === 0,
        },
      });
    }
    cart = await http.request<WireCart>('PUT', '/customer/cart/address', {
      body: { address_id: input.deliveryAddressId },
    });
    ctx.invalidateAddresses(); // the selected address is the cart's
    return cart;
  }

  return {
    quote: (input) =>
      translated(async () => {
        const cart = await syncCart({ ...input, paymentMethod: 'cod', total: { amountMinor: 0, currency: 'INR' } });
        const b = cart.bill;
        const inr = (minor: number) => ({ amountMinor: minor, currency: 'INR' as const });
        const lines = [
          { label: 'Item total', amount: inr(b.subtotal_minor) },
          { label: 'Packaging', amount: inr(b.packaging_fee_minor) },
          { label: 'Delivery fee', amount: inr(b.delivery_fee_minor) },
          { label: 'Night-time charge', amount: inr(b.night_fee_minor) },
          { label: 'Rain surcharge', amount: inr(b.rain_fee_minor) },
          { label: 'Platform fee', amount: inr(b.platform_fee_minor) },
          { label: 'Taxes', amount: inr(b.tax_minor) },
          { label: 'Earlier cancellation fee', amount: inr(b.penalty_fee_minor) },
          { label: 'Tip', amount: inr(b.tip_minor) },
          { label: 'Discount', amount: inr(b.discount_minor), negative: true },
        ].filter((l) => l.label === 'Item total' || l.amount.amountMinor > 0);
        // The customer is now shown this total: placing the order with it needs no second check.
        quote = { signature: cartSignature(input), totalMinor: b.total_minor };
        return {
          lines,
          total: inr(b.total_minor),
          canCheckout: cart.can_checkout,
          message: cart.can_checkout ? null : blockingMessage(cart),
        };
      }),

    listOrders: () =>
      translated(async () => {
        const page = await http.request<{ items: WireOrderSummary[]; next_cursor: string | null }>(
          'GET',
          '/customer/orders',
          { query: { limit: 20 } },
        );
        return {
          items: page.items.map((o) => toOrderSummary(o, placedAddresses.get(o.id))),
          nextCursor: page.next_cursor,
        };
      }),

    getOrder: (orderId) =>
      translated(async () => {
        const path = `/customer/orders/${encodeURIComponent(orderId)}`;
        const order = await http.request<WireOrderDetail>('GET', path);
        const review =
          order.status === 'delivered'
            ? await http.request<WireReviewState>('GET', `${path}/review`).catch(() => null)
            : null;
        return toOrderDetails(order, review, placedAddresses.get(orderId));
      }),

    reviewOrder: (orderId, { rating, comment }) =>
      translated(async () => {
        const body: { rating: number; comment?: string } = { rating };
        if (comment?.trim()) body.comment = comment.trim();
        const review = await http.request<WireReview>(
          'POST',
          `/customer/orders/${encodeURIComponent(orderId)}/review`,
          { body },
        );
        return toReview(review);
      }),

    placeOrder: async (input) => {
      if (input.items.length === 0 || input.items.some((i: CartItem) => i.restaurantId !== input.restaurantId)) {
        throw new ServiceError('validation', 'Your cart is empty or has changed.');
      }
      if (input.paymentMethod !== 'cod') {
        throw new ServiceError('validation', 'Online payment is coming soon. Choose cash on delivery.');
      }
      const signature = cartSignature(input);
      try {
        const cart = await syncCart(input);
        if (!cart.can_checkout) throw new ServiceError('validation', blockingMessage(cart));
        const serverTotal = cart.bill.total_minor;
        const confirmed =
          serverTotal === input.total.amountMinor ||
          (quote?.signature === signature && quote.totalMinor === serverTotal);
        if (!confirmed) {
          quote = { signature, totalMinor: serverTotal };
          throw new ServiceError('validation', priceChangeMessage(cart.bill, input.total.amountMinor));
        }
        let key = keys.get(signature);
        if (!key) {
          key = newIdempotencyKey();
          keys.set(signature, key);
        }
        let res: { order: WireOrderSummary };
        try {
          res = await http.request<{ order: WireOrderSummary }>('POST', '/customer/orders', {
            body: { payment_method: 'cod', expected_total_minor: serverTotal },
            headers: { 'Idempotency-Key': key },
          });
        } catch (error) {
          if (isApiError(error) && error.code === 'order.price_changed') {
            const bill = error.extra.bill as WireBill | undefined;
            if (bill) {
              quote = { signature, totalMinor: bill.total_minor };
              throw new ServiceError('validation', priceChangeMessage(bill, serverTotal));
            }
          }
          throw error;
        }
        keys.delete(signature);
        quote = null;
        const { id: _id, ...address } = cart.address ? toAddress(cart.address) : ({} as never);
        const deliveryAddress = cart.address ? (address as OrderDeliveryAddress) : undefined;
        if (deliveryAddress) placedAddresses.set(res.order.id, deliveryAddress);
        return toOrderSummary(res.order, deliveryAddress);
      } catch (error) {
        throw toServiceError(error);
      }
    },

    saveInstructions: (orderId, instructions) =>
      translated(async () => {
        await http.request('PUT', `/customer/orders/${encodeURIComponent(orderId)}/instructions`, {
          body: {
            restaurant: instructionSetBody(instructions.restaurant),
            delivery: instructionSetBody(instructions.delivery),
          },
        });
      }),
  };
}
