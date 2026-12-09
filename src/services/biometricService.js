// Parmak izi / Face ID doğrulaması (expo-local-authentication).
// Doğrulamayı telefonun kendisi yapar; parmak izi ya da yüz verisi uygulamaya
// hiç gelmez, uygulama yalnızca başarılı/başarısız sonucunu alır.

import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';

const NOT_SUPPORTED = { available: false, label: 'Parmak izi', icon: 'finger-print' };

// Cihazda biyometrik donanım var mı ve kullanıcı en az bir parmak izi/yüz tanımlamış mı?
export async function getBiometricSupport() {
  if (Platform.OS === 'web') return NOT_SUPPORTED;
  try {
    const [hasHardware, isEnrolled, types] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
      LocalAuthentication.supportedAuthenticationTypesAsync(),
    ]);
    const faceOnly =
      types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION) &&
      !types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT);
    return {
      available: hasHardware && isEnrolled,
      hasHardware,
      label: faceOnly ? (Platform.OS === 'ios' ? 'Face ID' : 'Yüz tanıma') : 'Parmak izi',
      icon: faceOnly ? 'scan-outline' : 'finger-print',
    };
  } catch {
    return NOT_SUPPORTED;
  }
}

// Doğrulama penceresini açar; başarılıysa true döner.
export async function authenticateBiometric(promptMessage) {
  if (Platform.OS === 'web') return false;
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: 'Vazgeç',
      fallbackLabel: 'Cihaz şifresini kullan',
    });
    return result.success;
  } catch {
    return false;
  }
}
