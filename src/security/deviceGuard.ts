import * as LocalAuthentication from 'expo-local-authentication';
import * as ScreenCapture from 'expo-screen-capture';
import { AppState, type AppStateStatus } from 'react-native';

export const AUTO_LOCK_MS = 2 * 60 * 1000;

export async function biometricAvailable(): Promise<boolean> {
  return (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
}

export async function unlockWithBiometrics(): Promise<boolean> {
  const r = await LocalAuthentication.authenticateAsync({
    promptMessage: 'Unlock MoneyPulse', disableDeviceFallback: true, cancelLabel: 'Use PIN',
  });
  return r.success;
}

/** FLAG_SECURE: blocks screenshots, screen recording and hides content in the app switcher. */
export const enableScreenProtection = (): Promise<void> => ScreenCapture.preventScreenCaptureAsync();

/** Calls onLock when the app has been in background longer than AUTO_LOCK_MS. */
export function watchAutoLock(onLock: () => void): () => void {
  let leftAt = 0;
  const sub = AppState.addEventListener('change', (s: AppStateStatus) => {
    if (s === 'background') leftAt = Date.now();
    if (s === 'active' && leftAt && Date.now() - leftAt > AUTO_LOCK_MS) onLock();
  });
  return () => sub.remove();
}

/** Foreground inactivity timer: locks the app if no touch occurs for timeoutMs. */
export function createInactivityWatcher(onLock: () => void, timeoutMs = AUTO_LOCK_MS): { touch: () => void; stop: () => void } {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const stop = (): void => {
    if (timer !== null) { clearTimeout(timer); timer = null; }
  };
  const touch = (): void => {
    stop();
    timer = setTimeout(onLock, timeoutMs);
  };
  touch();
  return { touch, stop };
}
