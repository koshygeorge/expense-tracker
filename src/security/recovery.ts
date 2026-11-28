/**
 * Fallback recovery. The data key (DK) is random and lives in Keystore + Block Store.
 * A 12-word BIP39 phrase derives a key-encryption key (KEK) via HKDF-SHA256; the KEK wraps the DK
 * (AES-256-GCM). The wrapped DK is stored in the encrypted cloud copy, so a new phone can
 * unwrap it with the phrase alone. The app never stores the phrase after onboarding.
 */
import { generateMnemonic, mnemonicToEntropy, validateMnemonic } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english';
import { hkdf } from '@noble/hashes/hkdf';
import { sha256 } from '@noble/hashes/sha256';
import { gcm } from '@noble/ciphers/aes';
import { KEY_BYTES, randomBytes, toB64, fromB64 } from './crypto';

const INFO = new TextEncoder().encode('moneypulse-kek-v1');
const AAD = new TextEncoder().encode('moneypulse:wrapped-dk:v1');
const NONCE_BYTES = 12;

export const createDataKey = (): Uint8Array => randomBytes(KEY_BYTES);
export const createRecoveryPhrase = (): string => generateMnemonic(wordlist, 128); // 12 words

const normalize = (s: string): string => s.trim().toLowerCase().split(/\s+/).join(' ');

export function isValidRecoveryPhrase(phrase: string): boolean {
  return validateMnemonic(normalize(phrase), wordlist);
}

function kekFromPhrase(phrase: string): Uint8Array {
  const p = normalize(phrase);
  if (!validateMnemonic(p, wordlist)) throw new Error('Invalid recovery code');
  return hkdf(sha256, mnemonicToEntropy(p, wordlist), undefined, INFO, KEY_BYTES);
}

/** Wrap the data key for cloud storage. Safe to upload: useless without the phrase. */
export function wrapDataKey(dataKey: Uint8Array, phrase: string): string {
  const nonce = randomBytes(NONCE_BYTES);
  const ct = gcm(kekFromPhrase(phrase), nonce, AAD).encrypt(dataKey);
  const out = new Uint8Array(NONCE_BYTES + ct.length);
  out.set(nonce); out.set(ct, NONCE_BYTES);
  return toB64(out);
}

/** Throws on wrong phrase or tampered data. */
export function unwrapDataKey(wrapped: string, phrase: string): Uint8Array {
  const raw = fromB64(wrapped);
  return gcm(kekFromPhrase(phrase), raw.slice(0, NONCE_BYTES), AAD).decrypt(raw.slice(NONCE_BYTES));
}
