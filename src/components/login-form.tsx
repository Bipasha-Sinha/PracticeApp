import { useRef, useState } from 'react';
import { StyleSheet, Text, View, type TextInputInstance } from 'react-native';

import { Button } from '@/components/button';
import { ErrorMessage } from '@/components/error-message';
import { TextField } from '@/components/text-field';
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

      {formError && <ErrorMessage banner message={formError} />}

      <TextField
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        error={fieldErrors.email}
        keyboardType="email-address"
        label="Email"
        onChangeText={(value) => {
          setEmail(value);
          setFieldErrors((current) => ({ ...current, email: undefined }));
        }}
        onSubmitEditing={() => passwordInput.current?.focus()}
        placeholder="Enter your email"
        returnKeyType="next"
        submitBehavior="submit"
        textContentType="username"
        value={email}
      />

      <TextField
        accessory={
          <Button
            label={passwordVisible ? 'Hide password' : 'Show password'}
            onPress={() => setPasswordVisible((visible) => !visible)}
            variant="link"
          />
        }
        autoCapitalize="none"
        autoComplete="current-password"
        autoCorrect={false}
        error={fieldErrors.password}
        inputRef={passwordInput}
        label="Password"
        onChangeText={(value) => {
          setPassword(value);
          setFieldErrors((current) => ({ ...current, password: undefined }));
        }}
        onSubmitEditing={() => void handleSubmit()}
        placeholder="Enter your password"
        returnKeyType="go"
        secureTextEntry={!passwordVisible}
        textContentType="password"
        value={password}
      />

      <Button
        disabled={submitting}
        label={submitting ? 'Logging in...' : 'Login'}
        onPress={() => void handleSubmit()}
        testID="Login"
      />

      <Text style={styles.note}>Accounts are created by an administrator.</Text>
    </View>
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
  note: { fontSize: 14, textAlign: 'center', color: Brand.muted },
});
