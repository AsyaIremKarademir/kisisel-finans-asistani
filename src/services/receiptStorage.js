import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { randomUUID } from 'expo-crypto';

// Fiş fotoğraflarını uygulamanın kalıcı klasöründe (documents/receipts) saklar.
// Veritabanında tam yol değil sadece dosya adı tutulur: uygulama güncellenince
// klasörün tam yolu değişebilir, dosya adı değişmez.

const RECEIPT_WIDTH = 1200;
const RECEIPT_QUALITY = 0.6;

function receiptsDir() {
  return new Directory(Paths.document, 'receipts');
}

// Geçici fotoğrafı küçültüp kalıcı klasöre kaydeder; veritabanına yazılacak dosya adını döner.
export async function saveReceiptImage(tempUri) {
  const dir = receiptsDir();
  dir.create({ idempotent: true, intermediates: true });

  const context = ImageManipulator.manipulate(tempUri);
  const image = await context.resize({ width: RECEIPT_WIDTH, height: null }).renderAsync();
  try {
    const result = await image.saveAsync({ compress: RECEIPT_QUALITY, format: SaveFormat.JPEG });
    const fileName = `${randomUUID()}.jpg`;
    await new File(result.uri).move(new File(dir, fileName));
    return fileName;
  } finally {
    image.release?.();
    context.release?.();
  }
}

export function getReceiptUri(fileName) {
  if (!fileName) return null;
  const file = new File(receiptsDir(), fileName);
  return file.exists ? file.uri : null;
}

export function deleteReceiptImage(fileName) {
  if (!fileName) return;
  try {
    const file = new File(receiptsDir(), fileName);
    if (file.exists) file.delete();
  } catch (e) {
    // Fotoğraf silinemese bile harcama silinmiş olur; sadece kayıt düşülür.
    console.warn('Fiş fotoğrafı silinemedi:', e);
  }
}
