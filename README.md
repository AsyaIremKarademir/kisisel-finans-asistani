<div align="center">

<img src="assets/icon.png" width="96" alt="Finans Asistanı simgesi" />

# Finans Asistanı

**Bütçeni takip et, fişini tara, almadan önce bir kez daha düşün.**

React Native ve Expo ile geliştirilmiş kişisel finans uygulaması.

![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)
![React Native 0.88](https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)

</div>

## Ekran görüntüleri

| Özet | Bütçe | Taksitler | Aylık ekstre |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/ozet.png" width="200" alt="Kalan para ve yaklaşan ödemeler" /> | <img src="docs/screenshots/butce.png" width="200" alt="Aylık bütçe, sabit giderler ve taksitler" /> | <img src="docs/screenshots/taksitler.png" width="200" alt="Giderler çıkınca kalan para ve taksit listesi" /> | <img src="docs/screenshots/ekstre.png" width="200" alt="Aylık ekstre ve gelecek taksitler" /> |

| Beklet | Birikim | Kurlar | Grafikler |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/beklet.png" width="200" alt="Bekletilen istekler ve kurtarılan para" /> | <img src="docs/screenshots/birikim.png" width="200" alt="Toplam birikim ve aylık grafik" /> | <img src="docs/screenshots/kurlar.png" width="200" alt="Döviz ve altın kurları, çevirici" /> | <img src="docs/screenshots/grafikler.png" width="200" alt="Kategorilere göre harcama grafiği" /> |

| Kişiselleştirme | Okyanus teması |
| :---: | :---: |
| <img src="docs/screenshots/ayarlar.png" width="200" alt="Vurgu rengi ve arka plan motifi seçimi" /> | <img src="docs/screenshots/tema.png" width="200" alt="Okyanus teması ve hareketli kar motifi" /> |

<sub>Görüntülerdeki kişi ve tutarlar örnektir.</sub>

## Özellikler

- **Bütçe takibi:** Aylık gelir, sabit giderler ve günlük harcamalar. Kalan parayı ve günde ne kadar harcayabileceğini gösterir.
- **Taksitler ve aylık ekstre:** Peşinatlı ya da peşinatsız taksitleri aylara böler ve bütçeden düşer. Ayın gelir ve giderlerini, gelecek taksitlerin toplamını ve önümüzdeki aylarda tahmini kalan parayı gösterir.
- **Fiş tarama:** Fiş veya faturanın fotoğrafından tutarı, tarihi ve kategoriyi okuyup harcama formunu doldurur.
- **Almadan önce beklet:** Bir isteği 3 gün bekletir, fiyatının kaç saatlik çalışmaya denk geldiğini gösterir. Vazgeçersen parası birikime geçer.
- **Kilitli birikim:** Birikim ekranı şifre, parmak izi veya yüz tanıma ile açılır.
- **Güncel kurlar:** Döviz ve altın fiyatları, çevirici ve internet yokken son kaydedilen kurlar.
- **Grafikler ve PDF rapor:** Kategori dağılımı, son 6 ayın karşılaştırması ve paylaşılabilir aylık rapor.
- **Hatırlatmalar:** Yaklaşan ödemeler ve bekleme süresi dolan istekler için bildirim.
- **Kişiselleştirme:** 8 tema, vurgu renkleri, sabit ve hareketli arka plan motifleri.

## Kullanılan teknolojiler

| Alan | Teknoloji |
| --- | --- |
| Uygulama | React Native, Expo SDK 58, JavaScript |
| Gezinme | Expo Router |
| Veritabanı | expo-sqlite |
| Güvenlik | expo-secure-store, expo-local-authentication, expo-crypto |
| Grafik ve motifler | react-native-svg, Animated API |
| Fiş okuma | OCR.space API |
| Kurlar | Truncgil Finans (yedek: ExchangeRate-API, Gold-API) |

## Kurulum

Gerekenler: [Node.js](https://nodejs.org) ve telefonunda [Expo Go](https://expo.dev/go).

```bash
git clone https://github.com/AsyaIremKarademir/kisisel-finans-asistani.git
cd kisisel-finans-asistani
npm install
npx expo start
```

Terminaldeki QR kodu Android'de Expo Go ile, iPhone'da kamerayla okut.

### Fiş tarama için (isteğe bağlı)

1. [OCR.space](https://ocr.space/ocrapi/freekey) üzerinden ücretsiz bir anahtar al.
2. `.env.example` dosyasını `.env.local` adıyla kopyala ve anahtarını yaz:

   ```
   EXPO_PUBLIC_OCR_SPACE_API_KEY=anahtarın
   ```

3. `npx expo start` komutunu yeniden çalıştır.

Anahtar olmadan da uygulamanın geri kalanı çalışır; harcamalar elle girilir.

### Android APK (isteğe bağlı)

Uygulama, Expo Go olmadan çalışan bir APK olarak da kurulabilir. Derleme Expo'nun sunucularında yapılır; ücretsiz bir [Expo hesabı](https://expo.dev/signup) yeterlidir.

1. Expo hesabına giriş yap:

   ```bash
   npx eas-cli@latest login
   ```

2. Projeyi kendi hesabında derleyeceksen `app.json` içindeki `owner` ve `extra.eas.projectId` alanlarını sil, sonra projeyi hesabına bağla:

   ```bash
   npx eas-cli@latest init
   ```

3. Fiş taramayı kullanacaksan OCR anahtarını Expo'ya ekle (`.env.local` buluta gönderilmez):

   ```bash
   npx eas-cli@latest env:set --name EXPO_PUBLIC_OCR_SPACE_API_KEY --value anahtarın --environment preview --visibility sensitive
   ```

4. APK'yı derle:

   ```bash
   npx eas-cli@latest build -p android --profile preview
   ```

5. Derleme bitince verilen bağlantıyı Android telefonunda aç, APK'yı indir ve kur. Telefon sorarsa bilinmeyen kaynaktan yükleme izni ver.

> OCR anahtarı APK'nın içine gömülür. Anahtarla derlediğin APK'yı herkese açık paylaşma.

## Proje yapısı

```
src/
├── app/          Ekranlar ve gezinme (Expo Router)
├── components/   Ortak bileşenler ve grafikler
├── constants/    Harcama kategorileri
├── context/      Oturum ve tema
├── db/           SQLite şeması ve sorgular
├── hooks/        Veri ve cihaz hook'ları
├── services/     OCR, kurlar, bildirim, PDF rapor
├── theme/        Temalar, renkler ve motifler
└── utils/        Para, tarih, taksit ve fiş okuma yardımcıları
```

## Gizlilik

Hesap, bütçe ve harcama bilgileri yalnızca telefonda tutulur. Şifreler düz metin olarak saklanmaz. Fiş tararken fotoğraf, yazının okunması için OCR.space servisine gönderilir.

## Lisans

[MIT](LICENSE)

---

<div align="center">

**Asya İrem Karademir** tarafından geliştirildi.

</div>
