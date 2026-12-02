import { useQuery } from '@hungerly/app-core';
import {
  Card,
  colors,
  EmptyState,
  ErrorState,
  LoadingState,
  OrderStatusBadge,
  screenGutter,
  spacing,
  Text,
} from '@hungerly/ui';
import type { OrderSummary } from '@hungerly/types';
import { formatMoney } from '@hungerly/utils';
import { router } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useRefetchOnFocus } from '@/features/addresses/useRefetchOnFocus';
import { useSessionStore } from '@/features/auth/session';
import { orderRoutes } from '@/features/orders/flow';
import { dateTimeOf } from '@/features/orders/tracking';
import { useServices } from '@/services';

/** Order history: every order, newest first; tap one to track it (or see how it went). */
export default function OrdersScreen() {
  const isSignedIn = useSessionStore((s) => s.session !== null);

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <View style={styles.header}>
        <Text variant="h1" accessibilityRole="header">
          Orders
        </Text>
      </View>
      {isSignedIn ? (
        <OrderHistory />
      ) : (
        <EmptyState
          icon="receipt-outline"
          title="Log in to see your orders"
          message="Your order history and tracking are linked to your account. Browsing doesn't need one."
          actionLabel="Log in or sign up"
          onAction={() => router.push({ pathname: '/login', params: { reason: 'orders' } })}
        />
      )}
    </SafeAreaView>
  );
}

/** Only mounted for signed-in customers, so guests never request account data. */
function OrderHistory() {
  const { orders } = useServices();
  const result = useQuery('orders', () => orders.listOrders());

  // Statuses change while the customer is away (kitchen, rider): reload on every visit.
  useRefetchOnFocus(result.refetch);

  if (result.status === 'loading') return <LoadingState label="Loading your orders" />;
  if (result.status === 'error') return <ErrorState onRetry={result.refetch} />;
  if (result.data.items.length > 0) {
    return (
      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={result.isRefreshing} onRefresh={result.refetch} tintColor={colors.primary} />
        }
      >
        {result.data.items.map((order) => (
          <OrderRow key={order.id} order={order} />
        ))}
      </ScrollView>
    );
  }
  return (
    <EmptyState
      icon="receipt-outline"
      title="No orders yet"
      message="When you place an order, you can track it and reorder from here."
      actionLabel="Find something to eat"
      onAction={() => router.navigate('/home')}
    />
  );
}

function OrderRow({ order }: { order: OrderSummary }) {
  const items = order.lines.map((l) => `${l.quantity} × ${l.name}`).join(', ');
  return (
    <Pressable
      onPress={() => router.push(orderRoutes.tracking(order.id))}
      accessibilityRole="button"
      accessibilityLabel={`Order ${order.orderNumber} from ${order.restaurantName}, ${formatMoney(order.total)}`}
      testID={`order-row-${order.orderNumber}`}
    >
      <Card style={styles.card}>
        <View style={styles.row}>
          <Text variant="h3" style={styles.flex} numberOfLines={1}>
            {order.restaurantName}
          </Text>
          <OrderStatusBadge status={order.status} />
        </View>
        <Text variant="bodySmall" color="textSecondary" numberOfLines={2}>
          {items}
        </Text>
        <View style={styles.row}>
          <Text variant="caption" color="textSecondary" style={styles.flex}>
            #{order.orderNumber} · {dateTimeOf(order.placedAt)}
          </Text>
          <Text variant="label">{formatMoney(order.total)}</Text>
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: screenGutter, paddingBottom: spacing['2xl'], gap: spacing.md },
  card: { padding: spacing.lg, gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  screen: { flex: 1 },
  header: { paddingHorizontal: screenGutter, paddingTop: spacing.sm, paddingBottom: spacing.md },
});
