import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'crypto';
import { getDb } from './_db.js';
import { hashStoredSecrets } from './_passwords.js';

/**
 * Server-side sessions and access checks.
 *
 * Login issues a random token. Only its SHA-256 hash is stored (auth_sessions), and the
 * client sends the token back as "Authorization: Bearer <token>". The account behind it is
 * re-read on every request, so deactivating a user or changing a role applies immediately.
 */

type Sql = ReturnType<typeof getDb>;

const SESSION_DAYS = 30;

export interface SessionAdmin { id: number; name: string; email: string; role: string; partnerSlug: string }
export interface SessionNanny { id: number; name: string; email: string }
export interface Session { tokenHash: string; admin: SessionAdmin | null; nanny: SessionNanny | null }

const sha256 = (value: string) => crypto.createHash('sha256').update(value).digest('hex');

let tablesReady: Promise<void> | null = null;

/** Create the auth tables and hash any plain-text passwords or PINs, if needed (once per warm function instance). */
export function ensureAuthTables(sql: Sql): Promise<void> {
  if (!tablesReady) {
    tablesReady = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS auth_sessions (
          token_hash CHAR(64) PRIMARY KEY,
          admin_id INTEGER REFERENCES admin_users(id) ON DELETE CASCADE,
          nanny_id INTEGER REFERENCES nannies(id) ON DELETE CASCADE,
          created_at TIMESTAMPTZ DEFAULT NOW(),
          expires_at TIMESTAMPTZ NOT NULL
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS auth_throttle (
          key VARCHAR(100) PRIMARY KEY,
          failures INTEGER NOT NULL DEFAULT 0,
          resets_at TIMESTAMPTZ NOT NULL
        )
      `;
      await hashStoredSecrets(sql);
    })().catch((err) => { tablesReady = null; throw err; });
  }
  return tablesReady;
}

function bearerToken(req: VercelRequest): string | null {
  const match = (req.headers.authorization || '').match(/^Bearer ([0-9a-f]{64})$/);
  return match ? match[1] : null;
}

/** Resolve the caller's session, or null when there is no valid one. */
export async function getSession(req: VercelRequest, sql: Sql): Promise<Session | null> {
  const token = bearerToken(req);
  if (!token) return null;
  await ensureAuthTables(sql);

  const tokenHash = sha256(token);
  const rows = await sql`
    SELECT a.id AS admin_id, a.name AS admin_name, a.email AS admin_email, a.role, a.partner_slug,
           n.id AS nanny_id, n.name AS nanny_name, n.email AS nanny_email
    FROM auth_sessions s
    LEFT JOIN admin_users a ON a.id = s.admin_id AND a.is_active = true
    LEFT JOIN nannies n ON n.id = s.nanny_id AND COALESCE(n.status, 'active') = 'active'
    WHERE s.token_hash = ${tokenHash} AND s.expires_at > NOW()
  ` as {
    admin_id: number | null; admin_name: string; admin_email: string; role: string; partner_slug: string | null;
    nanny_id: number | null; nanny_name: string; nanny_email: string | null;
  }[];

  const row = rows[0];
  if (!row || (!row.admin_id && !row.nanny_id)) return null;
  return {
    tokenHash,
    admin: row.admin_id
      ? { id: row.admin_id, name: row.admin_name, email: row.admin_email, role: row.role, partnerSlug: row.partner_slug || '' }
      : null,
    nanny: row.nanny_id ? { id: row.nanny_id, name: row.nanny_name, email: row.nanny_email || '' } : null,
  };
}

/**
 * Start a session. If the browser already holds a valid one for the other portal, that identity
 * is carried over, so being signed in to both portals on one device keeps working.
 */
export async function createSession(
  req: VercelRequest, sql: Sql, who: { adminId?: number | null; nannyId?: number | null }
): Promise<string> {
  await ensureAuthTables(sql);
  const previous = await getSession(req, sql);
  const adminId = who.adminId ?? previous?.admin?.id ?? null;
  const nannyId = who.nannyId ?? previous?.nanny?.id ?? null;
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();

  await sql`
    INSERT INTO auth_sessions (token_hash, admin_id, nanny_id, expires_at)
    VALUES (${sha256(token)}, ${adminId}, ${nannyId}, ${expiresAt})
  `;
  await sql`DELETE FROM auth_sessions WHERE expires_at < NOW() OR token_hash = ${previous?.tokenHash ?? ''}`;
  return token;
}

export async function destroySession(sql: Sql, session: Session): Promise<void> {
  await sql`DELETE FROM auth_sessions WHERE token_hash = ${session.tokenHash}`;
}

/** Sign an account out everywhere (password/PIN change, deactivation), optionally keeping one session. */
export async function revokeSessions(sql: Sql, who: { adminId?: number; nannyId?: number }, keepTokenHash = ''): Promise<void> {
  await ensureAuthTables(sql);
  await sql`
    DELETE FROM auth_sessions
    WHERE (admin_id = ${who.adminId ?? null} OR nanny_id = ${who.nannyId ?? null}) AND token_hash <> ${keepTokenHash}
  `;
}

// ─── Roles ────────────────────────────────────────────────────────

/** Admins and supervisors: full booking and nanny data. Partners are NOT staff. */
export function isStaff(session: Session | null): session is Session & { admin: SessionAdmin } {
  return !!session?.admin && ['super_admin', 'admin', 'supervisor'].includes(session.admin.role);
}

/** Admins only: managing admin accounts. */
export function canManageUsers(session: Session | null): session is Session & { admin: SessionAdmin } {
  return !!session?.admin && ['super_admin', 'admin'].includes(session.admin.role);
}

/** Staff, or the nanny whose record it is. */
export function canActAsNanny(session: Session | null, nannyId: unknown): boolean {
  return isStaff(session) || (!!session?.nanny && String(session.nanny.id) === String(nannyId));
}

/** 401 when not signed in, 403 when signed in without the right role. */
export function deny(res: VercelResponse, session: Session | null) {
  return session
    ? res.status(403).json({ error: 'You do not have access to this.' })
    : res.status(401).json({ error: 'Please sign in.', code: 'AUTH_REQUIRED' });
}

// ─── Vercel crons ─────────────────────────────────────────────────

/** Vercel sends "Authorization: Bearer $CRON_SECRET". Fails closed when the secret is not set. */
export function isCronRequest(req: VercelRequest): boolean {
  const secret = (process.env.CRON_SECRET || '').trim();
  if (!secret) return false;
  const given = Buffer.from(sha256(req.headers.authorization || ''));
  return crypto.timingSafeEqual(given, Buffer.from(sha256(`Bearer ${secret}`)));
}

// ─── Throttling of failed attempts ────────────────────────────────

/** Limits for one guessable target: per device+target, per device, and per target overall. */
export function throttleKeys(req: VercelRequest, scope: string, target: string): { key: string; max: number }[] {
  const forwarded = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const ip = forwarded || 'unknown';
  const id = target.toLowerCase().trim();
  return [
    { key: `${scope}:${sha256(`${ip}|${id}`)}`, max: 8 },
    { key: `${scope}-ip:${sha256(ip)}`, max: 40 },
    { key: `${scope}-id:${sha256(id)}`, max: 60 },
  ];
}

/** True when any limit is already reached. */
export async function isThrottled(sql: Sql, limits: { key: string; max: number }[]): Promise<boolean> {
  await ensureAuthTables(sql);
  for (const { key, max } of limits) {
    const rows = await sql`SELECT failures FROM auth_throttle WHERE key = ${key} AND resets_at > NOW()` as { failures: number }[];
    if (rows[0] && rows[0].failures >= max) return true;
  }
  return false;
}

/** Count one attempt; counters reset 15 minutes after the first. */
export async function recordAttempt(sql: Sql, limits: { key: string; max: number }[]): Promise<void> {
  const resetsAt = new Date(Date.now() + 15 * 60000).toISOString();
  for (const { key } of limits) {
    await sql`
      INSERT INTO auth_throttle (key, failures, resets_at) VALUES (${key}, 1, ${resetsAt})
      ON CONFLICT (key) DO UPDATE SET
        failures = CASE WHEN auth_throttle.resets_at < NOW() THEN 1 ELSE auth_throttle.failures + 1 END,
        resets_at = CASE WHEN auth_throttle.resets_at < NOW() THEN EXCLUDED.resets_at ELSE auth_throttle.resets_at END
    `;
  }
}

export async function clearAttempts(sql: Sql, limits: { key: string; max: number }[]): Promise<void> {
  // Keep the per-device counter: one valid login must not reset guessing against other accounts
  await sql`DELETE FROM auth_throttle WHERE key = ${limits[0].key} OR resets_at < NOW()`;
}

export const THROTTLED = { error: 'Too many attempts. Please wait 15 minutes and try again.' };

// ─── What each audience may see ───────────────────────────────────

function pick<T extends object>(row: T, keys: readonly string[]): Partial<T> {
  return Object.fromEntries(Object.entries(row).filter(([k]) => keys.includes(k))) as Partial<T>;
}
function omit<T extends object>(row: T, keys: readonly string[]): Partial<T> {
  return Object.fromEntries(Object.entries(row).filter(([k]) => !keys.includes(k))) as Partial<T>;
}

/** Nanny profile fields safe for the public website: no PIN, invite token or contact details. */
export const publicNanny = <T extends object>(n: T) => pick(n, [
  'id', 'name', 'location', 'rating', 'bio', 'specialties', 'languages', 'rate', 'image',
  'experience', 'available', 'status',
]);

/** Staff see everything on a nanny except the invite token and PIN, only whether a PIN is set. */
export const staffNanny = <T extends { pin?: string | null }>(n: T) => ({ ...omit(n, ['invite_token', 'pin']), has_pin: !!n.pin });

/** The review token is a credential for the parent's review link, never needed in a portal. */
export const staffBooking = <T extends object>(b: T) => omit(b, ['review_token']);

/** Nannies and partners do not see internal admin notes or the change history. */
export const limitedBooking = <T extends object>(b: T) => omit(b, ['review_token', 'admin_notes', 'change_log']);

/** Parent view of their own booking (after the email check). */
export const parentBooking = <T extends object>(b: T) => pick(b, [
  'id', 'nanny_id', 'nanny_name', 'nanny_image', 'client_name', 'client_email', 'client_phone', 'hotel',
  'date', 'end_date', 'start_time', 'end_time', 'extra_dates', 'extra_times', 'plan', 'children_count',
  'children_ages', 'notes', 'total_price', 'status', 'locale', 'created_at', 'clock_in', 'clock_out',
  'cancelled_at', 'cancellation_reason', 'cancelled_by', 'collected_at',
]);

/** Fields a parent may change on their own booking. */
export const parentUpdate = <T extends object>(body: T) => pick(body, [
  'hotel', 'date', 'end_date', 'start_time', 'end_time', 'children_count', 'children_ages', 'notes',
  'total_price', 'status', 'cancellation_reason',
]);

/** Fields a nanny may change on a booking assigned to them. */
export const nannyUpdate = <T extends object>(body: T) => pick(body, [
  'nanny_id', 'status', 'client_name', 'client_email', 'client_phone', 'hotel', 'date', 'end_date',
  'start_time', 'end_time', 'plan', 'children_count', 'children_ages', 'notes', 'total_price',
  'clock_in', 'clock_out', 'extra_dates', 'extra_times', 'cancellation_reason', 'cancelled_by',
]);

// ─── Links in emails ──────────────────────────────────────────────

/** Base URL for emailed links. Only known hosts are echoed back, so a forged Host cannot redirect a token. */
export function siteBase(req: VercelRequest): string {
  const host = req.headers.host || '';
  if (/^localhost(:\d+)?$/.test(host)) return `http://${host}`;
  if (['callanannycare.vercel.app', 'callanannycare.com', 'www.callanannycare.com'].includes(host)) return `https://${host}`;
  return process.env.SITE_URL || 'https://callanannycare.vercel.app';
}
