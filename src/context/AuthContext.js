import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { useSQLiteContext } from 'expo-sqlite';
import {
  authenticateUser,
  changePassword,
  createUser,
  deleteUser,
  findUserById,
  getBiometricEnabled,
  setBiometricEnabled,
  updateProfile,
} from '../db/userRepository';
import { syncFixedExpenseReminders } from '../services/reminderService';
import { deleteReceiptImage } from '../services/receiptStorage';
import { listReceiptFiles } from '../db/budgetRepository';
import { authenticateBiometric } from '../services/biometricService';

// "Beni hatırla" seçilirse kullanıcının kimliği cihazın güvenli deposunda
// (iOS Keychain / Android Keystore) tutulur ve uygulama açılınca otomatik giriş yapılır.
const REMEMBERED_USER_KEY = 'remembered_user_id';
const LAST_EMAIL_KEY = 'last_login_email';
// Parmak izi açık olan hesabın kimliği: giriş ekranı henüz kimin giriş yapacağını
// bilmediği için cihazda tutulur. Asıl ayar veritabanında (user_settings) durur.
const BIOMETRIC_USER_KEY = 'biometric_user_id';

const AuthContext = createContext(null);

// "Beni hatırla" kayıtlarını (otomatik giriş ve son e-posta) cihazdan siler.
async function forgetRememberedLogin() {
  await SecureStore.deleteItemAsync(REMEMBERED_USER_KEY);
  await SecureStore.deleteItemAsync(LAST_EMAIL_KEY);
}

