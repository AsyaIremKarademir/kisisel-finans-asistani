import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { useSQLiteContext } from 'expo-sqlite';
import {
  authenticateUser,
  changePassword,
  createUser,
  deleteUser,
  findUserById,
  updateProfile,
} from '../db/userRepository';
import { syncFixedExpenseReminders } from '../services/reminderService';

// "Beni hatırla" seçilirse kullanıcının kimliği cihazın güvenli deposunda
// (iOS Keychain / Android Keystore) tutulur ve uygulama açılınca otomatik giriş yapılır.
const REMEMBERED_USER_KEY = 'remembered_user_id';
const LAST_EMAIL_KEY = 'last_login_email';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const db = useSQLiteContext();
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lastEmail, setLastEmail] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [rememberedId, savedEmail] = await Promise.all([
          SecureStore.getItemAsync(REMEMBERED_USER_KEY),
          SecureStore.getItemAsync(LAST_EMAIL_KEY),
        ]);
        if (savedEmail && !cancelled) setLastEmail(savedEmail);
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

  const persistSession = useCallback(async (loggedInUser, rememberMe) => {
    if (rememberMe) {
      await SecureStore.setItemAsync(REMEMBERED_USER_KEY, String(loggedInUser.id));
      await SecureStore.setItemAsync(LAST_EMAIL_KEY, loggedInUser.email);
      setLastEmail(loggedInUser.email);
    } else {
      await SecureStore.deleteItemAsync(REMEMBERED_USER_KEY);
      await SecureStore.deleteItemAsync(LAST_EMAIL_KEY);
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
      setUser(updated);
      return updated;
    },
    [db, user],
  );

  const updatePassword = useCallback((data) => changePassword(db, user.id, data), [db, user]);

  const removeAccount = useCallback(
    async (password) => {
      await deleteUser(db, user.id, password);
      await syncFixedExpenseReminders(db, null);
      await SecureStore.deleteItemAsync(REMEMBERED_USER_KEY);
      await SecureStore.deleteItemAsync(LAST_EMAIL_KEY);
      setLastEmail('');
      setUser(null);
    },
    [db, user],
  );

  const value = useMemo(
    () => ({
      user,
      isLoading,
      lastEmail,
      login,
      register,
      logout,
      saveProfile,
      updatePassword,
      removeAccount,
    }),
    [user, isLoading, lastEmail, login, register, logout, saveProfile, updatePassword, removeAccount],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth, AuthProvider içinde kullanılmalı.');
  return ctx;
}
