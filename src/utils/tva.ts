/**
 * TVA (VAT) on invoices. Booking prices (`totalPrice`) are stored excluding TVA;
 * it is added only when an invoice is rendered.
 * Keep in sync with the invoice email in api/_emailTemplates.ts.
 */
const TVA_PERCENT = 20;

export const TVA_LABEL = `TVA (${TVA_PERCENT}%)`;
export const TVA_NOTE = `Amounts paid by wire transfer or credit card are subject to ${TVA_PERCENT}% TVA.`;

/** Split an amount excluding TVA into subtotal, TVA and total, rounded to the cent. */
export function withTva(amount: number): { subtotal: number; tva: number; total: number } {
  const cents = Math.round((Number(amount) || 0) * 100);
  const tvaCents = Math.round((cents * TVA_PERCENT) / 100);
  return { subtotal: cents / 100, tva: tvaCents / 100, total: (cents + tvaCents) / 100 };
}

/** Format an amount, showing cents only when there are any: 120 → "120", 52.8 → "52.80". */
export function fmtAmount(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}

/** Subtotal + TVA rows for the printable invoices (uses their .card-row styles). */
export function tvaRowsHtml(amount: number): string {
  const { subtotal, tva } = withTva(amount);
  return `<div class="card-row">
        <span class="card-row-label">Subtotal (excl. TVA)</span>
        <span class="card-row-value">${fmtAmount(subtotal)}&euro;</span>
      </div>
      <div class="card-row">
        <span class="card-row-label">${TVA_LABEL}</span>
        <span class="card-row-value">+${fmtAmount(tva)}&euro;</span>
      </div>`;
}

/** TVA notice shown under the total on the printable invoices. */
export const TVA_NOTE_HTML = `<p style="margin-top:12px;font-size:12px;color:#718096;text-align:center;">${TVA_NOTE}</p>`;

/** Subtotal, TVA, total and notice lines for WhatsApp invoices. */
export function tvaWhatsAppLines(amount: number, toDH: (eur: number) => number, totalLabel = "Total"): string[] {
  const { subtotal, tva, total } = withTva(amount);
  return [
    `Subtotal (excl. TVA): ${fmtAmount(subtotal)}€`,
    `${TVA_LABEL}: ${fmtAmount(tva)}€`,
    `*${totalLabel} (incl. TVA): ${fmtAmount(total)}€ (${toDH(total).toLocaleString()} DH)*`,
    `_${TVA_NOTE}_`,
  ];
}