export function AuthProvider({ children }) {
  const db = useSQLiteContext();
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lastEmail, setLastEmail] = useState('');
  // Giriş ekranında parmak iziyle girebilecek hesap (yoksa null)
  const [biometricUser, setBiometricUser] = useState(null);
  // Giriş yapmış kullanıcının ayarı; hangi kullanıcıya ait olduğu da tutulur
  const [biometricSetting, setBiometricSetting] = useState({ userId: null, enabled: false });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [rememberedId, savedEmail, biometricId] = await Promise.all([
          SecureStore.getItemAsync(REMEMBERED_USER_KEY),
          SecureStore.getItemAsync(LAST_EMAIL_KEY),
          SecureStore.getItemAsync(BIOMETRIC_USER_KEY),
        ]);
        if (savedEmail && !cancelled) setLastEmail(savedEmail);
        if (biometricId) {
          const bioUser = await findUserById(db, Number(biometricId));
          const enabled = bioUser ? await getBiometricEnabled(db, bioUser.id) : false;
          if (enabled && !cancelled) setBiometricUser(bioUser);
          if (!enabled) await SecureStore.deleteItemAsync(BIOMETRIC_USER_KEY);
        }
        if (rememberedId) {
          const found = await findUserById(db, Number(rememberedId));
          if (found && !cancelled) setUser(found);
          if (!found) await SecureStore.deleteItemAsync(REMEMBERED_USER_KEY);
        }
      } catch (e) {
        console.warn('Oturum geri yüklenemedi:', e);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [db]);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) return undefined;
    let cancelled = false;
    getBiometricEnabled(db, userId)
      .then((enabled) => {
        if (!cancelled) setBiometricSetting({ userId, enabled });
      })
      .catch((e) => console.warn('Parmak izi ayarı okunamadı:', e));
    return () => {
      cancelled = true;
    };
  }, [db, userId]);

  const biometricEnabled = biometricSetting.userId === userId && biometricSetting.enabled;

  const persistSession = useCallback(async (loggedInUser, rememberMe) => {
    if (rememberMe) {
      await SecureStore.setItemAsync(REMEMBERED_USER_KEY, String(loggedInUser.id));
      await SecureStore.setItemAsync(LAST_EMAIL_KEY, loggedInUser.email);
      setLastEmail(loggedInUser.email);
    } else {
      await forgetRememberedLogin();
      setLastEmail('');
    }
  }, []);

  const login = useCallback(
    async ({ email, password, rememberMe }) => {
      const loggedInUser = await authenticateUser(db, { email, password });
      await persistSession(loggedInUser, rememberMe);
      setUser(loggedInUser);
      return loggedInUser;
    },
    [db, persistSession],
  );

  const register = useCallback(
    async ({ fullName, email, password, rememberMe }) => {
      const newUser = await createUser(db, { fullName, email, password });
      await persistSession(newUser, rememberMe);
      setUser(newUser);
      return newUser;
    },
    [db, persistSession],
  );

  // Parmak izi / Face ID ile giriş. Doğrulama iptal edilir ya da başarısız olursa false döner.
  const loginWithBiometric = useCallback(async () => {
    if (!biometricUser) return false;
    const ok = await authenticateBiometric(`${biometricUser.fullName} olarak giriş yap`);
    if (!ok) return false;
    const found = await findUserById(db, biometricUser.id);
    if (!found || !(await getBiometricEnabled(db, found.id))) {
      await SecureStore.deleteItemAsync(BIOMETRIC_USER_KEY);
      setBiometricUser(null);
      throw new Error('Parmak iziyle giriş artık bu hesapta açık değil. Şifrenle giriş yap.');
    }
    setUser(found);
    return true;
  }, [db, biometricUser]);

  const updateBiometric = useCallback(
    async (enabled) => {
      await setBiometricEnabled(db, user.id, enabled);
      if (enabled) {
        await SecureStore.setItemAsync(BIOMETRIC_USER_KEY, String(user.id));
        setBiometricUser(user);
      } else {
        await SecureStore.deleteItemAsync(BIOMETRIC_USER_KEY);
        setBiometricUser(null);
      }
      setBiometricSetting({ userId: user.id, enabled });
    },
    [db, user],
  );

  const logout = useCallback(async () => {
    await SecureStore.deleteItemAsync(REMEMBERED_USER_KEY);
    // Çıkış yapan kullanıcının hatırlatmaları cihazda kalmasın
    await syncFixedExpenseReminders(db, null);
    setUser(null);
  }, [db]);

  const saveProfile = useCallback(
    async ({ fullName, email }) => {
      const updated = await updateProfile(db, user.id, { fullName, email });
      // "Beni hatırla" açıksa kayıtlı e-postayı da güncelle
      if (await SecureStore.getItemAsync(REMEMBERED_USER_KEY)) {
        await SecureStore.setItemAsync(LAST_EMAIL_KEY, updated.email);
        setLastEmail(updated.email);
      }
      setBiometricUser((current) => (current?.id === updated.id ? updated : current));
      setUser(updated);
      return updated;
    },
    [db, user],
  );

  const updatePassword = useCallback((data) => changePassword(db, user.id, data), [db, user]);

  const removeAccount = useCallback(
    async (password) => {
      // Kayıtlar silinmeden önce fiş fotoğraflarının adları alınır, sonra dosyalar da silinir.
      const receiptFiles = await listReceiptFiles(db, user.id);
      await deleteUser(db, user.id, password);
      receiptFiles.forEach(deleteReceiptImage);
      await syncFixedExpenseReminders(db, null);
      await forgetRememberedLogin();
      if (biometricUser?.id === user.id) {
        await SecureStore.deleteItemAsync(BIOMETRIC_USER_KEY);
        setBiometricUser(null);
      }
      setLastEmail('');
      setUser(null);
    },
    [db, user, biometricUser],
  );

  const value = useMemo(
    () => ({
      user,
      isLoading,
      lastEmail,
      biometricUser,
      biometricEnabled,
      login,
      loginWithBiometric,
      updateBiometric,
      register,
      logout,
      saveProfile,
      updatePassword,
      removeAccount,
    }),
    [
      user,
      isLoading,
      lastEmail,
      biometricUser,
      biometricEnabled,
      login,
      loginWithBiometric,
      updateBiometric,
      register,
      logout,
      saveProfile,
      updatePassword,
      removeAccount,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth, AuthProvider içinde kullanılmalı.');
  return ctx;
}
