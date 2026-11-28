/**
 * Client-side encryption for cloud copies (AES-256-GCM) and PIN hashing (PBKDF2-SHA256).
 * Uses audited pure-TS libs (@noble/*) so it is testable in Node and identical on device.
 */
import { gcm } from '@noble/ciphers/aes';
import { pbkdf2 } from '@noble/hashes/pbkdf2';
import { sha256 } from '@noble/hashes/sha256';
import { randomBytes as nobleRandom } from '@noble/hashes/utils';

export const KEY_BYTES = 32;
const NONCE_BYTES = 12;
export const PIN_ITERATIONS = 210_000; // OWASP 2023 guidance for PBKDF2-SHA256

export const randomBytes = (n: number): Uint8Array => nobleRandom(n);

const enc = new TextEncoder();
const dec = new TextDecoder();

/** Encrypt UTF-8 text. Output = nonce || ciphertext+tag, base64. */
export function encryptString(key: Uint8Array, plaintext: string, aad = 'moneypulse:v1'): string {
  if (key.length !== KEY_BYTES) throw new Error('bad key');
  const nonce = randomBytes(NONCE_BYTES);
  const ct = gcm(key, nonce, enc.encode(aad)).encrypt(enc.encode(plaintext));
  const out = new Uint8Array(nonce.length + ct.length);
  out.set(nonce); out.set(ct, nonce.length);
  return toB64(out);
}

export function decryptString(key: Uint8Array, payload: string, aad = 'moneypulse:v1'): string {
  const raw = fromB64(payload);
  const nonce = raw.slice(0, NONCE_BYTES);
  const ct = raw.slice(NONCE_BYTES);
  return dec.decode(gcm(key, nonce, enc.encode(aad)).decrypt(ct)); // throws if tampered
}

export interface PinHash { salt: string; hash: string; iterations: number }

export function hashPin(pin: string, salt = randomBytes(16), iterations = PIN_ITERATIONS): PinHash {
  if (!/^\d{6}$/.test(pin)) throw new Error('PIN must be 6 digits');
  const hash = pbkdf2(sha256, pin, salt, { c: iterations, dkLen: 32 });
  return { salt: toB64(salt), hash: toB64(hash), iterations };
}

export function verifyPin(pin: string, stored: PinHash): boolean {
  const { hash } = hashPin(pin, fromB64(stored.salt), stored.iterations);
  return constantTimeEqual(fromB64(hash), fromB64(stored.hash));
}

export function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function toB64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = ((bytes[i] ?? 0) << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    s += B64[(n >> 18) & 63]! + B64[(n >> 12) & 63]! +
      (i + 1 < bytes.length ? B64[(n >> 6) & 63]! : '=') + (i + 2 < bytes.length ? B64[n & 63]! : '=');
  }
  return s;
}
export function fromB64(s: string): Uint8Array {
  const clean = s.replace(/=+$/, '');
  const out: number[] = [];
  let buf = 0, bits = 0;
  for (const ch of clean) {
    const v = B64.indexOf(ch);
    if (v < 0) throw new Error('bad base64');
    buf = (buf << 6) | v; bits += 6;
    if (bits >= 8) { bits -= 8; out.push((buf >> bits) & 0xff); }
  }
  return new Uint8Array(out);
}
