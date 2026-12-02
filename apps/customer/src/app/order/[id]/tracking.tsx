import { useQuery } from '@hungerly/app-core';
import {
  Button,
  Card,
  colors,
  Divider,
  Icon,
  LoadingState,
  OrderStatusBadge,
  orderStatusLabel,
  radius,
  Screen,
  ScreenHeader,
  screenGutter,
  spacing,
  Text,
} from '@hungerly/ui';
import { formatMoney } from '@hungerly/utils';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import {
  describeSection,
  useOrderInstructions,
  type InstructionSectionId,
} from '@/features/instructions/store';
import { OrderDeliveryAddress } from '@/features/orders/components/OrderDeliveryAddress';
import { OrderNotFound } from '@/features/orders/components/OrderNotFound';
import { ReviewCard } from '@/features/orders/components/ReviewCard';
import { usePlacedOrder } from '@/features/orders/store';
import {
  isLiveOrder,
  progressText,
  riderStageLabel,
  timeOf,
  vehicleLabel,
} from '@/features/orders/tracking';
import { isServiceError, useServices, type OrderDetails, type OrderReview } from '@/services';

const SECTION_TITLES: Record<InstructionSectionId, string> = {
  restaurant: 'For the restaurant',
  delivery: 'For your delivery partner',
};

/** How often a live order is re-read from the server. */
const POLL_MS = 10_000;

/**
 * Order tracking: the order's real status from the server (refreshed every few seconds
 * while it is live), the delivery partner and the code to give them at the door, the
 * timeline, the bill, the saved instructions, and the restaurant review after delivery.
 */
