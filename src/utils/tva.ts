/**
 * TVA (VAT) on invoices. Booking prices (`totalPrice`) are stored excluding TVA;
 * it is added only when an invoice is rendered, whatever the payment method.
 * Keep in sync with the invoice email in api/_emailTemplates.ts.
 */
const TVA_PERCENT = 20;

/** TVA started on 1 January 2027 (Morocco time). Bookings paid earlier were collected without it. */
const TVA_START = Date.parse("2027-01-01T00:00:00+01:00");

const TVA_NOTE = `All amounts are subject to ${TVA_PERCENT}% TVA, whatever the payment method.`;

interface InvoicedBooking {
  totalPrice: number;
  collectedAt: string | null;
}

/** An amount not invoiced yet (quotes, new bookings): TVA always applies. */
export const quoteAmounts = (amount: number) => invoiceAmounts([{ totalPrice: amount, collectedAt: null }]);

interface InvoiceAmounts {
  subtotal: number;
  tva: number;
  total: number;
  /** False when every booking was paid before TVA started: show no TVA at all. */
  hasTva: boolean;
  tvaLabel: string;
  note: string;
}

const isSubjectToTva = (b: InvoicedBooking) => !b.collectedAt || Date.parse(b.collectedAt) >= TVA_START;

const sumCents = (bookings: InvoicedBooking[]) =>
  bookings.reduce((sum, b) => sum + Math.round((Number(b.totalPrice) || 0) * 100), 0);

/** Subtotal, TVA and total for the bookings on one invoice, rounded to the cent. */
export function invoiceAmounts(bookings: InvoicedBooking[]): InvoiceAmounts {
  const taxable = bookings.filter(isSubjectToTva);
  const cents = sumCents(bookings);
  const taxableCents = sumCents(taxable);
  const tvaCents = Math.round((taxableCents * TVA_PERCENT) / 100);
  const mixed = taxable.length > 0 && taxable.length < bookings.length;
  return {
    subtotal: cents / 100,
    tva: tvaCents / 100,
    total: (cents + tvaCents) / 100,
    hasTva: taxable.length > 0,
    tvaLabel: mixed ? `TVA (${TVA_PERCENT}% of ${fmtAmount(taxableCents / 100)}€)` : `TVA (${TVA_PERCENT}%)`,
    note: mixed ? `${TVA_NOTE} Bookings paid before 1 January 2027 are excluded.` : TVA_NOTE,
  };
}

/** Format an amount, showing cents only when there are any: 120 → "120", 52.8 → "52.80". */
export function fmtAmount(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}

/** "+ 20% TVA" mention for prices shown before the invoice; empty if the booking was paid before TVA started. */
export function tvaMention(collectedAt: string | null, locale: "en" | "fr" = "en"): string {
  if (!isSubjectToTva({ totalPrice: 0, collectedAt })) return "";
  return locale === "fr" ? `+ ${TVA_PERCENT}% de TVA` : `+ ${TVA_PERCENT}% TVA`;
}

/** Price of one or more bookings for client messages, e.g. "100€ + 20% TVA". */
export function priceWithTvaMention(bookings: InvoicedBooking[]): string {
  const { subtotal, hasTva, tvaLabel } = invoiceAmounts(bookings);
  const price = `${fmtAmount(subtotal)}€`;
  if (!hasTva) return price;
  return tvaLabel === `TVA (${TVA_PERCENT}%)` ? `${price} + ${TVA_PERCENT}% TVA` : `${price} + ${tvaLabel}`;
}

/** Subtotal + TVA rows for the printable invoices (uses their .card-row styles). */
export function tvaRowsHtml({ hasTva, subtotal, tva, tvaLabel }: InvoiceAmounts): string {
  if (!hasTva) return "";
  return `<div class="card-row">
        <span class="card-row-label">Subtotal (excl. TVA)</span>
        <span class="card-row-value">${fmtAmount(subtotal)}&euro;</span>
      </div>
      <div class="card-row">
        <span class="card-row-label">${tvaLabel}</span>
        <span class="card-row-value">+${fmtAmount(tva)}&euro;</span>
      </div>`;
}

/** TVA notice shown under the total on the printable invoices. */
export function tvaNoteHtml({ hasTva, note }: InvoiceAmounts): string {
  return hasTva ? `<p style="margin-top:12px;font-size:12px;color:#718096;text-align:center;">${note}</p>` : "";
}

/** Subtotal, TVA, total and notice lines for WhatsApp invoices. */
export function tvaWhatsAppLines(bookings: InvoicedBooking[], toDH: (eur: number) => number, totalLabel = "Total"): string[] {
  const { hasTva, subtotal, tva, total, tvaLabel, note } = invoiceAmounts(bookings);
  const amount = `${fmtAmount(total)}€ (${toDH(total).toLocaleString()} DH)`;
  if (!hasTva) return [`*${totalLabel}: ${amount}*`];
  return [
    `Subtotal (excl. TVA): ${fmtAmount(subtotal)}€`,
    `${tvaLabel}: ${fmtAmount(tva)}€`,
    `*${totalLabel} (incl. TVA): ${amount}*`,
    `_${note}_`,
  ];
}
