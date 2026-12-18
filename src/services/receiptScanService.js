import { Alert, Linking } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

// Fiş / fatura fotoğrafı alma. Sonraki adımlarda bu fotoğraftaki yazı okunup
// harcama formu otomatik doldurulacak.

const PICKER_OPTIONS = {
  mediaTypes: ['images'],
  // Kırpma, fişin sadece ilgili kısmını bırakmayı sağlar; yazı okuma da daha isabetli olur.
  allowsEditing: true,
  quality: 0.8,
};

function showPermissionAlert() {
  Alert.alert(
    'Kamera izni gerekli',
    'Fiş veya fatura çekebilmek için ayarlardan kamera iznini açman gerekiyor.',
    [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Ayarları aç', onPress: () => Linking.openSettings() },
    ]
  );
}

function firstImageUri(result) {
  if (!result || result.canceled || !result.assets?.length) return null;
  return result.assets[0].uri;
}

// source: 'camera' | 'library'. Seçilen fotoğrafın uri'sini, vazgeçilirse null döner.
export async function pickReceiptImage(source) {
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      showPermissionAlert();
      return null;
    }
    return firstImageUri(await ImagePicker.launchCameraAsync(PICKER_OPTIONS));
  }
  // Galeriden seçmek için ayrıca izin istemek gerekmez.
  return firstImageUri(await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS));
}

// Android, kamera açıkken bellek için uygulamayı kapatabilir; uygulama yeniden
// açıldığında yarım kalan seçimi bununla geri alırız.
export async function getPendingReceiptImage() {
  const result = await ImagePicker.getPendingResultAsync();
  if (!result || 'code' in result) return null;
  return firstImageUri(result);
}

// Kamera mı galeri mi sorusunu sorar; seçilen fotoğrafın uri'sini döner.
export function askReceiptSource() {
  return new Promise((resolve) => {
    Alert.alert(
      'Fiş veya fatura tara',
      'Fotoğrafı nereden eklemek istersin?',
      [
        { text: 'Vazgeç', style: 'cancel', onPress: () => resolve(null) },
        { text: 'Galeri', onPress: () => resolve('library') },
        { text: 'Kamera', onPress: () => resolve('camera') },
      ],
      { cancelable: true, onDismiss: () => resolve(null) }
    );
  });
}