export default function OrderTrackingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { orders } = useServices();
  const placed = usePlacedOrder(id);
  const draft = useOrderInstructions(id ?? '');
  const detail = useQuery(`order:${id ?? ''}`, () => orders.getOrder(id ?? ''));
  const [review, setReview] = useState<OrderReview | null>(null);

  const status = detail.status === 'success' ? detail.data.status : placed?.status;
  const live = status ? isLiveOrder(status) : false;
  const { refetch } = detail;
  useEffect(() => {
    if (!live) return;
    const timer = setInterval(refetch, POLL_MS);
    return () => clearInterval(timer);
  }, [live, refetch]);

  const goHome = () => router.replace('/home');

  if (detail.status === 'loading' && !placed) {
    return (
      <Screen>
        <ScreenHeader title="Track order" onBack={goHome} />
        <LoadingState label="Loading your order" />
      </Screen>
    );
  }
  const order: OrderDetails | null = detail.status === 'success' ? detail.data : null;
  const summary = order ?? placed;
  if (!summary) {
    // A missing order (or one that isn't this customer's) looks the same.
    if (detail.status === 'error' && isServiceError(detail.error) && detail.error.code !== 'not_found') {
      return (
        <Screen>
          <ScreenHeader title="Track order" onBack={goHome} />
          <View style={styles.content}>
            <Text color="textSecondary">We couldn&apos;t load this order. Pull to retry.</Text>
            <Button label="Retry" onPress={refetch} />
          </View>
        </Screen>
      );
    }
    return <OrderNotFound />;
  }

  // Show only what the order actually has: saved instructions, not unsent edits.
  const saved = draft.savedAt !== null;
  const shownReview = review ?? order?.review ?? null;

  return (
    <Screen>
      <ScreenHeader title="Track order" subtitle={`Order #${summary.orderNumber}`} onBack={goHome} />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={detail.isRefreshing} onRefresh={refetch} tintColor={colors.primary} />
        }
      >
        <Card style={styles.card} testID="tracking-status">
          <View style={styles.row}>
            <Text variant="h3" style={styles.flex}>
              {summary.restaurantName}
            </Text>
            <OrderStatusBadge status={summary.status} />
          </View>
          <Text variant="body" accessibilityLiveRegion="polite" testID="tracking-progress">
            {order ? progressText(order) : 'Getting the latest status…'}
          </Text>
          {order?.estimatedDeliveryAt && live ? (
            <Text variant="bodySmall" color="textSecondary">
              Expected by {timeOf(order.estimatedDeliveryAt)}
            </Text>
          ) : null}
        </Card>

        {order?.deliveryCode ? (
          <Card style={[styles.card, styles.codeCard]} testID="tracking-delivery-code">
            <Text variant="label" color="primaryText">
              Delivery code
            </Text>
            <Text variant="display" accessibilityLabel={`Delivery code ${order.deliveryCode.split('').join(' ')}`}>
              {order.deliveryCode}
            </Text>
            <Text variant="bodySmall" color="textSecondary">
              Share this code with your delivery partner when your food arrives. Never share it before.
            </Text>
          </Card>
        ) : null}

        {order?.rider ? (
          <Card style={styles.card} testID="tracking-rider">
            <View style={styles.row}>
              <Icon name="bicycle-outline" color="primary" />
              <View style={styles.flex}>
                <Text variant="h3">{order.rider.firstName}</Text>
                <Text variant="bodySmall" color="textSecondary">
                  {[vehicleLabel(order.rider.vehicleType), order.rider.maskedPhone].filter(Boolean).join(' · ')}
                </Text>
              </View>
            </View>
            <Text variant="bodySmall">{riderStageLabel(order.rider.stage)}</Text>
          </Card>
        ) : null}

        {order && order.timeline.length > 0 ? (
          <Card style={styles.card} testID="tracking-timeline">
            <Text variant="h3" accessibilityRole="header">
              Progress
            </Text>
            {order.timeline.map((entry, index) => (
              <View key={`${entry.status}-${entry.at}`} style={styles.row}>
                <Icon
                  name={index === order.timeline.length - 1 ? 'radio-button-on' : 'checkmark-circle'}
                  size="sm"
                  color="primary"
                />
                <Text variant="body" style={styles.flex}>
                  {orderStatusLabel(entry.status)}
                </Text>
                <Text variant="bodySmall" color="textSecondary">
                  {timeOf(entry.at)}
                </Text>
              </View>
            ))}
          </Card>
        ) : null}

        {order ? (
          <ReviewCard
            restaurantName={order.restaurantName}
            review={shownReview}
            canReview={order.canReview && !review}
            onSubmit={async (input) => {
              setReview(await orders.reviewOrder(order.id, input));
            }}
          />
        ) : null}

        <OrderDeliveryAddress order={summary} />

        <Card style={styles.card} testID="tracking-instructions">
          <Text variant="h3" accessibilityRole="header">
            Your instructions
          </Text>
          {(['restaurant', 'delivery'] as const).map((section, index) => {
            const lines = saved ? describeSection(section, draft[section]) : [];
            return (
              <View key={section} style={styles.section}>
                {index > 0 && <Divider />}
                <Text variant="label">{SECTION_TITLES[section]}</Text>
                <Text variant="bodySmall" color="textSecondary">
                  {lines.length > 0 ? lines.join(' · ') : 'No instructions'}
                </Text>
              </View>
            );
          })}
        </Card>

        <Card style={styles.card} testID="tracking-bill">
          <Text variant="h3" accessibilityRole="header">
            Bill
          </Text>
          {summary.lines.map((line) => (
            <View key={line.name} style={styles.row}>
              <Text variant="body" style={styles.flex}>
                {line.quantity} × {line.name}
              </Text>
              <Text variant="body">{formatMoney(line.lineTotal)}</Text>
            </View>
          ))}
          {order ? (
            <>
              <Divider />
              <BillRow label="Packaging" amount={order.bill.packagingFee.amountMinor} />
              <BillRow label="Delivery" amount={order.bill.deliveryFee.amountMinor} />
              <BillRow label="Platform fee" amount={order.bill.platformFee.amountMinor} />
              <BillRow label="Taxes" amount={order.bill.tax.amountMinor} />
              <BillRow label="Earlier cancellation fee" amount={order.bill.penaltyFee.amountMinor} />
              <BillRow label="Discount" amount={-order.bill.discount.amountMinor} />
            </>
          ) : null}
          <Divider />
          <View style={styles.row}>
            <Text variant="h3" style={styles.flex}>
              {order?.paymentMethod === 'cod' ? 'To pay in cash' : 'Total'}
            </Text>
            <Text variant="h3">{formatMoney(summary.total)}</Text>
          </View>
        </Card>

        <Button label="Back to home" variant="outline" onPress={goHome} fullWidth />
      </ScrollView>
    </Screen>
  );
}

function BillRow({ label, amount }: { label: string; amount: number }) {
  if (amount === 0) return null;
  return (
    <View style={styles.row}>
      <Text variant="bodySmall" color="textSecondary" style={styles.flex}>
        {label}
      </Text>
      <Text variant="bodySmall" color="textSecondary">
        {amount < 0 ? '−' : ''}
        {formatMoney({ amountMinor: Math.abs(amount), currency: 'INR' })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: screenGutter, paddingBottom: spacing['2xl'], gap: spacing.lg },
  card: { padding: spacing.lg, gap: spacing.md },
  codeCard: { backgroundColor: colors.primarySoft, borderRadius: radius.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  section: { gap: spacing.xs },
});
