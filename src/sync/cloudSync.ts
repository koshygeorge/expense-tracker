/**
 * Encrypted cloud copy (Firebase free tier). Only AES-256-GCM ciphertext is uploaded to
 * users/{uid}/vault/latest. Firestore rules restrict access to the signed-in owner.
 */
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { encryptString, decryptString } from '../security/crypto';
import { wrapDataKey, unwrapDataKey } from '../security/recovery';
import { repo } from '../db/repo';

const MAX_BYTES = 900_000; // Firestore doc limit is 1 MiB

export function configureGoogle(webClientId: string): void {
  GoogleSignin.configure({ webClientId, scopes: ['email'] });
}

export async function signInWithGoogle(): Promise<string> {
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const res = await GoogleSignin.signIn();
  const idToken = res.data?.idToken;
  if (!idToken) throw new Error('Google sign-in cancelled');
  const cred = await auth().signInWithCredential(auth.GoogleAuthProvider.credential(idToken));
  return cred.user.uid; // Firebase persists the session across app restarts
}

export const currentUid = (): string | null => auth().currentUser?.uid ?? null;

const vaultRef = (uid: string) => firestore().collection('users').doc(uid).collection('vault').doc('latest');

/** `wrappedKey` is only supplied right after onboarding or when the user re-confirms the phrase. */
export async function pushEncryptedCopy(dataKey: Uint8Array, wrappedKey?: string): Promise<void> {
  const uid = currentUid();
  if (!uid) return;
  const blob = encryptString(dataKey, JSON.stringify(repo.exportAll()));
  if (blob.length > MAX_BYTES) throw new Error('Backup too large');
  const body: Record<string, unknown> = { v: 1, blob, updatedAt: firestore.FieldValue.serverTimestamp() };
  if (wrappedKey) body.wrappedKey = wrappedKey;
  await vaultRef(uid).set(body, { merge: true });
}

export const makeWrappedKey = (dataKey: Uint8Array, phrase: string): string => wrapDataKey(dataKey, phrase);

/** Fallback restore: recover the data key from the 12-word phrase, then pull data. Throws if wrong. */
export async function restoreWithPhrase(phrase: string): Promise<Uint8Array> {
  const uid = currentUid();
  if (!uid) throw new Error('Not signed in');
  const wrapped = (await vaultRef(uid).get()).data()?.wrappedKey as string | undefined;
  if (!wrapped) throw new Error('No recovery data found');
  return unwrapDataKey(wrapped, phrase);
}

export async function hasCloudCopy(): Promise<boolean> {
  const uid = currentUid();
  return !!uid && (await vaultRef(uid).get()).exists;
}

/** Throws if key is wrong or data was tampered with (GCM auth tag). */
export async function pullEncryptedCopy(dataKey: Uint8Array): Promise<boolean> {
  const uid = currentUid();
  if (!uid) return false;
  const snap = await vaultRef(uid).get();
  const blob = snap.data()?.blob as string | undefined;
  if (!blob) return false;
  repo.importAll(JSON.parse(decryptString(dataKey, blob)));
  return true;
}

export async function deleteCloudCopyAndAccount(): Promise<void> {
  const uid = currentUid();
  if (uid) await vaultRef(uid).delete();
  await auth().currentUser?.delete();
  await GoogleSignin.signOut();
}
