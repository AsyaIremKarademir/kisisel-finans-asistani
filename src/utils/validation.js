const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email) {
  if (!email.trim()) return 'E-posta adresi gerekli.';
  if (!EMAIL_RE.test(email.trim())) return 'Geçerli bir e-posta adresi girin.';
  return null;
}

export function validatePassword(password) {
  if (!password) return 'Şifre gerekli.';
  if (password.length < 6) return 'Şifre en az 6 karakter olmalı.';
  if (!/[0-9]/.test(password) || !/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(password)) {
    return 'Şifre en az bir harf ve bir rakam içermeli.';
  }
  return null;
}

export function validateFullName(name) {
  if (!name.trim()) return 'Ad soyad gerekli.';
  if (name.trim().length < 2) return 'Ad soyad çok kısa.';
  return null;
}
