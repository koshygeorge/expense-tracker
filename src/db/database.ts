/**
 * Encrypted on-device database (SQLCipher, AES-256). The cipher key is the 32-byte data key
 * held in the Android Keystore; data never leaves the phone unencrypted.
 */
import { open, type DB } from '@op-engineering/op-sqlite';
const toHex = (b: Uint8Array): string => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');

let db: DB | null = null;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS income (id TEXT PRIMARY KEY, month TEXT NOT NULL, label TEXT NOT NULL, amount INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS commitments (id TEXT PRIMARY KEY, kind TEXT NOT NULL, name TEXT NOT NULL,
     investment_type TEXT, amount INTEGER NOT NULL, due_day INTEGER NOT NULL CHECK(due_day BETWEEN 1 AND 28),
     mandatory INTEGER NOT NULL DEFAULT 1)`,
  `CREATE TABLE IF NOT EXISTS payments (commitment_id TEXT NOT NULL, month TEXT NOT NULL, paid_on TEXT NOT NULL,
     PRIMARY KEY (commitment_id, month))`,
  `CREATE TABLE IF NOT EXISTS expenses (id TEXT PRIMARY KEY, month TEXT NOT NULL, category TEXT NOT NULL,
     amount INTEGER NOT NULL CHECK(amount >= 0), note TEXT)`,
  `CREATE TABLE IF NOT EXISTS charity (month TEXT PRIMARY KEY, planned INTEGER NOT NULL, given INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)`,
];

export function openDatabase(dataKey: Uint8Array): DB {
  if (db) return db;
  db = open({ name: 'moneypulse.db', encryptionKey: `x'${toHex(dataKey)}'` }); // raw 256-bit SQLCipher key
  for (const sql of SCHEMA) db.executeSync(sql);
  return db;
}

export function getDb(): DB {
  if (!db) throw new Error('Database locked');
  return db;
}

export function closeDatabase(): void {
  db?.close();
  db = null;
}

/** Hard delete for "Delete my account" (GDPR Art. 17). */
export function destroyDatabase(): void {
  if (db) { db.delete(); db = null; }
}
