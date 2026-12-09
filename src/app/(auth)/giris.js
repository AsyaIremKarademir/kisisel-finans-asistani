import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import Screen from '../../components/Screen';
import TextField from '../../components/TextField';
import Button from '../../components/Button';
import Checkbox from '../../components/Checkbox';
import AuthHeader from '../../components/AuthHeader';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme } from '../../context/ThemeContext';
import { useBiometricSupport } from '../../hooks/useBiometricSupport';
import { validateEmail } from '../../utils/validation';
import { spacing } from '../../theme/themes';

export default function LoginScreen() {
  const { login, lastEmail, biometricUser, loginWithBiometric } = useAuth();
  const { colors } = useAppTheme();
  const passwordRef = useRef(null);
  const support = useBiometricSupport();
  const canUseBiometric = Boolean(biometricUser && support?.available);
  const autoPrompted = useRef(false);

  const [email, setEmail] = useState(lastEmail);
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Parmak izi açıksa giriş ekranı açılınca doğrulama penceresini bir kez kendiliğinden göster.
  useEffect(() => {
    if (!canUseBiometric || autoPrompted.current) return;
    autoPrompted.current = true;
    loginWithBiometric().catch((e) => setFormError(e.message));
  }, [canUseBiometric, loginWithBiometric]);

  async function handleBiometricLogin() {
    setFormError('');
    try {
      await loginWithBiometric();
    } catch (e) {
      setFormError(e.message);
    }
  }

  async function handleLogin() {
    const nextErrors = {
      email: validateEmail(email),
      password: password ? null : 'Şifre gerekli.',
    };
    setErrors(nextErrors);
    setFormError('');
    if (nextErrors.email || nextErrors.password) return;

    setSubmitting(true);
    try {
      await login({ email, password, rememberMe });
      // Başarılı girişte yönlendirmeyi kök düzendeki koruma (Stack.Protected) yapar.
    } catch (e) {
      setFormError(e.message);
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <AuthHeader title="Tekrar hoş geldin" subtitle="Bütçeni yönetmek için giriş yap" />

      <TextField
        label="E-posta"
        icon="mail-outline"
        placeholder="ornek@mail.com"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <TextField
        ref={passwordRef}
        label="Şifre"
        icon="lock-closed-outline"
        placeholder="••••••"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        secure
        autoCapitalize="none"
        autoComplete="current-password"
        returnKeyType="done"
        onSubmitEditing={handleLogin}
      />

      <View style={styles.rememberRow}>
        <Checkbox checked={rememberMe} onChange={setRememberMe} label="Beni hatırla" />
      </View>

      {formError ? (
        <Text style={[styles.formError, { color: colors.danger }]}>{formError}</Text>
      ) : null}

      <Button title="Giriş Yap" onPress={handleLogin} loading={submitting} />

      {canUseBiometric ? (
        <Pressable
          onPress={handleBiometricLogin}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.bioButton,
            { borderColor: colors.border, backgroundColor: colors.surface, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Ionicons name={support.icon} size={26} color={colors.primary} />
          <View style={styles.bioText}>
            <Text style={[styles.bioTitle, { color: colors.text }]}>{`${support.label} ile giriş yap`}</Text>
            <Text style={{ color: colors.textMuted }} numberOfLines={1}>
              {biometricUser.email}
            </Text>
          </View>
        </Pressable>
      ) : null}

      <View style={styles.footer}>
        <Text style={{ color: colors.textMuted }}>Hesabın yok mu? </Text>
        <Link href="/kayit" replace>
          <Text style={[styles.link, { color: colors.primary }]}>Kayıt ol</Text>
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  rememberRow: { marginBottom: spacing.lg },
  formError: { textAlign: 'center', marginBottom: spacing.md, fontWeight: '600' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.lg },
  link: { fontWeight: '700' },
  bioButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1.5,
    borderRadius: 14,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  bioText: { flex: 1 },
  bioTitle: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
});
