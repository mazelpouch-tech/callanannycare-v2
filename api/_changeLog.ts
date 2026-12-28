import type { BookingChange, BookingChangeEntry, DbBooking } from '@/types';
import type { Session } from './_auth.js';

/** Who made a change. Taken from the verified session, never from what the browser sends. */
export type Actor = Pick<BookingChangeEntry, 'by' | 'role'>;

export function changeActor(session: Session | null, clientName: string): Actor {
  if (session?.admin) return { by: session.admin.name, role: 'admin' };
  if (session?.nanny) return { by: session.nanny.name, role: 'nanny' };
  return { by: clientName, role: 'parent' };
}

const TRACKED: [keyof DbBooking, string][] = [
  ['status', 'Status'], ['date', 'Date'], ['end_date', 'End date'], ['extra_dates', 'Extra dates'],
  ['start_time', 'Start'], ['end_time', 'End'], ['extra_times', 'Extra times'],
  ['total_price', 'Price'], ['hotel', 'Hotel'], ['client_name', 'Client'], ['client_email', 'Email'],
  ['client_phone', 'Phone'], ['children_count', 'Children'], ['children_ages', 'Ages'], ['notes', 'Notes'],
];

/** Readable form of a stored value, also used to compare old and new */
function show(field: keyof DbBooking, value: unknown): string {
  if (value === null || value === undefined) return '';
  if ((field === 'extra_times' || field === 'extra_dates') && typeof value === 'string' && value) {
    try {
      const items = JSON.parse(value) as (string | { start_time: string; end_time: string })[];
      return (items || []).map((t) => (typeof t === 'string' ? t : `${t.start_time}–${t.end_time}`)).join(', ');
    } catch { /* not JSON: show as stored */ }
  }
  return String(value).trim();
}

/** Fields that differ between two versions of a booking. The nanny is added by the caller, who knows the names. */
export function diffBooking(before: DbBooking, after: DbBooking): BookingChange[] {
  const changes: BookingChange[] = [];
  for (const [field, label] of TRACKED) {
    const from = show(field, before[field]);
    const to = show(field, after[field]);
    if (from === to) continue;
    // Notes can be long, so only record that they changed
    changes.push(field === 'notes' ? { label } : { label, from, to });
  }
  return changes;
}

/** One log entry as a JSON array, ready to append to bookings.change_log */
export const logEntry = (actor: Actor, action: BookingChangeEntry['action'], changes: BookingChange[] = []): string =>
  JSON.stringify([{ at: new Date().toISOString(), ...actor, action, changes } satisfies BookingChangeEntry]);
