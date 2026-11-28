/**
 * Encrypted cloud copy (Firebase free tier). Only AES-256-GCM ciphertext is uploaded to
 * users/{uid}/vault/latest. Firestore rules restrict access to the signed-in owner.
 */
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { encryptString, decryptString } from '../security/crypto';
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

export async function pushEncryptedCopy(dataKey: Uint8Array): Promise<void> {
  const uid = currentUid();
  if (!uid) return;
  const blob = encryptString(dataKey, JSON.stringify(repo.exportAll()));
  if (blob.length > MAX_BYTES) throw new Error('Backup too large');
  await vaultRef(uid).set({ v: 1, blob, updatedAt: firestore.FieldValue.serverTimestamp() });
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
