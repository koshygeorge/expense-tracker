import { encryptString, decryptString, hashPin, verifyPin, randomBytes, toB64, fromB64 } from './crypto';
import { createRecoveryPhrase, keyFromRecoveryPhrase, isValidRecoveryPhrase } from './recovery';

describe('crypto', () => {
  it('round-trips and detects tampering', () => {
    const key = randomBytes(32);
    const ct = encryptString(key, '{"amount":100}');
    expect(decryptString(key, ct)).toBe('{"amount":100}');
    const bad = ct.slice(0, -4) + (ct.endsWith('AAAA') ? 'BBBB' : 'AAAA');
    expect(() => decryptString(key, bad)).toThrow();
    expect(() => decryptString(randomBytes(32), ct)).toThrow();
  });
  it('base64 round-trip', () => {
    const b = randomBytes(17);
    expect(fromB64(toB64(b))).toEqual(b);
  });
  it('hashes and verifies PIN', () => {
    const h = hashPin('123456', randomBytes(16), 1000);
    expect(verifyPin('123456', h)).toBe(true);
    expect(verifyPin('654321', h)).toBe(false);
    expect(() => hashPin('12ab')).toThrow();
  });
});

describe('recovery', () => {
  it('same phrase gives same key, works for decrypt', () => {
    const phrase = createRecoveryPhrase();
    expect(phrase.split(' ')).toHaveLength(12);
    expect(isValidRecoveryPhrase(phrase)).toBe(true);
    const ct = encryptString(keyFromRecoveryPhrase(phrase), 'secret');
    expect(decryptString(keyFromRecoveryPhrase('  ' + phrase.toUpperCase() + ' '), ct)).toBe('secret');
  });
  it('rejects invalid phrase', () => {
    expect(() => keyFromRecoveryPhrase('apple banana')).toThrow();
  });
});
