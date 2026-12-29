// Uygulamanın renk temaları.
// Varsayılan tema "gece" (siyah ekran). Kullanıcı Ayarlar'dan tema, vurgu rengi ve
// arka plan motifini değiştirebilir; seçimler kendi hesabına kaydedilir.

export const THEMES = {
  gece: {
    key: 'gece',
    label: 'Gece',
    dark: true,
    colors: {
      background: '#0B0B0F',
      surface: '#16161D',
      surfaceAlt: '#1F1F29',
      border: '#2A2A36',
      text: '#F5F5F7',
      textMuted: '#9A9AAE',
      primary: '#7C5CFF',
      primaryText: '#FFFFFF',
      success: '#2ECC71',
      danger: '#FF5C6C',
      warning: '#F5B942',
    },
  },
  zifiri: {
    key: 'zifiri',
    label: 'Zifiri (AMOLED)',
    dark: true,
    colors: {
      background: '#000000',
      surface: '#0D0D0D',
      surfaceAlt: '#171717',
      border: '#242424',
      text: '#FFFFFF',
      textMuted: '#8E8E93',
      primary: '#FFFFFF',
      primaryText: '#000000',
      success: '#30D158',
      danger: '#FF453A',
      warning: '#FFD60A',
    },
  },
  okyanus: {
    key: 'okyanus',
    label: 'Okyanus',
    dark: true,
    colors: {
      background: '#06141F',
      surface: '#0C2233',
      surfaceAlt: '#123047',
      border: '#1C4260',
      text: '#E8F4FA',
      textMuted: '#8FB3C7',
      primary: '#25B9E8',
      primaryText: '#04121B',
      success: '#3DDC97',
      danger: '#FF6B6B',
      warning: '#FFC857',
    },
  },
  orman: {
    key: 'orman',
    label: 'Orman',
    dark: true,
    colors: {
      background: '#0C1410',
      surface: '#14201A',
      surfaceAlt: '#1B2B22',
      border: '#28402F',
      text: '#EAF5EE',
      textMuted: '#93B19E',
      primary: '#4CC47A',
      primaryText: '#06140B',
      success: '#4CC47A',
      danger: '#FF6F61',
      warning: '#E9C46A',
    },
  },
  gul: {
    key: 'gul',
    label: 'Gül Kurusu',
    dark: true,
    colors: {
      background: '#170C12',
      surface: '#22131B',
      surfaceAlt: '#2E1A25',
      border: '#43263A',
      text: '#FBEFF4',
      textMuted: '#BE98AA',
      primary: '#FF6FA5',
      primaryText: '#2A0716',
      success: '#4CD69B',
      danger: '#FF5C6C',
      warning: '#F7C35F',
    },
  },
  gunbatimi: {
    key: 'gunbatimi',
    label: 'Gün Batımı',
    dark: true,
    colors: {
      background: '#1A0F0A',
      surface: '#26170F',
      surfaceAlt: '#331F15',
      border: '#4A2E1F',
      text: '#FFF3EA',
      textMuted: '#C9A48E',
      primary: '#FF8A3D',
      primaryText: '#2A1206',
      success: '#5BD48A',
      danger: '#FF5C5C',
      warning: '#FFD166',
    },
  },
  gunduz: {
    key: 'gunduz',
    label: 'Gündüz',
    dark: false,
    colors: {
      background: '#F4F5F9',
      surface: '#FFFFFF',
      surfaceAlt: '#ECEEF4',
      border: '#DADDE7',
      text: '#14141C',
      textMuted: '#6B6E80',
      primary: '#5B3DF5',
      primaryText: '#FFFFFF',
      success: '#1E9E5A',
      danger: '#D93848',
      warning: '#C98A0B',
    },
  },
  krem: {
    key: 'krem',
    label: 'Krem',
    dark: false,
    colors: {
      background: '#F8F3EA',
      surface: '#FFFCF6',
      surfaceAlt: '#F0E8DA',
      border: '#E2D6C2',
      text: '#2B2118',
      textMuted: '#857462',
      primary: '#B5651D',
      primaryText: '#FFFFFF',
      success: '#2F8F5B',
      danger: '#C8423B',
      warning: '#B7832F',
    },
  },
};

export const DEFAULT_THEME = 'gece';

// Vurgu rengi: düğmeler, seçili sekme, çubuklar. null = temanın kendi rengi.
export const ACCENTS = [
  '#7C5CFF',
  '#25B9E8',
  '#2ECC71',
  '#F5B942',
  '#FF8A3D',
  '#FF5C6C',
  '#FF6FA5',
  '#A29BFE',
];

// Arka plan motifleri. Sabit olanlar SVG deseniyle (components/PatternBackground.js),
// animated olanlar animasyonla (components/AnimatedBackground.js) çizilir.
export const PATTERNS = {
  duz: { key: 'duz', label: 'Düz' },
  noktali: { key: 'noktali', label: 'Noktalı' },
  cizgili: { key: 'cizgili', label: 'Çizgili' },
  kareli: { key: 'kareli', label: 'Kareli' },
  dalgali: { key: 'dalgali', label: 'Dalgalı' },
  elmas: { key: 'elmas', label: 'Elmas' },
  yildiz: { key: 'yildiz', label: 'Yıldızlar', animated: true },
  kar: { key: 'kar', label: 'Kar', animated: true },
  baloncuk: { key: 'baloncuk', label: 'Baloncuk', animated: true },
  isilti: { key: 'isilti', label: 'Işıltı', animated: true },
};

export const DEFAULT_PATTERN = 'duz';

// Arka plan rengine göre okunabilir yazı rengi (siyah veya beyaz) seçer.
function readableTextOn(hex) {
  const c = hex.replace('#', '');
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#111111' : '#FFFFFF';
}

// #RRGGBB rengi siyaha doğru koyulaştırır (amount: 0-1).
function darken(hex, amount) {
  const channels = [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - amount)));
  return `#${channels.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

// WCAG bağıl parlaklığı (0: siyah, 1: beyaz)
function relativeLuminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Renkli ana kart için zemin ve yazı rengi. Açık renklerde siyah yazı kullanılır;
// koyu renklerde beyaz yazı rahat okunsun diye zemin biraz koyulaştırılır.
export function heroColors(base) {
  const useDarkText = relativeLuminance(base) > 0.21;
  return useDarkText
    ? { background: base, text: '#111111', track: '#11111133' }
    : { background: darken(base, 0.2), text: '#FFFFFF', track: '#FFFFFF40' };
}

export function buildColors(themeKey, accent) {
  const theme = THEMES[themeKey] ?? THEMES[DEFAULT_THEME];
  if (!accent) return theme.colors;
  return { ...theme.colors, primary: accent, primaryText: readableTextOn(accent) };
}

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const radius = { sm: 8, md: 12, lg: 18 };
