import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getDb, setCors } from '../_db.js';
import { createSession, throttleKeys, isThrottled, recordAttempt, clearAttempts, THROTTLED } from '../_auth.js';
import { verifySecret } from '../_passwords.js';
import type { DbNanny, DbAdminUser } from '@/types';

interface NannyLoginBody {
  email: string;
  pin: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (setCors(req, res)) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const sql = getDb();
    const { email, pin } = req.body as NannyLoginBody;

    if (!email || !pin) {
      return res.status(400).json({ error: 'Email and PIN are required' });
    }

    const limits = throttleKeys(req, 'nanny-login', String(email));
    if (await isThrottled(sql, limits)) return res.status(429).json(THROTTLED);

    const candidates = await sql`
      SELECT id, name, email, pin, image, location, rating, experience, status
      FROM nannies WHERE LOWER(email) = LOWER(${email})
    ` as DbNanny[];

    // Emails are not unique in the table, so the PIN decides between profiles sharing one
    const matches = await Promise.all((candidates.length ? candidates : [null]).map((n) => verifySecret(pin, n?.pin)));
    const nanny = candidates[matches.indexOf(true)];

    if (!nanny) {
      await recordAttempt(sql, limits);
      return res.status(401).json({ error: 'Invalid email or PIN' });
    }

    // Access control: block login for non-active nannies
    if (nanny.status === 'blocked') {
      return res.status(403).json({ error: 'Your account has been suspended. Please contact the admin.' });
    }
    if (nanny.status === 'invited') {
      return res.status(403).json({ error: 'Please complete your registration using your invitation link.' });
    }

    // Check for linked admin account (same email) — enables dual-role access
    let linkedAdmin: { id: number; name: string; email: string; role: string; partnerSlug: string; lastLogin: string | null; loginCount: number } | null = null;
    try {
      const adminResult = await sql`
        SELECT id, name, email, role, partner_slug, last_login, login_count
        FROM admin_users
        WHERE LOWER(email) = LOWER(${email}) AND is_active = true
      ` as DbAdminUser[];
      if (adminResult.length > 0) {
        const a = adminResult[0];
        linkedAdmin = {
          id: a.id,
          name: a.name,
          email: a.email,
          role: a.role,
          partnerSlug: a.partner_slug || '',
          lastLogin: a.last_login,
          loginCount: a.login_count || 0,
        };
      }
    } catch { /* Non-critical — ignore if admin table lookup fails */ }

    await clearAttempts(sql, limits);
    const token = await createSession(req, sql, { nannyId: nanny.id, adminId: linkedAdmin?.id });

    return res.status(200).json({
      success: true,
      token,
      nanny: {
        id: nanny.id,
        name: nanny.name,
        email: nanny.email,
        image: nanny.image,
        location: nanny.location,
        rating: nanny.rating,
        experience: nanny.experience,
        status: nanny.status || 'active',
      },
      ...(linkedAdmin ? { linkedAdmin } : {}),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Nanny login error:', message);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
