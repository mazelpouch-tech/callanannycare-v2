import crypto from 'crypto';
import type { getDb } from './_db.js';

/**
 * Password and PIN storage: salted scrypt, saved as "scrypt$N$r$p$salt$hash".
 */

type Sql = ReturnType<typeof getDb>;

const PREFIX = 'scrypt$';
const COST = { N: 16384, r: 8, p: 5 };
const KEY_BYTES = 32;

const scrypt = (secret: string, salt: Buffer, cost: { N: number; r: number; p: number }) =>
  new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(secret, salt, KEY_BYTES, cost, (err, key) => (err ? reject(err) : resolve(key)));
  });

export async function hashSecret(secret: string): Promise<string> {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(secret, salt, COST);
  return `${PREFIX}${COST.N}$${COST.r}$${COST.p}$${salt.toString('base64')}$${key.toString('base64')}`;
}

/**
 * Check a password or PIN. With nothing stored it does the same work and fails, so response time
 * does not reveal whether an account exists. Rows not converted yet are compared directly.
 */
export async function verifySecret(secret: unknown, stored: string | null | undefined): Promise<boolean> {
  if (typeof secret !== 'string' || !secret || !stored) {
    await scrypt('', Buffer.alloc(16), COST);
    return false;
  }
  if (!stored.startsWith(PREFIX)) {
    const digest = (v: string) => crypto.createHash('sha256').update(v).digest();
    return crypto.timingSafeEqual(digest(secret), digest(stored));
  }
  const [, N, r, p, salt, hash] = stored.split('$');
  const key = await scrypt(secret, Buffer.from(salt, 'base64'), { N: Number(N), r: Number(r), p: Number(p) });
  const expected = Buffer.from(hash, 'base64');
  return expected.length === key.length && crypto.timingSafeEqual(key, expected);
}

export const isValidPin = (pin: unknown): pin is string => typeof pin === 'string' && /^\d{4,6}$/.test(pin);

/** Make room for hashes and convert any password or PIN still stored as plain text. Safe to repeat. */
export async function hashStoredSecrets(sql: Sql): Promise<void> {
  const narrow = await sql`
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = current_schema() AND table_name = 'nannies' AND column_name = 'pin'
      AND character_maximum_length < 255
  `;
  if (narrow.length > 0) await sql`ALTER TABLE nannies ALTER COLUMN pin TYPE VARCHAR(255)`;

  const admins = await sql`
    SELECT id, password FROM admin_users WHERE password <> '' AND password NOT LIKE 'scrypt$%'
  ` as { id: number; password: string }[];
  const nannies = await sql`
    SELECT id, pin FROM nannies WHERE pin <> '' AND pin NOT LIKE 'scrypt$%'
  ` as { id: number; pin: string }[];

  // Matching on the old value means a change made in the meantime is never overwritten
  await Promise.all([
    ...admins.map(async (a) => {
      const hash = await hashSecret(a.password);
      await sql`UPDATE admin_users SET password = ${hash} WHERE id = ${a.id} AND password = ${a.password}`;
    }),
    ...nannies.map(async (n) => {
      const hash = await hashSecret(n.pin);
      await sql`UPDATE nannies SET pin = ${hash} WHERE id = ${n.id} AND pin = ${n.pin}`;
    }),
  ]);
}
