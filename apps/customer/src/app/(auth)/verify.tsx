import {
  Badge,
  Button,
  OtpInput,
  Screen,
  ScreenHeader,
  screenGutter,
  spacing,
  Text,
} from '@hungerly/ui';
import { formatE164India } from '@hungerly/utils';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type TextInputInstance,
} from 'react-native';

import { needsProfileSetup, useSessionStore } from '@/features/auth/session';
import { IS_MOCK_MODE } from '@/lib/api';
import { PROTOTYPE_OTP, useServices, userMessage } from '@/services';

const CODE_LENGTH = 6;

export default function VerifyScreen() {
  const params = useLocalSearchParams<{ phone: string; requestId: string; resendAfter?: string }>();
  const { auth } = useServices();
  const signIn = useSessionStore((s) => s.signIn);
  const beginProfileSetup = useSessionStore((s) => s.beginProfileSetup);
  const inputRef = useRef<TextInputInstance>(null);

  const [requestId, setRequestId] = useState(params.requestId);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(Number(params.resendAfter ?? 30));

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const verify = async (value = code) => {
    if (value.length !== CODE_LENGTH || verifying) return;
    setVerifying(true);
    setError(null);
    try {
      const session = await auth.verifyOtp(requestId, value);
      if (needsProfileSetup(session)) {
        beginProfileSetup(session);
        router.replace('/profile-setup');
      } else {
        // Flips the auth guard: the auth screens leave the stack and the customer is back
        // on the screen they came from (e.g. the cart), with their cart untouched.
        signIn(session);
      }
    } catch (e) {
      setError(userMessage(e));
      setCode('');
      inputRef.current?.focus();
    } finally {
      setVerifying(false);
    }
  };

  const resend = async () => {
    setError(null);
    setCode('');
    try {
      const challenge = await auth.requestOtp(params.phone);
      setRequestId(challenge.requestId);
      setSecondsLeft(challenge.resendAfterSeconds);
    } catch (e) {
      setError(userMessage(e));
    }
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader onBack={() => router.back()} backLabel="Change mobile number" />
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text variant="h1" accessibilityRole="header">
              Enter the code
            </Text>
            <Text variant="body" color="textSecondary">
              Sent by SMS to {params.phone ? formatE164India(params.phone) : 'your number'}.
            </Text>
          </View>

          {/* Only the mock signs in with a fixed code; the API sends a real SMS. */}
          {IS_MOCK_MODE && (
            <Badge
              tone="warning"
              icon="flask-outline"
              label={`Prototype: no SMS is sent. Use ${PROTOTYPE_OTP}`}
            />
          )}

          <OtpInput
            ref={inputRef}
            value={code}
            onChange={(value) => {
              setCode(value);
              setError(null);
            }}
            onComplete={verify}
            length={CODE_LENGTH}
            hasError={Boolean(error)}
          />
          {error && (
            <Text variant="bodySmall" color="error" accessibilityLiveRegion="assertive">
              {error}
            </Text>
          )}

          <View style={styles.resendRow}>
            {secondsLeft > 0 ? (
              <Text variant="bodySmall" color="textTertiary">
                Resend code in 0:{String(secondsLeft).padStart(2, '0')}
              </Text>
            ) : (
              <Pressable onPress={resend} hitSlop={12} accessibilityRole="button">
                <Text variant="label" color="textLink">
                  Resend code
                </Text>
              </Pressable>
            )}
          </View>

          <View style={styles.spacer} />
          <Button
            label="Verify and continue"
            onPress={() => verify()}
            loading={verifying}
            disabled={code.length !== CODE_LENGTH}
            fullWidth
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    gap: spacing.lg,
    paddingHorizontal: screenGutter,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  header: { gap: spacing.sm },
  resendRow: { minHeight: 24, justifyContent: 'center' },
  spacer: { flex: 1, minHeight: spacing['2xl'] },
});
