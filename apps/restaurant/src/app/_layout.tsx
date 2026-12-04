import { colors } from '@hungerly/ui';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { routeAccessFor, useSessionStore } from '@/features/auth/session';

// Hold the native splash until the first render, so it hands over to the app without a gap.
SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const session = useSessionStore((state) => state.session);
  const access = routeAccessFor(session);

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => undefined);
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            {/* Startup gate: decides between login, onboarding and the restaurant workspace. */}
            <Stack.Screen name="index" options={{ animation: 'fade' }} />

            <Stack.Protected guard={access.signedOut}>
              <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
            </Stack.Protected>

            <Stack.Protected guard={access.needsOnboarding}>
              <Stack.Screen name="(onboarding)" options={{ animation: 'fade' }} />
            </Stack.Protected>

            {/* Submitted for review, nothing approved yet: wait for the admin decision. */}
            <Stack.Protected guard={access.awaitingApproval}>
              <Stack.Screen name="pending" options={{ animation: 'fade' }} />
            </Stack.Protected>

            <Stack.Protected guard={access.hasWorkspace}>
              <Stack.Screen name="(app)" options={{ animation: 'fade' }} />
            </Stack.Protected>
          </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
});
