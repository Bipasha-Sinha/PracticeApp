import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputInstance,
  type TextStyle,
} from 'react-native';

import { Brand, Spacing } from '@/constants/theme';

type LoginFormProps = {
  /** Rejects with an Error whose message is shown above the form. */
  onSubmit: (email: string, password: string) => Promise<void>;
};

type FieldErrors = { email?: string; password?: string };

export function LoginForm({ onSubmit }: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inFlight = useRef(false);
  const passwordInput = useRef<TextInputInstance>(null);

  async function handleSubmit() {
    // The ref blocks a second tap that lands before the disabled state renders.
    if (inFlight.current) return;

    setFormError(null);
    const errors = validate(email, password);
    setFieldErrors(errors);
    if (errors.email || errors.password) return;

    inFlight.current = true;
    setSubmitting(true);
    try {
      await onSubmit(email, password);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Login failed');
    }
    inFlight.current = false;
    setSubmitting(false);
  }

  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>
        Login
      </Text>

      {formError && <ErrorMessage message={formError} style={styles.formError} />}

      <View style={styles.field}>
        <Text style={styles.label}>Email</Text>
        <TextInput
          accessibilityLabel="Email"
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          keyboardType="email-address"
          onChangeText={(value) => {
            setEmail(value);
            setFieldErrors((current) => ({ ...current, email: undefined }));
          }}
          onSubmitEditing={() => passwordInput.current?.focus()}
          placeholder="Enter your email"
          placeholderTextColor={Brand.placeholder}
          returnKeyType="next"
          style={[styles.inputBox, styles.input]}
          submitBehavior="submit"
          textContentType="username"
          value={email}
        />
        {fieldErrors.email && <ErrorMessage message={fieldErrors.email} />}
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Password</Text>
        <View style={[styles.inputBox, styles.passwordRow]}>
          <TextInput
            ref={passwordInput}
            accessibilityLabel="Password"
            autoCapitalize="none"
            autoComplete="current-password"
            autoCorrect={false}
            onChangeText={(value) => {
              setPassword(value);
              setFieldErrors((current) => ({ ...current, password: undefined }));
            }}
            onSubmitEditing={() => void handleSubmit()}
            placeholder="Enter your password"
            placeholderTextColor={Brand.placeholder}
            returnKeyType="go"
            secureTextEntry={!passwordVisible}
            style={[styles.input, styles.passwordInput]}
            textContentType="password"
            value={password}
          />
          <Pressable
            accessibilityLabel={passwordVisible ? 'Hide password' : 'Show password'}
            accessibilityRole="button"
            onPress={() => setPasswordVisible((visible) => !visible)}
            style={styles.toggle}>
            <Text style={styles.toggleText}>{passwordVisible ? 'Hide' : 'Show'}</Text>
          </Pressable>
        </View>
        {fieldErrors.password && <ErrorMessage message={fieldErrors.password} />}
      </View>

      <Pressable
        accessibilityRole="button"
        disabled={submitting}
        onPress={() => void handleSubmit()}
        style={({ pressed }) => [styles.button, (pressed || submitting) && styles.buttonDimmed]}>
        <Text style={styles.buttonText}>{submitting ? 'Logging in...' : 'Login'}</Text>
      </Pressable>

      <Text style={styles.note}>Accounts are created by an administrator.</Text>
    </View>
  );
}

function ErrorMessage({ message, style }: { message: string; style?: StyleProp<TextStyle> }) {
  useEffect(() => {
    // Android announces live regions by itself; iOS has no equivalent.
    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(message);
    }
  }, [message]);

  return (
    <Text accessibilityLiveRegion="assertive" accessibilityRole="alert" style={[styles.error, style]}>
      {message}
    </Text>
  );
}

function validate(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {};
  const trimmedEmail = email.trim();
  if (!trimmedEmail) {
    errors.email = 'Enter your email address.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address.';
  }
  if (!password) {
    errors.password = 'Enter your password.';
  }
  return errors;
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 448,
    padding: Spacing.five,
    gap: Spacing.four,
    borderRadius: Spacing.two,
    backgroundColor: Brand.card,
    boxShadow: '0 20px 25px rgba(0, 0, 0, 0.15)',
  },
  title: { fontSize: 30, fontWeight: 700, textAlign: 'center', color: Brand.heading },
  field: { gap: Spacing.two },
  label: { fontSize: 14, fontWeight: 500, color: Brand.label },
  inputBox: { minHeight: 48, borderWidth: 1, borderColor: Brand.border, borderRadius: Spacing.two },
  input: { paddingHorizontal: Spacing.three, fontSize: 16, color: Brand.heading },
  passwordRow: { flexDirection: 'row' },
  passwordInput: { flex: 1 },
  toggle: { minWidth: 64, minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  toggleText: { fontSize: 14, fontWeight: 600, color: Brand.button },
  button: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Spacing.two,
    backgroundColor: Brand.button,
  },
  buttonDimmed: { opacity: 0.6 },
  buttonText: { fontSize: 16, fontWeight: 500, color: '#ffffff' },
  error: { fontSize: 14, color: Brand.error },
  formError: {
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: Brand.errorBorder,
    borderRadius: Spacing.one,
    backgroundColor: Brand.errorBackground,
  },
  note: { fontSize: 14, textAlign: 'center', color: Brand.muted },
});
