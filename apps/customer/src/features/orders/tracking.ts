import type { OrderStatus } from '@hungerly/types';

import type { OrderDetails, RiderStage } from '@/services';

/** Orders still moving: tracking refreshes these on a timer. */
export function isLiveOrder(status: OrderStatus): boolean {
  return status !== 'delivered' && status !== 'cancelled';
}

const RIDER_STAGE_LABELS: Record<RiderStage, string> = {
  accepted: 'Heading to the restaurant',
  arrived_at_restaurant: 'At the restaurant',
  picked_up: 'Picked up your order',
  on_the_way: 'On the way to you',
  arrived_at_customer: 'Arrived at your door',
  returning: 'Taking the food back to the restaurant',
};

export function riderStageLabel(stage: RiderStage): string {
  return RIDER_STAGE_LABELS[stage];
}

/** "motorcycle" → "Motorcycle", "ev_scooter" → "EV scooter". */
export function vehicleLabel(vehicle: string | null): string | null {
  if (!vehicle) return null;
  const words = vehicle.split('_').map((w) => (w === 'ev' ? 'EV' : w));
  const text = words.join(' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** One sentence about where the order is now, from the server's statuses. */
export function progressText(order: Pick<OrderDetails, 'status' | 'restaurantName' | 'rider'>): string {
  const rider = order.rider;
  const name = rider?.firstName ?? 'Your delivery partner';
  switch (order.status) {
    case 'pending_payment':
      return 'Waiting for your payment to go through.';
    case 'placed':
      return `Waiting for ${order.restaurantName} to accept your order.`;
    case 'preparing':
      if (rider?.stage === 'arrived_at_restaurant') return `${order.restaurantName} is preparing your food. ${name} is at the restaurant.`;
      if (rider) return `${order.restaurantName} is preparing your food. ${name} is heading to the restaurant.`;
      return `${order.restaurantName} is preparing your food.`;
    case 'ready_for_pickup':
      return rider
        ? `Your food is packed. ${name} will pick it up shortly.`
        : 'Your food is packed and waiting for a delivery partner.';
    case 'picked_up':
      if (rider?.stage === 'arrived_at_customer') return `${name} has arrived. Share your delivery code.`;
      if (rider?.stage === 'returning') return 'There was a problem with the delivery. Our team is on it.';
      return `${name} is on the way to you.`;
    case 'delivered':
      return 'Delivered. Enjoy your meal!';
    case 'cancelled':
      return 'This order was cancelled.';
  }
}

/** "8:42 pm" in the device's locale and timezone. */
export function timeOf(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

/** "13 Nov, 8:42 pm". */
export function dateTimeOf(iso: string): string {
  const d = new Date(iso);
  return `${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}, ${timeOf(iso)}`;
}
