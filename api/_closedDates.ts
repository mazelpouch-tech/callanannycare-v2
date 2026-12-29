/**
 * Fully booked dates (YYYY-MM-DD): no new bookings from parents, partners or nannies.
 * Staff can still add one from the admin dashboard. Used by both the API and the website,
 * so to close or reopen a date, only edit this list.
 */
export const CLOSED_DATES: string[] = ['2026-12-31'];

/** First closed date touched by a booking (single day, date range and/or extra dates), or null. */
export function findClosedDate(start?: string | null, end?: string | null, extraDates?: string | null): string | null {
  let extras: string[] = [];
  if (extraDates) {
    try {
      const parsed: unknown = JSON.parse(extraDates);
      if (Array.isArray(parsed)) extras = parsed.map(d => String(d).slice(0, 10));
    } catch { /* ignore malformed JSON */ }
  }
  const from = (start || '').slice(0, 10);
  const to = (end || '').slice(0, 10) || from;
  return CLOSED_DATES.find(d => (!!from && from <= d && d <= to) || extras.includes(d)) ?? null;
}

export function closedDateMessage(date: string, locale?: string | null): string {
  const label = new Date(`${date}T00:00:00Z`).toLocaleDateString(locale === 'fr' ? 'fr-FR' : 'en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });
  return locale === 'fr'
    ? `Nous sommes complets le ${label} et n'acceptons plus de nouvelles réservations pour cette date.`
    : `We are fully booked on ${label} and are not accepting new bookings for this date.`;
}
