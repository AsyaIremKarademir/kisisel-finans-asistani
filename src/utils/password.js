import * as Crypto from 'expo-crypto';

// Şifreler asla düz metin olarak saklanmaz: kullanıcıya özel rastgele bir "salt"
// ile birleştirilip SHA-256 ile tekrar tekrar özetlenir.
const ITERATIONS = 500;

function toHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function generateSalt() {
  return toHex(Crypto.getRandomBytes(16));
}

export async function hashPassword(password, salt) {
  let hash = `${salt}:${password}`;
  for (let i = 0; i < ITERATIONS; i += 1) {
    hash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      `${salt}${hash}`
    );
  }
  return hash;
}

export async function verifyPassword(password, salt, expectedHash) {
  const hash = await hashPassword(password, salt);
  return hash === expectedHash;
}
