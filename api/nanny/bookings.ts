import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getDb, setCors } from '../_db.js';
import { getSession, isStaff, canActAsNanny, deny, staffBooking, limitedBooking } from '../_auth.js';
import type { DbBookingWithNanny } from '@/types';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (setCors(req, res)) return;
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const sql = getDb();
    const session = await getSession(req, sql);
    if (!session) return deny(res, null);
    const { nannyId } = req.query;
    
    if (!nannyId) return res.status(400).json({ error: 'nannyId is required' });
    if (!canActAsNanny(session, nannyId)) return deny(res, session);

    const bookings = await sql`
      SELECT b.*, n.name as nanny_name
      FROM bookings b
      LEFT JOIN nannies n ON b.nanny_id = n.id
      WHERE b.nanny_id = ${nannyId} AND b.deleted_at IS NULL
      ORDER BY b.date DESC, b.start_time DESC
    ` as DbBookingWithNanny[];
    
    return res.status(200).json(bookings.map(isStaff(session) ? staffBooking : limitedBooking));
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Nanny bookings error:', message);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
