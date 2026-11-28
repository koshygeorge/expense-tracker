import { encryptString, decryptString, hashPin, verifyPin, randomBytes, toB64, fromB64 } from './crypto';
import { createRecoveryPhrase, createDataKey, wrapDataKey, unwrapDataKey, isValidRecoveryPhrase } from './recovery';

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
  it('wraps the data key so the phrase alone restores it', () => {
    const phrase = createRecoveryPhrase();
    expect(phrase.split(' ')).toHaveLength(12);
    expect(isValidRecoveryPhrase(phrase)).toBe(true);
    const dk = createDataKey();
    const wrapped = wrapDataKey(dk, phrase);
    expect(unwrapDataKey(wrapped, '  ' + phrase.toUpperCase() + ' ')).toEqual(dk);
    const ct = encryptString(dk, 'secret');
    expect(decryptString(unwrapDataKey(wrapped, phrase), ct)).toBe('secret');
  });
  it('wrong phrase cannot unwrap', () => {
    const dk = createDataKey();
    const wrapped = wrapDataKey(dk, createRecoveryPhrase());
    expect(() => unwrapDataKey(wrapped, createRecoveryPhrase())).toThrow();
  });
  it('rejects invalid phrase', () => {
    expect(() => wrapDataKey(createDataKey(), 'apple banana')).toThrow();
  });
});
