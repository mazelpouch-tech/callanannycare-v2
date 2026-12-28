import type { VercelRequest, VercelResponse } from '@vercel/node';
import { neon } from '@neondatabase/serverless';

const ALLOWED_ORIGINS = [
  'https://callanannycare.vercel.app',
  'https://callanannycare.com',
  'https://www.callanannycare.com',
];

/** Set CORS headers, restricting to known origins. Returns true if preflight (caller should return). */
export function setCors(req: VercelRequest, res: VercelResponse): boolean {
  const origin = req.headers.origin as string | undefined;
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else if (!origin) {
    // Same-origin requests (no Origin header) — allow
    res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGINS[0]);
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Vary', 'Origin');
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return true;
  }
  return false;
}

export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL environment variable is required');
  return neon(url);
}

// ─── Scheduling Utilities ─────────────────────────────────────────

/** Parse "HHhMM" time format to minutes since midnight. Returns null for unparseable. */
export function parseTimeToMinutes(time: string): number | null {
  if (!time) return null;
  const match = time.match(/^(\d{1,2})h(\d{2})$/i);
  if (!match) return null;
  return parseInt(match[1]) * 60 + parseInt(match[2]);
}

/** Check if two time ranges overlap, handling overnight shifts (e.g. 20h00-02h00) */
export function timesOverlap(
  start1: string, end1: string,
  start2: string, end2: string
): boolean {
  const s1 = parseTimeToMinutes(start1);
  const e1 = parseTimeToMinutes(end1);
  const s2 = parseTimeToMinutes(start2);
  const e2 = parseTimeToMinutes(end2);
  if (s1 === null || e1 === null || s2 === null || e2 === null) return false;

  const overnight1 = e1 <= s1;
  const overnight2 = e2 <= s2;

  if (!overnight1 && !overnight2) {
    return s1 < e2 && s2 < e1;
  }
  if (overnight1 && overnight2) {
    return true;
  }
  // One range crosses midnight: overlap if either segment intersects
  return s1 < e2 || s2 < e1;
}

interface BookingTimes {
  start_time: string;
  end_time?: string | null;
  extra_times?: string | null; // JSON array of extra time blocks
}

/** Every time block of a booking: the main slot plus any extra blocks (split shifts) */
function bookingBlocks(b: BookingTimes): { start: string; end: string }[] {
  const blocks = [{ start: b.start_time, end: b.end_time || '23h59' }];
  if (b.extra_times) {
    try {
      const extras = JSON.parse(b.extra_times) as { start_time?: string; end_time?: string }[];
      for (const et of extras) {
        if (et.start_time && et.end_time) blocks.push({ start: et.start_time, end: et.end_time });
      }
    } catch { /* ignore malformed JSON: only the main block counts */ }
  }
  return blocks;
}

/** Check if two same-day bookings clash in any of their time blocks */
export function bookingsOverlap(a: BookingTimes, b: BookingTimes): boolean {
  const blocksB = bookingBlocks(b);
  return bookingBlocks(a).some(x => blocksB.some(y => timesOverlap(x.start, x.end, y.start, y.end)));
}

/** Generate all date strings (YYYY-MM-DD) in a range. If endDate is null/same, returns [startDate]. */
export function getDateRange(startDate: string, endDate: string | null): string[] {
  if (!endDate || endDate === startDate) return [startDate];
  const dates: string[] = [];
  const start = new Date(startDate + 'T00:00:00');
  const end = new Date(endDate + 'T00:00:00');
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates.length > 0 ? dates : [startDate];
}
