import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

// Fiş / fatura fotoğrafındaki yazıyı OCR.space servisiyle okur.
// Anahtar .env.local dosyasındaki EXPO_PUBLIC_OCR_SPACE_API_KEY değişkeninden gelir.

const OCR_URL = 'https://api.ocr.space/parse/image';
const API_KEY = process.env.EXPO_PUBLIC_OCR_SPACE_API_KEY;

// Ücretsiz planda dosya sınırı 1 MB; base64 metni ~%33 büyüttüğü için biraz pay bırakıyoruz.
const MAX_BYTES = 950 * 1024;
const MAX_WIDTH = 1600;
const QUALITY_STEPS = [0.7, 0.5, 0.35];
const TIMEOUT_MS = 30000;

export class OcrError extends Error {}

export function isOcrConfigured() {
  return !!API_KEY;
}

function base64Bytes(base64) {
  return Math.floor((base64.length * 3) / 4);
}

// Fotoğrafı küçültüp sıkıştırır; 1 MB sınırına sığana kadar kaliteyi düşürür.
async function prepareImage(uri) {
  const context = ImageManipulator.manipulate(uri, { maxWidth: MAX_WIDTH * 2 });
  const image = await context.resize({ width: MAX_WIDTH, height: null }).renderAsync();
  try {
    for (const compress of QUALITY_STEPS) {
      const result = await image.saveAsync({ compress, format: SaveFormat.JPEG, base64: true });
      if (base64Bytes(result.base64) <= MAX_BYTES) return result.base64;
    }
  } finally {
    image.release?.();
    context.release?.();
  }
  throw new OcrError('Fotoğraf çok büyük. Fişi biraz daha yakından ya da kırparak tekrar dene.');
}

function errorText(value) {
  if (Array.isArray(value)) return value.filter(Boolean).join(' ');
  return value || '';
}

// Fotoğraftaki yazıyı düz metin olarak döner.
export async function readReceiptText(uri) {
  if (!API_KEY) {
    throw new OcrError('OCR anahtarı ayarlanmamış. .env.local dosyasına EXPO_PUBLIC_OCR_SPACE_API_KEY ekle.');
  }

  const base64 = await prepareImage(uri);

  const body = new FormData();
  body.append('base64Image', `data:image/jpeg;base64,${base64}`);
  body.append('language', 'auto');
  body.append('OCREngine', '2');
  // Fiş ve faturalarda satır satır sonuç almak için önerilen ayar.
  body.append('isTable', 'true');
  body.append('detectOrientation', 'true');
  body.append('scale', 'true');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let data;
  try {
    const response = await fetch(OCR_URL, {
      method: 'POST',
      headers: { apikey: API_KEY },
      body,
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new OcrError(
        response.status === 403
          ? 'OCR anahtarı geçersiz ya da günlük sınır doldu.'
          : `OCR servisi yanıt vermedi (${response.status}).`
      );
    }
    data = await response.json();
  } catch (e) {
    if (e instanceof OcrError) throw e;
    throw new OcrError(
      e.name === 'AbortError'
        ? 'OCR servisi çok geç yanıt verdi. İnternet bağlantını kontrol edip tekrar dene.'
        : 'OCR servisine bağlanılamadı. İnternet bağlantını kontrol et.'
    );
  } finally {
    clearTimeout(timer);
  }

  if (data.IsErroredOnProcessing) {
    throw new OcrError(errorText(data.ErrorMessage) || 'Fotoğraftaki yazı okunamadı.');
  }

  const text = (data.ParsedResults ?? [])
    .map((r) => r.ParsedText ?? '')
    .join('\n')
    .trim();
  if (!text) throw new OcrError('Fotoğrafta yazı bulunamadı. Daha net ve aydınlık bir fotoğraf dene.');
  return text;
}
