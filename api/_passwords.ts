import crypto from 'crypto';
import type { getDb } from './_db.js';

/**
 * Password and PIN storage: salted scrypt, saved as "scrypt$N$r$p$salt$hash".
 *
 * PINs are short enough to guess from a leaked hash, so theirs is also sealed with PIN_SECRET, a
 * key kept outside the database: "scrypt$N$r$p$salt$HMAC(PIN_SECRET, hash)$k1". Losing or changing
 * PIN_SECRET means every nanny needs a new PIN. Keep the "scrypt$" prefix: older deployments
 * re-hash any PIN that does not start with it.
 */

type Sql = ReturnType<typeof getDb>;

const PREFIX = 'scrypt$';
const COST = { N: 16384, r: 8, p: 5 };
const KEY_BYTES = 32;
const SEALED = '$k1';

function pinSecret(): string {
  const secret = process.env.PIN_SECRET || '';
  if (secret.length < 32) throw new Error('PIN_SECRET is missing or too short');
  return secret;
}

/** Turn a plain scrypt hash into a sealed one. Works without knowing the PIN. */
function seal(stored: string): string {
  const parts = stored.split('$');
  const mac = crypto.createHmac('sha256', pinSecret()).update(Buffer.from(parts[5], 'base64')).digest('base64');
  return [...parts.slice(0, 5), mac].join('$') + SEALED;
}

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
  let key = await scrypt(secret, Buffer.from(salt, 'base64'), { N: Number(N), r: Number(r), p: Number(p) });
  if (stored.endsWith(SEALED)) key = crypto.createHmac('sha256', pinSecret()).update(key).digest();
  const expected = Buffer.from(hash, 'base64');
  return expected.length === key.length && crypto.timingSafeEqual(key, expected);
}

export const hashPin = async (pin: string): Promise<string> => seal(await hashSecret(pin));

export async function verifyPin(pin: unknown, stored: string | null | undefined): Promise<boolean> {
  pinSecret(); // a missing key is a server error, not a wrong PIN
  return verifySecret(pin, stored);
}

export const isValidPin = (pin: unknown): pin is string => typeof pin === 'string' && /^\d{4,6}$/.test(pin);

/** Make room for hashes, then hash plain-text passwords and PINs and seal unsealed PINs. Safe to repeat. */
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
    SELECT id, pin FROM nannies WHERE pin <> '' AND pin NOT LIKE 'scrypt$%$k1'
  ` as { id: number; pin: string }[];
  // Without the key, PINs wait as they are rather than blocking every sign-in
  const canSeal = (process.env.PIN_SECRET || '').length >= 32;
  if (!canSeal && nannies.length > 0) console.error('PIN_SECRET is missing or too short: PINs are not sealed');

  // Matching on the old value means a change made in the meantime is never overwritten
  await Promise.all([
    ...admins.map(async (a) => {
      const hash = await hashSecret(a.password);
      await sql`UPDATE admin_users SET password = ${hash} WHERE id = ${a.id} AND password = ${a.password}`;
    }),
    ...(canSeal ? nannies : []).map(async (n) => {
      const hash = n.pin.startsWith(PREFIX) ? seal(n.pin) : await hashPin(n.pin);
      await sql`UPDATE nannies SET pin = ${hash} WHERE id = ${n.id} AND pin = ${n.pin}`;
    }),
  ]);
}
