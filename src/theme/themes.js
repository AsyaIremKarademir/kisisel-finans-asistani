// Uygulamanın renk temaları.
// Varsayılan tema "gece" (siyah ekran). Kullanıcı Ayarlar'dan değiştirebilecek (Adım 4).

export const THEMES = {
  gece: {
    key: 'gece',
    label: 'Gece (Siyah)',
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
  gunduz: {
    key: 'gunduz',
    label: 'Gündüz (Açık)',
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
};

export const DEFAULT_THEME = 'gece';

// Arka plan motifleri (Adım 4'te Ayarlar ekranından seçilecek).
export const PATTERNS = {
  duz: { key: 'duz', label: 'Düz' },
  noktali: { key: 'noktali', label: 'Noktalı' },
  cizgili: { key: 'cizgili', label: 'Çizgili' },
};

export const DEFAULT_PATTERN = 'duz';

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const radius = { sm: 8, md: 12, lg: 18 };
