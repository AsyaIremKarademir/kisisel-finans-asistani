// Gider kategorileri: anahtar, görünen ad, ikon (Ionicons) ve grafik rengi.

export const CATEGORIES = [
  { key: 'kira', label: 'Kira / Konut', icon: 'home-outline', color: '#7C5CFF' },
  { key: 'fatura', label: 'Faturalar', icon: 'flash-outline', color: '#F5B942' },
  { key: 'market', label: 'Market', icon: 'cart-outline', color: '#2ECC71' },
  { key: 'ulasim', label: 'Ulaşım', icon: 'bus-outline', color: '#25B9E8' },
  { key: 'abonelik', label: 'Abonelik', icon: 'tv-outline', color: '#FF7AB6' },
  { key: 'kredi', label: 'Kredi / Taksit', icon: 'card-outline', color: '#FF5C6C' },
  { key: 'saglik', label: 'Sağlık', icon: 'medkit-outline', color: '#3DDC97' },
  { key: 'egitim', label: 'Eğitim', icon: 'school-outline', color: '#5B8CFF' },
  { key: 'eglence', label: 'Eğlence', icon: 'game-controller-outline', color: '#FF9F43' },
  { key: 'yemek', label: 'Yeme / İçme', icon: 'restaurant-outline', color: '#E17055' },
  { key: 'giyim', label: 'Giyim', icon: 'shirt-outline', color: '#A29BFE' },
  { key: 'diger', label: 'Diğer', icon: 'ellipsis-horizontal-circle-outline', color: '#9A9AAE' },
];

const BY_KEY = Object.fromEntries(CATEGORIES.map((c) => [c.key, c]));

export function getCategory(key) {
  return BY_KEY[key] ?? BY_KEY.diger;
}
