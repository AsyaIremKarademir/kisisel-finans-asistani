import { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import BottomSheet from './BottomSheet';
import TextField from './TextField';
import Button from './Button';
import { useAuth } from '../context/AuthContext';
import { useAppTheme } from '../context/ThemeContext';
import { validateEmail, validateFullName, validatePassword } from '../utils/validation';
import { spacing } from '../theme/themes';

export function ProfileSheet({ visible, onClose }) {
  const { user, saveProfile } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [wasVisible, setWasVisible] = useState(false);

  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible && user) {
      setFullName(user.fullName);
      setEmail(user.email);
      setErrors({});
      setSaving(false);
    }
  }

  async function handleSave() {
    const next = { fullName: validateFullName(fullName), email: validateEmail(email) };
    setErrors(next);
    if (next.fullName || next.email) return;
    setSaving(true);
    try {
      await saveProfile({ fullName, email });
      onClose();
    } catch (e) {
      setErrors({ email: e.message });
      setSaving(false);
    }
  }

  return (
    <BottomSheet visible={visible} title="Profili düzenle" onClose={onClose}>
      <TextField
        label="Ad Soyad"
        icon="person-outline"
        value={fullName}
        onChangeText={setFullName}
        error={errors.fullName}
      />
      <TextField
        label="E-posta"
        icon="mail-outline"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <Button title="Kaydet" onPress={handleSave} loading={saving} style={styles.button} />
    </BottomSheet>
  );
}

export function PasswordSheet({ visible, onClose }) {
  const { updatePassword } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [wasVisible, setWasVisible] = useState(false);

  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setCurrent('');
      setNext('');
      setConfirm('');
      setErrors({});
      setSaving(false);
    }
  }

  async function handleSave() {
    const nextErrors = {
      current: current ? null : 'Mevcut şifreni gir.',
      next: validatePassword(next),
      confirm: confirm === next ? null : 'Şifreler eşleşmiyor.',
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;
    setSaving(true);
    try {
      await updatePassword({ currentPassword: current, newPassword: next });
      onClose();
      Alert.alert('Şifre değiştirildi', 'Yeni şifren kaydedildi.');
    } catch (e) {
      setErrors({ current: e.message });
      setSaving(false);
    }
  }

  return (
    <BottomSheet visible={visible} title="Şifre değiştir" onClose={onClose}>
      <TextField
        label="Mevcut şifre"
        icon="lock-closed-outline"
        value={current}
        onChangeText={setCurrent}
        error={errors.current}
        secure
        autoCapitalize="none"
      />
      <TextField
        label="Yeni şifre"
        icon="key-outline"
        value={next}
        onChangeText={setNext}
        error={errors.next}
        secure
        autoCapitalize="none"
      />
      <TextField
        label="Yeni şifre (tekrar)"
        icon="key-outline"
        value={confirm}
        onChangeText={setConfirm}
        error={errors.confirm}
        secure
        autoCapitalize="none"
      />
      <Button title="Şifreyi güncelle" onPress={handleSave} loading={saving} style={styles.button} />
    </BottomSheet>
  );
}

export function DeleteAccountSheet({ visible, onClose }) {
  const { removeAccount } = useAuth();
  const { colors } = useAppTheme();
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [wasVisible, setWasVisible] = useState(false);

  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setPassword('');
      setError(null);
      setDeleting(false);
    }
  }

  function handleDelete() {
    if (!password) {
      setError('Onay için şifreni gir.');
      return;
    }
    Alert.alert(
      'Hesap silinsin mi?',
      'Hesabın, bütçen, giderlerin ve ayarların kalıcı olarak silinecek. Bu işlem geri alınamaz.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Kalıcı olarak sil',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await removeAccount(password);
            } catch (e) {
              setError(e.message);
              setDeleting(false);
            }
          },
        },
      ],
    );
  }

  return (
    <BottomSheet visible={visible} title="Hesabı sil" onClose={onClose}>
      <Text style={[styles.warning, { color: colors.textMuted }]}>
        Bu cihazdaki hesabın ve ona ait tüm finans verilerin silinir. Devam etmek için şifreni gir.
      </Text>
      <TextField
        label="Şifre"
        icon="lock-closed-outline"
        value={password}
        onChangeText={setPassword}
        error={error}
        secure
        autoCapitalize="none"
      />
      <Button
        title="Hesabımı sil"
        variant="danger"
        onPress={handleDelete}
        loading={deleting}
        style={styles.button}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  button: { marginTop: spacing.sm },
  warning: { lineHeight: 20, marginBottom: spacing.md },
});
