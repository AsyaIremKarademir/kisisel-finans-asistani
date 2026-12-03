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
import { validateEmail, validateFullName, validatePassword } from '../../utils/validation';
import { spacing } from '../../theme/themes';

export default function RegisterScreen() {
  const { register } = useAuth();
  const { colors } = useAppTheme();
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmRef = useRef(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleRegister() {
    const nextErrors = {
      fullName: validateFullName(fullName),
      email: validateEmail(email),
      password: validatePassword(password),
      confirm: confirm === password ? null : 'Şifreler eşleşmiyor.',
    };
    setErrors(nextErrors);
    setFormError('');
    if (Object.values(nextErrors).some(Boolean)) return;

    setSubmitting(true);
    try {
      await register({ fullName, email, password, rememberMe });
    } catch (e) {
      setFormError(e.message);
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <AuthHeader title="Hesap oluştur" subtitle="Kişisel finans asistanına hoş geldin" />

      <TextField
        label="Ad Soyad"
        icon="person-outline"
        placeholder="Adın ve soyadın"
        value={fullName}
        onChangeText={setFullName}
        error={errors.fullName}
        autoComplete="name"
        returnKeyType="next"
        onSubmitEditing={() => emailRef.current?.focus()}
      />
      <TextField
        ref={emailRef}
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
        placeholder="En az 6 karakter, harf ve rakam"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        secure
        autoCapitalize="none"
        autoComplete="new-password"
        returnKeyType="next"
        onSubmitEditing={() => confirmRef.current?.focus()}
      />
      <TextField
        ref={confirmRef}
        label="Şifre (tekrar)"
        icon="lock-closed-outline"
        placeholder="Şifreni tekrar gir"
        value={confirm}
        onChangeText={setConfirm}
        error={errors.confirm}
        secure
        autoCapitalize="none"
        returnKeyType="done"
        onSubmitEditing={handleRegister}
      />

      <View style={styles.rememberRow}>
        <Checkbox checked={rememberMe} onChange={setRememberMe} label="Beni hatırla" />
      </View>

      {formError ? (
        <Text style={[styles.formError, { color: colors.danger }]}>{formError}</Text>
      ) : null}

      <Button title="Kayıt Ol" onPress={handleRegister} loading={submitting} />

      <View style={styles.footer}>
        <Text style={{ color: colors.textMuted }}>Zaten hesabın var mı? </Text>
        <Link href="/giris" replace>
          <Text style={[styles.link, { color: colors.primary }]}>Giriş yap</Text>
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
