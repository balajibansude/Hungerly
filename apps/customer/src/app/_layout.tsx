import { colors } from '@hungerly/ui';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SessionGate } from '@/features/auth/SessionGate';
import { useSessionStore } from '@/features/auth/session';
import { FavoritesSync } from '@/features/favorites/FavoritesSync';
import { ServicesProvider } from '@/services';

// Hold the native splash until the first render, so it hands over to the app without a gap.
SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const isSignedIn = useSessionStore((state) => state.session !== null);

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => undefined);
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ServicesProvider>
          <StatusBar style="dark" />
          <SessionGate>
          <FavoritesSync />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            {/* Startup: a short logo splash, then Home. */}
            <Stack.Screen name="index" options={{ animation: 'fade' }} />

            {/* Browsing never requires an account: guests can explore and build a cart. */}
            <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
            <Stack.Screen name="restaurants/index" />
            <Stack.Screen name="restaurants/[id]" />
            <Stack.Screen name="food/[id]" options={{ presentation: 'modal' }} />
            <Stack.Screen name="cuisines" options={{ presentation: 'modal' }} />
            <Stack.Screen name="cart" />
            <Stack.Screen name="leaderboard" />
            {/* Shows first-time setup or profile editing; redirects home with neither. */}
            <Stack.Screen name="profile-setup" />

            {/*
              Signing in removes the (auth) screens from the stack, which reveals the screen
              the customer started from (e.g. the cart at checkout) with its state intact.
            */}
            <Stack.Protected guard={!isSignedIn}>
              <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
            </Stack.Protected>

            {/* Account data. A UX guard only — the backend enforces access (SECURITY.md). */}
            <Stack.Protected guard={isSignedIn}>
              <Stack.Screen name="favorites" />
              <Stack.Screen name="addresses" />
              <Stack.Screen name="address-form" />
              {/* After checkout: Confirmation → Instructions → Tracking, for one placed order. */}
              <Stack.Screen name="order/[id]/confirmation" options={{ gestureEnabled: false }} />
              <Stack.Screen name="order/[id]/instructions" />
              <Stack.Screen name="order/[id]/tracking" />
            </Stack.Protected>
          </Stack>
          </SessionGate>
        </ServicesProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
});
