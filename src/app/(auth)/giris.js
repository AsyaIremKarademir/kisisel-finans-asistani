import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import Screen from '../../components/Screen';
import TextField from '../../components/TextField';
import Button from '../../components/Button';
import Checkbox from '../../components/Checkbox';
import AuthHeader from '../../components/AuthHeader';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme } from '../../context/ThemeContext';
import { validateEmail } from '../../utils/validation';
import { spacing } from '../../theme/themes';

export default function LoginScreen() {
  const { login, lastEmail } = useAuth();
  const { colors } = useAppTheme();
  const passwordRef = useRef(null);

  const [email, setEmail] = useState(lastEmail);
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
});
