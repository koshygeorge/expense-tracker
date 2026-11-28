/**
 * Fallback recovery: a 12-word BIP39 phrase (128-bit entropy) from which the 256-bit data key
 * is derived via HKDF-SHA256. The phrase IS the spare key, and the app never stores it after onboarding.
 */
import { generateMnemonic, mnemonicToEntropy, validateMnemonic } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english';
import { hkdf } from '@noble/hashes/hkdf';
import { sha256 } from '@noble/hashes/sha256';

const INFO = new TextEncoder().encode('moneypulse-data-key-v1');

export function createRecoveryPhrase(): string {
  return generateMnemonic(wordlist, 128); // 12 words
}

export function isValidRecoveryPhrase(phrase: string): boolean {
  return validateMnemonic(normalize(phrase), wordlist);
}

/** Deterministically derive the AES-256 data key from the phrase. */
export function keyFromRecoveryPhrase(phrase: string): Uint8Array {
  const p = normalize(phrase);
  if (!validateMnemonic(p, wordlist)) throw new Error('Invalid recovery code');
  return hkdf(sha256, mnemonicToEntropy(p, wordlist), undefined, INFO, 32);
}

const normalize = (s: string): string => s.trim().toLowerCase().split(/\s+/).join(' ');
