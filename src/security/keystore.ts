/**
 * Key keeper. The data key (32 bytes) lives in Android Keystore-backed SecureStore on the phone,
 * and a copy goes to Google Block Store (protected by the device screen lock) for new-phone restore.
 */
import * as SecureStore from 'expo-secure-store';
import { NativeModules } from 'react-native';
import { toB64, fromB64, type PinHash } from './crypto';

const DATA_KEY = 'mp.dataKey';
const PIN_KEY = 'mp.pinHash';
const FAILS_KEY = 'mp.pinFails';
const opts: SecureStore.SecureStoreOptions = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

/** Native bridge (android/.../BlockStoreModule.kt) — see docs/10-fallback-and-recovery.md */
interface BlockStoreNative {
  isAvailable(): Promise<boolean>;
  store(keyB64: string): Promise<void>;
  retrieve(): Promise<string | null>;
  clear(): Promise<void>;
}
const BlockStore: BlockStoreNative | undefined = NativeModules.MPBlockStore;

export async function saveDataKey(key: Uint8Array): Promise<{ blockStore: boolean }> {
  const b64 = toB64(key);
  await SecureStore.setItemAsync(DATA_KEY, b64, opts);
  let blockStore = false;
  if (BlockStore && (await BlockStore.isAvailable())) {
    await BlockStore.store(b64);
    blockStore = true;
  }
  return { blockStore };
}

export async function loadDataKey(): Promise<Uint8Array | null> {
  const b64 = await SecureStore.getItemAsync(DATA_KEY, opts);
  return b64 ? fromB64(b64) : null;
}

/** On a new phone: try Block Store first (primary recovery). */
export async function restoreKeyFromBlockStore(): Promise<Uint8Array | null> {
  if (!BlockStore) return null;
  const b64 = await BlockStore.retrieve();
  if (!b64) return null;
  await SecureStore.setItemAsync(DATA_KEY, b64, opts);
  return fromB64(b64);
}

export async function savePinHash(h: PinHash): Promise<void> {
  await SecureStore.setItemAsync(PIN_KEY, JSON.stringify(h), opts);
  await SecureStore.deleteItemAsync(FAILS_KEY);
}
export async function loadPinHash(): Promise<PinHash | null> {
  const s = await SecureStore.getItemAsync(PIN_KEY, opts);
  return s ? (JSON.parse(s) as PinHash) : null;
}

const UNTIL_KEY = 'mp.pinLockedUntil';

/** Seconds the user must still wait before another PIN attempt (0 = allowed). */
export async function pinWaitSeconds(): Promise<number> {
  const until = Number((await SecureStore.getItemAsync(UNTIL_KEY, opts)) ?? '0');
  return Math.max(0, Math.ceil((until - Date.now()) / 1000));
}

/** Local brute-force guard: escalating delay after 5 failed PIN attempts, persisted across restarts. */
export async function registerPinFailure(): Promise<{ fails: number; waitSeconds: number }> {
  const fails = Number((await SecureStore.getItemAsync(FAILS_KEY, opts)) ?? '0') + 1;
  await SecureStore.setItemAsync(FAILS_KEY, String(fails), opts);
  const waitSeconds = fails < 5 ? 0 : Math.min(30 * 2 ** (fails - 5), 3600);
  if (waitSeconds > 0) await SecureStore.setItemAsync(UNTIL_KEY, String(Date.now() + waitSeconds * 1000), opts);
  return { fails, waitSeconds };
}
export async function resetPinFailures(): Promise<void> {
  await SecureStore.deleteItemAsync(FAILS_KEY);
  await SecureStore.deleteItemAsync(UNTIL_KEY);
}

export async function wipeAllKeys(): Promise<void> {
  await Promise.all([DATA_KEY, PIN_KEY, FAILS_KEY].map(k => SecureStore.deleteItemAsync(k)));
  if (BlockStore) await BlockStore.clear();
}
