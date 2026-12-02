import { Button, Card, colors, Icon, spacing, Text, TextField } from '@hungerly/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { OrderReview } from '@/services';
import { userMessage } from '@/services';

const STARS = [1, 2, 3, 4, 5] as const;
const COMMENT_MAX = 1000;

function Stars({ value, onChange }: { value: number; onChange?: (rating: number) => void }) {
  return (
    <View style={styles.stars} accessibilityRole={onChange ? 'radiogroup' : undefined}>
      {STARS.map((n) => {
        const filled = n <= value;
        const star = <Icon name={filled ? 'star' : 'star-outline'} size="lg" color={filled ? 'warning' : 'textSecondary'} />;
        return onChange ? (
          <Pressable
            key={n}
            onPress={() => onChange(n)}
            hitSlop={6}
            accessibilityRole="radio"
            accessibilityState={{ checked: n === value }}
            accessibilityLabel={`${n} ${n === 1 ? 'star' : 'stars'}`}
            testID={`review-star-${n}`}
          >
            {star}
          </Pressable>
        ) : (
          <View key={n}>{star}</View>
        );
      })}
    </View>
  );
}

/**
 * Rate the restaurant after delivery. Shows the saved review once given; the server allows
 * one review per order, by its customer, after delivery.
 */
export function ReviewCard({
  restaurantName,
  review,
  canReview,
  onSubmit,
}: {
  restaurantName: string;
  review: OrderReview | null;
  canReview: boolean;
  onSubmit: (input: { rating: number; comment?: string }) => Promise<void>;
}) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (review) {
    return (
      <Card style={styles.card} testID="order-review">
        <Text variant="h3" accessibilityRole="header">
          Your review
        </Text>
        <View accessible accessibilityLabel={`You rated ${restaurantName} ${review.rating} out of 5`}>
          <Stars value={review.rating} />
        </View>
        {review.comment ? (
          <Text variant="bodySmall" color="textSecondary">
            “{review.comment}”
          </Text>
        ) : null}
        {review.reply ? (
          <Text variant="bodySmall">
            Reply from {restaurantName}: {review.reply}
          </Text>
        ) : null}
      </Card>
    );
  }
  if (!canReview) return null;

  const submit = () => {
    if (rating === 0 || sending) return;
    setSending(true);
    setError(null);
    onSubmit({ rating, comment: comment.trim() || undefined })
      .catch((e: unknown) => setError(userMessage(e)))
      .finally(() => setSending(false));
  };

  return (
    <Card style={styles.card} testID="order-review-form">
      <Text variant="h3" accessibilityRole="header">
        How was {restaurantName}?
      </Text>
      <Stars value={rating} onChange={setRating} />
      <TextField
        label="Tell others about your order (optional)"
        value={comment}
        onChangeText={setComment}
        maxLength={COMMENT_MAX}
        multiline
        testID="review-comment"
      />
      {error ? (
        <Text variant="bodySmall" color="error" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      <Button
        label="Submit review"
        onPress={submit}
        disabled={rating === 0}
        loading={sending}
        fullWidth
        testID="review-submit"
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.lg, gap: spacing.md, borderColor: colors.border },
  stars: { flexDirection: 'row', gap: spacing.sm },
});
