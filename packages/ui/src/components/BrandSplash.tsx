import { Image, type ImageSource } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { colors } from '../theme/colors';
import { spacing } from '../theme/layout';
import { Text } from './Text';

export interface BrandSplashProps {
  /** Brand name, spoken to screen readers and shown when there is no logo. */
  name: string;
  /** Logo artwork (square). Rendered with `contain`, so its aspect ratio is never altered. */
  logo?: ImageSource | number;
  /** Optional line under the brand. */
  tagline?: string;
}

/** Longest wait for the logo to decode before the reveal plays anyway. */
const LOAD_FALLBACK_MS = 1200;
const REVEAL_MS = 650;

/**
 * Startup screen on Warm Cream, the same colour as the native splash, so the hand-off is
 * seamless. The logo reveals (fade + gentle scale-up) only once its artwork has decoded,
 * so the animation never plays over a blank frame. Only opacity and transform are
 * animated, on the UI thread via Reanimated. Reduced-motion users get the final frame.
 */
export function BrandSplash({ name, logo, tagline }: BrandSplashProps) {
  const reduceMotion = useReducedMotion();
  const [ready, setReady] = useState(logo === undefined);
  const reveal = useSharedValue(0);

  useEffect(() => {
    if (ready) return undefined;
    const timer = setTimeout(() => setReady(true), LOAD_FALLBACK_MS);
    return () => clearTimeout(timer);
  }, [ready]);

  useEffect(() => {
    if (!ready) return;
    reveal.value = withTiming(1, {
      duration: reduceMotion ? 0 : REVEAL_MS,
      easing: Easing.out(Easing.cubic),
    });
  }, [ready, reduceMotion, reveal]);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: reveal.value,
    transform: [{ scale: 0.92 + 0.08 * reveal.value }],
  }));

  const textStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, (reveal.value - 0.5) / 0.5),
  }));

  return (
    <View style={styles.container} accessible accessibilityLabel={`${name} is loading`}>
      <StatusBar style="dark" />
      <View style={styles.brand}>
        {logo !== undefined ? (
          <Animated.View style={logoStyle}>
            <Image
              source={logo}
              style={styles.logo}
              contentFit="contain"
              cachePolicy="memory-disk"
              onLoad={() => setReady(true)}
            />
          </Animated.View>
        ) : (
          <Animated.View style={logoStyle}>
            <Text variant="brand" color="primary">
              {name}
            </Text>
          </Animated.View>
        )}
        {tagline && (
          <Animated.View style={textStyle}>
            <Text variant="body" color="textSecondary">
              {tagline}
            </Text>
          </Animated.View>
        )}
      </View>
      <Animated.View entering={FadeIn.delay(600)} style={styles.loader}>
        <ActivityIndicator color={colors.primary} />
      </Animated.View>
    </View>
  );
}

/** Splash logo size; matches `imageWidth` of the native splash so the hand-off is seamless. */
export const BRAND_SPLASH_LOGO_SIZE = 200;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  brand: { alignItems: 'center', gap: spacing.xs },
  logo: { width: BRAND_SPLASH_LOGO_SIZE, height: BRAND_SPLASH_LOGO_SIZE },
  loader: { position: 'absolute', bottom: spacing['5xl'] },
});
