import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { getBiometricSupport } from '../services/biometricService';

// Cihazın parmak izi / Face ID desteğini okur. Kullanıcı telefon ayarlarından
// parmak izi ekleyip geri dönebileceği için uygulama öne gelince yeniden kontrol eder.
export function useBiometricSupport() {
  const [support, setSupport] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const check = () =>
      getBiometricSupport().then((s) => {
        if (!cancelled) setSupport(s);
      });
    check();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, []);

  return support;
}
