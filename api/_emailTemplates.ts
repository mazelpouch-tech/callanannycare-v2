import { Resend } from 'resend';

// ============================================================
// Server-side bilingual strings for emails
// ============================================================

const strings = {
  en: {
    confirmSubject: 'Booking Confirmation - Call a Nanny',
    invoiceSubject: 'Invoice for Childcare Service - Call a Nanny',
    greeting: 'Dear',
    thankYou: 'Thank you for your booking!',
    bookingRef: 'Booking Reference',
    dateOfService: 'Date of Service',
    timeSlot: 'Time Slot',
    accommodation: 'Accommodation',
    children: 'Children',
    totalPrice: 'Total Price',
    whatNext: 'What happens next?',
    whatNextText: 'A qualified nanny will be assigned to your booking shortly. You will receive updates via WhatsApp or email.',
    contactUs: 'If you have any questions, contact us at',
    trackBooking: 'Track Your Booking',
    trackBookingText: 'Follow the real-time status of your booking — see when your nanny is confirmed, on the way, and more.',
    trackBookingBtn: 'Track My Booking',
    extendBooking: 'Need More Time?',
    extendBookingText: 'You can extend your booking anytime by clicking the button below.',
    extendBookingBtn: 'Extend Booking',
    rebookTitle: 'Book Again?',
    rebookText: 'Loved the experience? Rebook in seconds with your details pre-filled.',
    rebookBtn: 'Book Again',
    paymentCollectedBy: 'Payment Information',
    paymentCollectedByText: 'Please note that payment for your childcare service will be collected by a member of our staff by the end of your stay — not by your hotel or accommodation.',
    invoice: 'INVOICE',
    invoiceGreeting: 'Please find below the invoice for the childcare service provided by Call a Nanny.',
    caregiver: 'Caregiver',
    scheduledTime: 'Scheduled Time',
    actualTime: 'Actual Time',
    hoursWorked: 'Hours Worked',
    rate: 'Rate',
    totalAmount: 'Total Amount',
    subtotalExclTva: 'Subtotal (excl. TVA)',
    tva: 'TVA (20%)',
    plusTva: '+ 20% TVA',
    totalInclTva: 'Total Amount (incl. TVA)',
    tvaNote: 'All amounts are subject to 20% TVA, whatever the payment method.',
    hours: 'hours',
    perHour: '€/hour',
    thankYouService: 'Thank you for choosing Call a Nanny!',
    paymentNote: 'Payment is due upon completion of service.',
    bookingDetails: 'Booking Details',
    billedTo: 'Billed To',
    name: 'Name',
    email: 'Email',
    phone: 'Phone',
    serviceDetails: 'Service Details',
    from: 'From',
    invoiceNumber: 'Invoice Number',
    invoiceDate: 'Invoice Date',
    issuedBy: 'Issued by',
    reminderSubject: 'Booking Reminder - Tomorrow!',
    reminderGreeting: 'Your booking is tomorrow!',
    reminderText: 'Just a friendly reminder that your childcare booking is scheduled for tomorrow. Here are the details:',
    reminderNanny: 'Your Nanny',
    reminderContact: 'Need to make changes? Contact us as soon as possible.',
    reminderSeeYou: 'We look forward to seeing you!',
    // Nanny confirmed
    nannyConfirmedSubject: '🎉 Your Nanny is Confirmed!',
    nannyConfirmedGreeting: 'Great news!',
    nannyConfirmedText: 'Your nanny has accepted your booking and is ready to care for your little ones.',
    nannyProfileLabel: 'Meet Your Nanny',
    nannyExperience: 'Experience',
    nannyLanguages: 'Languages',
    nannySpecialties: 'Specialties',
    nannyRating: 'Rating',
    // Cancellation
    cancellationSubject: 'Booking Cancelled',
    cancellationText: 'Your booking has been cancelled. Here are the details:',
    cancellationReason: 'Reason',
    cancellationFeeNote: 'A cancellation fee may apply as the cancellation was made within 24 hours of your scheduled service.',
    cancellationNoFee: 'No cancellation fee applies — your booking was cancelled more than 24 hours before the scheduled service.',
    cancelledByLabel: 'Cancelled by',
    // Multi-day booking
    multiDaySubject: 'Booking Confirmation - Call a Nanny',
    multiDayThankYou: 'Thank you for your multi-day booking!',
    multiDaySchedule: 'Your Schedule',
    date: 'Date',
    time: 'Time',
    price: 'Price',
    grandTotal: 'Grand Total',
    // Terms & Conditions
    termsTitle: 'General Terms & Conditions',
    termsIntro: 'By confirming this booking, you acknowledge that you have read and accepted our General Terms & Conditions. Here are the key points:',
    termsMinBooking: 'Minimum booking of 3 hours required',
    termsPayment: 'Payment due at end of stay (€10/hr per nanny + 20% TVA, payable in EUR or MAD)',
    termsTaxi: 'Services starting after 7:00 PM include a €10 evening supplement',
    termsCancellation: 'Free cancellation up to 24 hours before service; cancellations within 24 hours will be charged',
    termsReduction: 'Booked hours must be honoured: reducing hours is billed at the original booking unless notified at least 12 hours before the shift',
    termsParental: 'Parents remain fully responsible for their children at all times',
    termsOvertime: 'Time exceeding booked hours is charged at the applicable rate',
    termsViewFull: 'View Full Terms & Conditions',
  },
  fr: {
    confirmSubject: 'Confirmation de Réservation - Call a Nanny',
    invoiceSubject: 'Facture de Service de Garde - Call a Nanny',
    greeting: 'Cher(e)',
    thankYou: 'Merci pour votre réservation !',
    bookingRef: 'Référence de Réservation',
    dateOfService: 'Date du Service',
    timeSlot: 'Créneau Horaire',
    accommodation: 'Hébergement',
    children: 'Enfants',
    totalPrice: 'Prix Total',
    whatNext: 'Et maintenant ?',
    whatNextText: 'Une nounou qualifiée sera assignée à votre réservation sous peu. Vous recevrez des mises à jour par WhatsApp ou email.',
    contactUs: 'Pour toute question, contactez-nous à',
    trackBooking: 'Suivre Votre Réservation',
    trackBookingText: 'Suivez le statut en temps réel de votre réservation — voyez quand votre nounou est confirmée, en chemin, et plus encore.',
    trackBookingBtn: 'Suivre Ma Réservation',
    extendBooking: 'Besoin de Plus de Temps ?',
    extendBookingText: 'Vous pouvez prolonger votre réservation à tout moment en cliquant sur le bouton ci-dessous.',
    extendBookingBtn: 'Prolonger la Réservation',
    rebookTitle: 'Réserver à Nouveau ?',
    rebookText: 'Vous avez aimé l\'expérience ? Réservez à nouveau en quelques secondes avec vos informations pré-remplies.',
    rebookBtn: 'Réserver à Nouveau',
    paymentCollectedBy: 'Informations de Paiement',
    paymentCollectedByText: 'Veuillez noter que le paiement de votre service de garde sera collecté par un membre de notre équipe avant la fin de votre séjour — et non par votre hôtel ou hébergement.',
    invoice: 'FACTURE',
    invoiceGreeting: 'Veuillez trouver ci-dessous la facture pour le service de garde fourni par Call a Nanny.',
    caregiver: 'Garde d\'enfants',
    scheduledTime: 'Horaire Prévu',
    actualTime: 'Horaire Réel',
    hoursWorked: 'Heures Travaillées',
    rate: 'Tarif',
    totalAmount: 'Montant Total',
    subtotalExclTva: 'Sous-total HT',
    tva: 'TVA (20%)',
    plusTva: '+ 20% de TVA',
    totalInclTva: 'Montant Total TTC',
    tvaNote: 'Tous les montants sont soumis à une TVA de 20%, quel que soit le mode de paiement.',
    hours: 'heures',
    perHour: '€/heure',
    thankYouService: 'Merci d\'avoir choisi Call a Nanny !',
    paymentNote: 'Le paiement est dû à la fin du service.',
    bookingDetails: 'Détails de la Réservation',
    billedTo: 'Facturé à',
    name: 'Nom',
    email: 'Email',
    phone: 'Téléphone',
    serviceDetails: 'Détails du Service',
    from: 'De',
    invoiceNumber: 'Numéro de Facture',
    invoiceDate: 'Date de Facture',
    issuedBy: 'Émis par',
    reminderSubject: 'Rappel de Réservation - Demain !',
    reminderGreeting: 'Votre réservation est demain !',
    reminderText: 'Un petit rappel : votre réservation de garde d\'enfants est prévue pour demain. Voici les détails :',
    reminderNanny: 'Votre Nounou',
    reminderContact: 'Besoin de modifications ? Contactez-nous dès que possible.',
    reminderSeeYou: 'Nous avons hâte de vous retrouver !',
    // Nanny confirmed
    nannyConfirmedSubject: '🎉 Votre Nounou est Confirmée !',
    nannyConfirmedGreeting: 'Bonne nouvelle !',
    nannyConfirmedText: 'Votre nounou a accepté votre réservation et est prête à s\'occuper de vos enfants.',
    nannyProfileLabel: 'Votre Nounou',
    nannyExperience: 'Expérience',
    nannyLanguages: 'Langues',
    nannySpecialties: 'Spécialités',
    nannyRating: 'Évaluation',
    // Cancellation
    cancellationSubject: 'Réservation Annulée',
    cancellationText: 'Votre réservation a été annulée. Voici les détails :',
    cancellationReason: 'Raison',
    cancellationFeeNote: 'Des frais d\'annulation peuvent s\'appliquer car l\'annulation a été effectuée moins de 24h avant le service.',
    cancellationNoFee: 'Aucun frais d\'annulation — votre réservation a été annulée plus de 24h avant le service.',
    cancelledByLabel: 'Annulé par',
    // Multi-day booking
    multiDaySubject: 'Confirmation de Réservation - Call a Nanny',
    multiDayThankYou: 'Merci pour votre réservation multi-jours !',
    multiDaySchedule: 'Votre Programme',
    date: 'Date',
    time: 'Horaire',
    price: 'Prix',
    grandTotal: 'Total Général',
    // Terms & Conditions
    termsTitle: 'Conditions Générales',
    termsIntro: 'En confirmant cette réservation, vous reconnaissez avoir lu et accepté nos Conditions Générales. Voici les points essentiels :',
    termsMinBooking: 'Réservation minimum de 3 heures requise',
    termsPayment: 'Paiement dû en fin de séjour (10€/h par nounou + 20% de TVA, payable en EUR ou MAD)',
    termsTaxi: 'Les services commençant après 19h00 incluent un supplément soirée de 10€',
    termsCancellation: 'Annulation gratuite jusqu\'à 24h avant le service ; annulation dans les 24h facturée',
    termsReduction: 'Les heures réservées doivent être honorées : toute réduction d\'heures est facturée sur la réservation initiale, sauf avis au moins 12h avant la prestation',
    termsParental: 'Les parents restent entièrement responsables de leurs enfants à tout moment',
    termsOvertime: 'Le temps dépassant les heures réservées est facturé au tarif applicable',
    termsViewFull: 'Voir les Conditions Générales Complètes',
  },
};

type Locale = 'en' | 'fr';
function t(locale: Locale) { return strings[locale] || strings.en; }

// ============================================================
// Shared HTML helpers
// ============================================================

function emailWrapper(content: string): string {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f5f5f5;font-family:'Helvetica Neue',Arial,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f5f5f5;padding:24px 0;">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
  <!-- Header -->
  <tr>
    <td style="background:#ca3232;padding:32px 40px;text-align:center;">
      <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:700;font-family:Georgia,'Times New Roman',serif;letter-spacing:0.5px;">call a nanny</h1>
      <p style="margin:8px 0 0;color:rgba(255,255,255,0.9);font-size:14px;">Professional Childcare Services · Marrakech</p>
    </td>
  </tr>
  <!-- Body -->
  <tr>
    <td style="padding:40px;">
      ${content}
    </td>
  </tr>
  <!-- Footer -->
  <tr>
    <td style="padding:24px 40px;background-color:#fafafa;border-top:1px solid #f0f0f0;text-align:center;">
      <p style="margin:0;color:#999;font-size:12px;">Call a Nanny · Marrakech, Morocco</p>
      <p style="margin:4px 0 0;color:#999;font-size:12px;">info@callanannycare.com · callanannycare.com</p>
    </td>
  </tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function termsBlock(s: ReturnType<typeof t>, baseUrl: string): string {
  return `
    <!-- Terms & Conditions -->
    <div style="margin:28px 0;padding:20px;background-color:#fefce8;border-radius:12px;border-left:4px solid #eab308;">
      <h3 style="margin:0 0 12px;color:#1a1a1a;font-size:15px;font-weight:600;">📋 ${s.termsTitle}</h3>
      <p style="margin:0 0 12px;color:#666;font-size:13px;line-height:1.5;">${s.termsIntro}</p>
      <ul style="margin:0 0 16px;padding-left:20px;color:#555;font-size:13px;line-height:1.8;">
        <li>${s.termsMinBooking}</li>
        <li>${s.termsPayment}</li>
        <li>${s.termsTaxi}</li>
        <li>${s.termsCancellation}</li>
        <li>${s.termsReduction}</li>
        <li>${s.termsParental}</li>
        <li>${s.termsOvertime}</li>
      </ul>
      <div style="text-align:center;">
        <a href="${baseUrl}/terms" style="display:inline-block;background:#eab308;color:#ffffff;font-size:13px;font-weight:600;text-decoration:none;padding:10px 24px;border-radius:50px;">${s.termsViewFull}</a>
      </div>
    </div>
  `;
}

function row(label: string, value: string): string {
  return `<tr>
    <td style="padding:8px 12px;color:#666;font-size:14px;border-bottom:1px solid #f0f0f0;width:40%;">${label}</td>
    <td style="padding:8px 12px;color:#1a1a1a;font-size:14px;font-weight:500;border-bottom:1px solid #f0f0f0;">${value}</td>
  </tr>`;
}

function sectionTitle(title: string): string {
  return `<h3 style="margin:24px 0 12px;color:#1a1a1a;font-size:16px;font-weight:600;font-family:Georgia,'Times New Roman',serif;">${title}</h3>`;
}

// ============================================================
// Confirmation Email
// ============================================================

export interface ConfirmationEmailData {
  bookingId: number;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  hotel: string;
  date: string;
  startTime: string;
  endTime: string;
  childrenCount: number;
  childrenAges: string;
  totalPrice: number;
  notes: string;
  locale: string;
}

export async function sendConfirmationEmail(data: ConfirmationEmailData): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log('RESEND_API_KEY not configured. Confirmation email skipped.');
    return;
  }

  const resend = new Resend(apiKey);
  const locale: Locale = data.locale === 'fr' ? 'fr' : 'en';
  const s = t(locale);
  const baseUrl = process.env.SITE_URL || 'https://callanannycare.vercel.app';

  const content = `
    <h2 style="margin:0 0 8px;color:#1a1a1a;font-size:22px;font-family:Georgia,'Times New Roman',serif;">${s.greeting} ${data.clientName},</h2>
    <p style="margin:0 0 24px;color:#666;font-size:16px;line-height:1.5;">${s.thankYou}</p>

    ${sectionTitle(s.bookingDetails)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #f0f0f0;border-radius:8px;overflow:hidden;">
      ${row(s.bookingRef, `#${data.bookingId}`)}
      ${row(s.dateOfService, data.date)}
      ${row(s.timeSlot, data.startTime && data.endTime ? `${data.startTime} - ${data.endTime}` : data.startTime)}
      ${row(s.accommodation, data.hotel || 'N/A')}
      ${row(s.children, `${data.childrenCount}`)}
      ${row(s.totalPrice, `<strong style="color:#ca3232;font-size:16px;">${data.totalPrice}€</strong> ${s.plusTva}`)}
    </table>

    <!-- What happens next -->
    <div style="margin:28px 0;padding:20px;background-color:#fdf3f3;border-radius:12px;border-left:4px solid #ca3232;">
      <h3 style="margin:0 0 8px;color:#1a1a1a;font-size:15px;font-weight:600;">${s.whatNext}</h3>
      <p style="margin:0;color:#666;font-size:14px;line-height:1.5;">${s.whatNextText}</p>
    </div>

    <!-- Payment Notice -->
    <div style="margin:28px 0;padding:20px;background-color:#eff6ff;border-radius:12px;border-left:4px solid #3b82f6;">
      <h3 style="margin:0 0 8px;color:#1a1a1a;font-size:15px;font-weight:600;">💳 ${s.paymentCollectedBy}</h3>
      <p style="margin:0;color:#666;font-size:14px;line-height:1.5;">${s.paymentCollectedByText}</p>
    </div>

    <!-- Track Booking CTA -->
    <div style="margin:28px 0;padding:20px;background:#fdf3f3;border-radius:12px;text-align:center;border:1px solid #f6cfcf;">
      <h3 style="margin:0 0 6px;color:#1a1a1a;font-size:15px;font-weight:600;">${s.trackBooking}</h3>
      <p style="margin:0 0 16px;color:#666;font-size:13px;line-height:1.5;">${s.trackBookingText}</p>
      <a href="${baseUrl}/booking/${data.bookingId}" style="display:inline-block;background:#ca3232;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:12px 28px;border-radius:50px;box-shadow:0 2px 8px rgba(202,50,50,0.3);">${s.trackBookingBtn}</a>
    </div>

    <!-- Extend Booking CTA -->
    <div style="margin:28px 0;padding:20px;background-color:#eff6ff;border-radius:12px;text-align:center;">
      <h3 style="margin:0 0 6px;color:#1a1a1a;font-size:15px;font-weight:600;">🕐 ${s.extendBooking}</h3>
      <p style="margin:0 0 16px;color:#666;font-size:13px;line-height:1.5;">${s.extendBookingText}</p>
      <a href="${baseUrl}/extend/${data.bookingId}" style="display:inline-block;background:linear-gradient(135deg,#3b82f6,#6366f1);color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:12px 28px;border-radius:50px;box-shadow:0 2px 8px rgba(59,130,246,0.3);">${s.extendBookingBtn}</a>
    </div>

    <!-- Book Again CTA -->
    <div style="margin:28px 0;padding:20px;background-color:#fdf3f3;border-radius:12px;text-align:center;">
      <h3 style="margin:0 0 6px;color:#1a1a1a;font-size:15px;font-weight:600;">${s.rebookTitle}</h3>
      <p style="margin:0 0 16px;color:#666;font-size:13px;line-height:1.5;">${s.rebookText}</p>
      <a href="${baseUrl}/rebook/${data.bookingId}" style="display:inline-block;background:#ca3232;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:12px 28px;border-radius:50px;box-shadow:0 2px 8px rgba(202,50,50,0.3);">${s.rebookBtn}</a>
    </div>

    ${termsBlock(s, baseUrl)}

    <p style="margin:0;color:#999;font-size:13px;text-align:center;">${s.contactUs} <a href="mailto:info@callanannycare.com" style="color:#ca3232;">info@callanannycare.com</a></p>
  `;

  const fromAddress = process.env.RESEND_FROM_EMAIL || 'Call a Nanny <onboarding@resend.dev>';

  await resend.emails.send({
    from: fromAddress,
    to: data.clientEmail,
    cc: ['info@callanannycare.com'],
    subject: s.confirmSubject,
    html: emailWrapper(content),
  });
}

// ============================================================
// Multi-Day Confirmation Email (consolidated)
// ============================================================

export interface MultiDayConfirmationEmailData {
  bookingIds: number[];
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  hotel: string;
  days: { date: string; startTime: string; endTime: string; price: number }[];
  grandTotal: number;
  locale: string;
}

export async function sendMultiDayConfirmationEmail(data: MultiDayConfirmationEmailData): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log('RESEND_API_KEY not configured. Multi-day confirmation email skipped.');
    return;
  }

  const resend = new Resend(apiKey);
  const locale: Locale = data.locale === 'fr' ? 'fr' : 'en';
  const s = t(locale);
  const baseUrl = process.env.SITE_URL || 'https://callanannycare.vercel.app';

  // Build per-day rows for the schedule table
  const dayRows = data.days.map((d, i) =>
    `<tr>
      <td style="padding:10px 12px;color:#1a1a1a;font-size:14px;border-bottom:1px solid #f0f0f0;">${d.date}</td>
      <td style="padding:10px 12px;color:#1a1a1a;font-size:14px;border-bottom:1px solid #f0f0f0;">${d.startTime} - ${d.endTime}</td>
      <td style="padding:10px 12px;color:#1a1a1a;font-size:14px;border-bottom:1px solid #f0f0f0;text-align:right;">${d.price}€</td>
    </tr>`
  ).join('');

  const content = `
    <h2 style="margin:0 0 8px;color:#1a1a1a;font-size:22px;font-family:Georgia,'Times New Roman',serif;">${s.greeting} ${data.clientName},</h2>
    <p style="margin:0 0 24px;color:#666;font-size:16px;line-height:1.5;">${s.multiDayThankYou}</p>

    ${sectionTitle(s.bookingDetails)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #f0f0f0;border-radius:8px;overflow:hidden;">
      ${row(s.bookingRef, data.bookingIds.map(id => `#${id}`).join(', '))}
      ${row(s.accommodation, data.hotel || 'N/A')}
    </table>

    ${sectionTitle(s.multiDaySchedule)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #f0f0f0;border-radius:8px;overflow:hidden;">
      <tr style="background-color:#fafafa;">
        <th style="padding:10px 12px;color:#666;font-size:13px;text-align:left;border-bottom:1px solid #e0e0e0;font-weight:600;">${s.date}</th>
        <th style="padding:10px 12px;color:#666;font-size:13px;text-align:left;border-bottom:1px solid #e0e0e0;font-weight:600;">${s.time}</th>
        <th style="padding:10px 12px;color:#666;font-size:13px;text-align:right;border-bottom:1px solid #e0e0e0;font-weight:600;">${s.price}</th>
      </tr>
      ${dayRows}
      <tr style="background-color:#fdf3f3;">
        <td colspan="2" style="padding:12px;color:#1a1a1a;font-size:15px;font-weight:700;">${s.grandTotal}</td>
        <td style="padding:12px;color:#ca3232;font-size:18px;font-weight:700;text-align:right;">${data.grandTotal}€<br><span style="color:#666;font-size:12px;font-weight:400;">${s.plusTva}</span></td>
      </tr>
    </table>

    <!-- What happens next -->
    <div style="margin:28px 0;padding:20px;background-color:#fdf3f3;border-radius:12px;border-left:4px solid #ca3232;">
      <h3 style="margin:0 0 8px;color:#1a1a1a;font-size:15px;font-weight:600;">${s.whatNext}</h3>
      <p style="margin:0;color:#666;font-size:14px;line-height:1.5;">${s.whatNextText}</p>
    </div>

    <!-- Payment Notice -->
    <div style="margin:28px 0;padding:20px;background-color:#eff6ff;border-radius:12px;border-left:4px solid #3b82f6;">
      <h3 style="margin:0 0 8px;color:#1a1a1a;font-size:15px;font-weight:600;">💳 ${s.paymentCollectedBy}</h3>
      <p style="margin:0;color:#666;font-size:14px;line-height:1.5;">${s.paymentCollectedByText}</p>
    </div>

    <!-- Track Booking CTA -->
    <div style="margin:28px 0;padding:20px;background:#fdf3f3;border-radius:12px;text-align:center;border:1px solid #f6cfcf;">
      <h3 style="margin:0 0 6px;color:#1a1a1a;font-size:15px;font-weight:600;">${s.trackBooking}</h3>
      <p style="margin:0 0 16px;color:#666;font-size:13px;line-height:1.5;">${s.trackBookingText}</p>
      <a href="${baseUrl}/booking/${data.bookingIds[0]}" style="display:inline-block;background:#ca3232;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:12px 28px;border-radius:50px;box-shadow:0 2px 8px rgba(202,50,50,0.3);">${s.trackBookingBtn}</a>
    </div>

    <!-- Book Again CTA -->
    <div style="margin:28px 0;padding:20px;background-color:#fdf3f3;border-radius:12px;text-align:center;">
      <h3 style="margin:0 0 6px;color:#1a1a1a;font-size:15px;font-weight:600;">${s.rebookTitle}</h3>
      <p style="margin:0 0 16px;color:#666;font-size:13px;line-height:1.5;">${s.rebookText}</p>
      <a href="${baseUrl}/rebook/${data.bookingIds[0]}" style="display:inline-block;background:#ca3232;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:12px 28px;border-radius:50px;box-shadow:0 2px 8px rgba(202,50,50,0.3);">${s.rebookBtn}</a>
    </div>

    ${termsBlock(s, baseUrl)}

    <p style="margin:0;color:#999;font-size:13px;text-align:center;">${s.contactUs} <a href="mailto:info@callanannycare.com" style="color:#ca3232;">info@callanannycare.com</a></p>
  `;

  const fromAddress = process.env.RESEND_FROM_EMAIL || 'Call a Nanny <onboarding@resend.dev>';

  await resend.emails.send({
    from: fromAddress,
    to: data.clientEmail,
    cc: ['info@callanannycare.com'],
    subject: s.multiDaySubject,
    html: emailWrapper(content),
  });
}

// ============================================================
// Invite Email
// ============================================================

export interface InviteEmailData {
  nannyName: string;
  nannyEmail: string;
  inviteLink: string;
}

export async function sendInviteEmail(data: InviteEmailData): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log('RESEND_API_KEY not configured. Invite email skipped.');
    return false;
  }

  const resend = new Resend(apiKey);

  const content = `
    <h2 style="margin:0 0 8px;color:#1a1a1a;font-size:22px;font-family:Georgia,'Times New Roman',serif;">Hello ${data.nannyName},</h2>
    <p style="margin:0 0 24px;color:#666;font-size:16px;line-height:1.5;">You've been invited to join <strong>Call a Nanny</strong> — Marrakech's trusted childcare service!</p>

    <div style="margin:28px 0;padding:20px;background-color:#fdf3f3;border-radius:12px;border-left:4px solid #ca3232;">
      <h3 style="margin:0 0 8px;color:#1a1a1a;font-size:15px;font-weight:600;">What to do next</h3>
      <p style="margin:0;color:#666;font-size:14px;line-height:1.5;">Click the button below to create your profile and set up your login. You'll need to fill in your details and create a PIN code to access the nanny portal.</p>
    </div>

    <!-- CTA Button -->
    <div style="text-align:center;margin:32px 0;">
      <a href="${data.inviteLink}" style="display:inline-block;background:#ca3232;color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;padding:14px 32px;border-radius:50px;box-shadow:0 4px 14px rgba(202,50,50,0.3);">Complete Your Registration</a>
    </div>

    <p style="margin:0 0 4px;color:#999;font-size:13px;text-align:center;">Or copy and paste this link into your browser:</p>
    <p style="margin:0 0 24px;color:#ca3232;font-size:12px;text-align:center;word-break:break-all;">${data.inviteLink}</p>

    <div style="margin:24px 0;padding:16px;background-color:#fafafa;border-radius:8px;text-align:center;">
      <p style="margin:0;color:#999;font-size:13px;">⏳ This invitation link expires in <strong>7 days</strong>.</p>
    </div>

    <p style="margin:0;color:#999;font-size:13px;text-align:center;">If you have any questions, contact us at <a href="mailto:info@callanannycare.com" style="color:#ca3232;">info@callanannycare.com</a></p>
  `;

  const fromAddress = process.env.RESEND_FROM_EMAIL || 'Call a Nanny <onboarding@resend.dev>';

  try {
    await resend.emails.send({
      from: fromAddress,
      to: data.nannyEmail,
      subject: "You're invited to join Call a Nanny!",
      html: emailWrapper(content),
    });
    return true;
  } catch (err) {
    console.error('Failed to send invite email:', err);
    return false;
  }
}

// ============================================================
// Nanny Booking Assignment Email
// ============================================================

export interface NannyAssignmentEmailData {
  nannyName: string;
  nannyEmail: string;
  bookingId: number;
  clientName: string;
  date: string;
  endDate?: string | null;
  startTime: string;
  endTime: string;
  hotel: string;
  childrenCount: number;
  totalPrice: number;
}

export async function sendNannyAssignmentEmail(data: NannyAssignmentEmailData): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log('RESEND_API_KEY not configured. Nanny assignment email skipped.');
    return false;
  }

  const resend = new Resend(apiKey);
  const baseUrl = process.env.SITE_URL || 'https://callanannycare.vercel.app';

  const dateDisplay = data.endDate && data.endDate !== data.date
    ? `${data.date} — ${data.endDate}`
    : data.date;

  const content = `
    <h2 style="margin:0 0 8px;color:#1a1a1a;font-size:22px;font-family:Georgia,'Times New Roman',serif;">Hi ${data.nannyName}! 👋</h2>
    <p style="margin:0 0 24px;color:#666;font-size:16px;line-height:1.5;">You have been assigned a new booking. Here are the details:</p>

    ${sectionTitle('Booking Details')}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #f0f0f0;border-radius:8px;overflow:hidden;">
      ${row('Booking Ref', `#${data.bookingId}`)}
      ${row('Client', data.clientName)}
      ${row('Date', dateDisplay)}
      ${row('Time', `${data.startTime} - ${data.endTime}`)}
      ${row('Location', data.hotel || 'TBD')}
      ${row('Children', `${data.childrenCount}`)}
    </table>

    <!-- CTA Button -->
    <div style="text-align:center;margin:32px 0;">
      <a href="${baseUrl}/nanny" style="display:inline-block;background:#ca3232;color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;padding:14px 32px;border-radius:50px;box-shadow:0 4px 14px rgba(202,50,50,0.3);">View in Nanny Portal</a>
    </div>

    <div style="margin:28px 0;padding:20px;background-color:#fdf3f3;border-radius:12px;border-left:4px solid #ca3232;">
      <h3 style="margin:0 0 8px;color:#1a1a1a;font-size:15px;font-weight:600;">What to do next</h3>
      <p style="margin:0;color:#666;font-size:14px;line-height:1.5;">Log in to the nanny portal to confirm and manage this booking. Make sure to clock in when you arrive!</p>
    </div>

    <p style="margin:0;color:#999;font-size:13px;text-align:center;">If you have any questions, contact us at <a href="mailto:info@callanannycare.com" style="color:#ca3232;">info@callanannycare.com</a></p>
  `;

  const fromAddress = process.env.RESEND_FROM_EMAIL || 'Call a Nanny <onboarding@resend.dev>';

  try {
    await resend.emails.send({
      from: fromAddress,
      to: data.nannyEmail,
      subject: `New Booking Assigned — ${data.clientName} on ${data.date}`,
      html: emailWrapper(content),
    });
    return true;
  } catch (err) {
    console.error('Failed to send nanny assignment email:', err);
    return false;
  }
}

// ============================================================
// Nanny Booking Reminder Email
// ============================================================

export async function sendNannyReminderEmail(data: NannyAssignmentEmailData): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log('RESEND_API_KEY not configured. Reminder email skipped.');
    return false;
  }

  const resend = new Resend(apiKey);
  const baseUrl = process.env.SITE_URL || 'https://callanannycare.vercel.app';

  const dateDisplay = data.endDate && data.endDate !== data.date
    ? `${data.date} — ${data.endDate}`
    : data.date;

  const content = `
    <h2 style="margin:0 0 8px;color:#1a1a1a;font-size:22px;font-family:Georgia,'Times New Roman',serif;">Reminder: Please Confirm ⏰</h2>
    <p style="margin:0 0 24px;color:#666;font-size:16px;line-height:1.5;">Hi ${data.nannyName}, this booking is still awaiting your confirmation. Please take action as soon as possible.</p>

    ${sectionTitle('Booking Details')}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #f0f0f0;border-radius:8px;overflow:hidden;">
      ${row('Booking Ref', `#${data.bookingId}`)}
      ${row('Client', data.clientName)}
      ${row('Date', dateDisplay)}
      ${row('Time', `${data.startTime} - ${data.endTime}`)}
      ${row('Location', data.hotel || 'TBD')}
      ${row('Children', `${data.childrenCount}`)}
    </table>

    <!-- CTA Button -->
    <div style="text-align:center;margin:32px 0;">
      <a href="${baseUrl}/nanny" style="display:inline-block;background:linear-gradient(135deg,#ef4444,#ca3232);color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;padding:14px 32px;border-radius:50px;box-shadow:0 4px 14px rgba(239,68,68,0.3);">Confirm Now in Nanny Portal</a>
    </div>

    <div style="margin:28px 0;padding:20px;background-color:#fef2f2;border-radius:12px;border-left:4px solid #ef4444;">
      <h3 style="margin:0 0 8px;color:#1a1a1a;font-size:15px;font-weight:600;">Action Required</h3>
      <p style="margin:0;color:#666;font-size:14px;line-height:1.5;">Please log in to the nanny portal and confirm or decline this booking. If you cannot take this booking, let us know so we can assign another nanny.</p>
    </div>

    <p style="margin:0;color:#999;font-size:13px;text-align:center;">If you have any questions, contact us at <a href="mailto:info@callanannycare.com" style="color:#ca3232;">info@callanannycare.com</a></p>
  `;

  const fromAddress = process.env.RESEND_FROM_EMAIL || 'Call a Nanny <onboarding@resend.dev>';

  try {
    await resend.emails.send({
      from: fromAddress,
      to: data.nannyEmail,
      subject: `⏰ Reminder: Please Confirm Booking #${data.bookingId} — ${data.clientName}`,
      html: emailWrapper(content),
    });
    return true;
  } catch (err) {
    console.error('Failed to send nanny reminder email:', err);
    return false;
  }
}

// ============================================================
// Admin Registration Invitation Email
// ============================================================

export interface AdminInviteEmailData {
  adminName: string;
  adminEmail: string;
  registrationLink: string;
}

export async function sendAdminInviteEmail(data: AdminInviteEmailData): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log('RESEND_API_KEY not configured. Admin invite email skipped.');
    return false;
  }

  const resend = new Resend(apiKey);

  const content = `
    <h2 style="margin:0 0 8px;color:#1a1a1a;font-size:22px;font-family:Georgia,'Times New Roman',serif;">Welcome, ${data.adminName}!</h2>
    <p style="margin:0 0 24px;color:#666;font-size:16px;line-height:1.5;">You've been invited to join <strong>Call a Nanny</strong> as an administrator.</p>

    <div style="margin:28px 0;padding:20px;background-color:#fdf3f3;border-radius:12px;border-left:4px solid #ca3232;">
      <h3 style="margin:0 0 8px;color:#1a1a1a;font-size:15px;font-weight:600;">Complete Your Registration</h3>
      <p style="margin:0;color:#666;font-size:14px;line-height:1.5;">Click the button below to set your password and activate your admin account. You'll be able to manage bookings, nannies, invoices, and more.</p>
    </div>

    <!-- CTA Button -->
    <div style="text-align:center;margin:32px 0;">
      <a href="${data.registrationLink}" style="display:inline-block;background:#ca3232;color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;padding:14px 32px;border-radius:50px;box-shadow:0 4px 14px rgba(202,50,50,0.3);">Set Your Password</a>
    </div>

    <p style="margin:0 0 4px;color:#999;font-size:13px;text-align:center;">Or copy and paste this link into your browser:</p>
    <p style="margin:0 0 24px;color:#ca3232;font-size:12px;text-align:center;word-break:break-all;">${data.registrationLink}</p>

    <div style="margin:24px 0;padding:16px;background-color:#fafafa;border-radius:8px;text-align:center;">
      <p style="margin:0;color:#999;font-size:13px;">Your login email: <strong style="color:#1a1a1a;">${data.adminEmail}</strong></p>
      <p style="margin:8px 0 0;color:#999;font-size:13px;">⏳ This link expires in <strong>24 hours</strong>.</p>
    </div>

    <p style="margin:0;color:#999;font-size:13px;text-align:center;">If you have any questions, contact us at <a href="mailto:info@callanannycare.com" style="color:#ca3232;">info@callanannycare.com</a></p>
  `;

  const fromAddress = process.env.RESEND_FROM_EMAIL || 'Call a Nanny <onboarding@resend.dev>';

  try {
    await resend.emails.send({
      from: fromAddress,
      to: data.adminEmail,
      subject: "You're invited as Admin - Call a Nanny",
      html: emailWrapper(content),
    });
    return true;
  } catch (err) {
    console.error('Failed to send admin invite email:', err);
    return false;
  }
}

// ============================================================
// Admin Password Reset Email
// ============================================================

export async function sendAdminPasswordResetEmail(data: { adminName: string; adminEmail: string; resetLink: string }): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log('RESEND_API_KEY not configured. Password reset email skipped.');
    return false;
  }

  const content = `
    <h2 style="margin:0 0 8px;color:#1a1a1a;font-size:22px;font-family:Georgia,'Times New Roman',serif;">Reset your password</h2>
    <p style="margin:0 0 24px;color:#666;font-size:16px;line-height:1.5;">Hello ${data.adminName}, we received a request to reset your Call a Nanny admin password.</p>
    <div style="text-align:center;margin:32px 0;">
      <a href="${data.resetLink}" style="display:inline-block;background:#ca3232;color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;padding:14px 32px;border-radius:50px;">Choose a new password</a>
    </div>
    <p style="margin:0;color:#999;font-size:13px;text-align:center;">This link expires in <strong>1 hour</strong>. If you did not ask for it, you can ignore this email.</p>
  `;

  try {
    const { error } = await new Resend(apiKey).emails.send({
      from: process.env.RESEND_FROM_EMAIL || 'Call a Nanny <onboarding@resend.dev>',
      to: data.adminEmail,
      subject: 'Reset your password - Call a Nanny',
      html: emailWrapper(content),
    });
    if (error) console.error('Password reset email rejected:', error.message);
    return !error;
  } catch (err) {
    console.error('Failed to send password reset email:', err);
    return false;
  }
}

// ============================================================
// Invoice Email
// ============================================================

export interface InvoiceEmailData {
  bookingId: number;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  hotel: string;
  date: string;
  startTime: string;
  endTime: string;
  clockIn: string;
  clockOut: string;
  childrenCount: number;
  childrenAges: string;
  totalPrice: number;
  nannyName: string;
  locale: string;
  billedTo?: string;
  collectedAt?: string | Date | null;
  /** extra_times column: JSON array of added time blocks */
  extraTimes?: string | null;
}

/** Added time blocks from the extra_times JSON column (empty when missing or malformed). */
function parseExtraBlocks(json?: string | null): { start_time: string; end_time: string }[] {
  try {
    const blocks = JSON.parse(json || '[]');
    return Array.isArray(blocks) ? blocks.filter((b) => b?.start_time && b?.end_time) : [];
  } catch {
    return [];
  }
}

function formatClockTime(isoString: string): string {
  try {
    const d = new Date(isoString);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  } catch {
    return isoString;
  }
}

function calculateHours(clockIn: string, clockOut: string): string {
  try {
    const diff = new Date(clockOut).getTime() - new Date(clockIn).getTime();
    const hours = Math.max(0, diff / (1000 * 60 * 60));
    return hours.toFixed(1);
  } catch {
    return '0';
  }
}

/** Parse time string ("09h00", "9:00", "14h30") to decimal hours */
function parseTimeToDecimal(t: string): number | null {
  if (!t) return null;
  const hFmt = t.match(/^(\d{1,2})h(\d{2})$/i);
  if (hFmt) return parseInt(hFmt[1]) + parseInt(hFmt[2]) / 60;
  const cFmt = t.match(/^(\d{1,2}):(\d{2})/);
  if (cFmt) return parseInt(cFmt[1]) + parseInt(cFmt[2]) / 60;
  return null;
}

/** Calculate booked hours from start/end time strings */
function calcBookedHoursServer(startTime: string, endTime: string): string {
  const s = parseTimeToDecimal(startTime);
  const e = parseTimeToDecimal(endTime);
  if (s === null || e === null) return '0';
  const hours = e > s ? e - s : (24 - s) + e;
  return hours > 0 ? hours.toFixed(1) : '0';
}

/** TVA added to invoices; prices are stored excluding it. Keep in sync with src/utils/tva.ts. */
const TVA_PERCENT = 20;
/** TVA started on 1 January 2027 (Morocco time). Bookings paid earlier were collected without it. */
const TVA_START = Date.parse('2027-01-01T00:00:00+01:00');

function fmtAmount(cents: number): string {
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);
}

export async function sendInvoiceEmail(data: InvoiceEmailData): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log('RESEND_API_KEY not configured. Invoice email skipped.');
    return;
  }

  const resend = new Resend(apiKey);
  const locale: Locale = data.locale === 'fr' ? 'fr' : 'en';
  const s = t(locale);

  const extraBlocks = parseExtraBlocks(data.extraTimes);

  // Use booked hours for parent-facing invoice; fall back to clock hours if no booked times
  const bookedHours = data.startTime && data.endTime
    ? [{ start_time: data.startTime, end_time: data.endTime }, ...extraBlocks]
        .reduce((sum, b) => sum + Number(calcBookedHoursServer(b.start_time, b.end_time)), 0)
        .toFixed(1)
    : calculateHours(data.clockIn, data.clockOut);

  const subtotalCents = Math.round((Number(data.totalPrice) || 0) * 100);
  const hasTva = !data.collectedAt || new Date(data.collectedAt).getTime() >= TVA_START;
  const tvaCents = hasTva ? Math.round((subtotalCents * TVA_PERCENT) / 100) : 0;

  const invoiceDate = new Date().toLocaleDateString(locale === 'fr' ? 'fr-FR' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const baseUrl = process.env.SITE_URL || 'https://callanannycare.vercel.app';

  const content = `
    <!-- Invoice Badge -->
    <div style="text-align:center;margin-bottom:24px;">
      <span style="display:inline-block;background:#ca3232;color:#fff;font-size:13px;font-weight:700;letter-spacing:2px;padding:6px 20px;border-radius:20px;">${s.invoice}</span>
    </div>

    <!-- From / To Section -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
      <tr>
        <td style="vertical-align:top;width:50%;padding-right:16px;">
          <p style="margin:0 0 4px;color:#999;font-size:11px;text-transform:uppercase;letter-spacing:1px;font-weight:600;">${s.from}</p>
          <p style="margin:0;color:#1a1a1a;font-size:15px;font-weight:700;">Call a Nanny</p>
          <p style="margin:2px 0 0;color:#666;font-size:13px;">Elam Childcare SARL</p>
          <p style="margin:2px 0 0;color:#666;font-size:13px;">RC Marrakech N° 179297</p>
          <p style="margin:2px 0 0;color:#666;font-size:13px;">Marrakech, Morocco</p>
          <p style="margin:2px 0 0;color:#666;font-size:13px;">info@callanannycare.com</p>
          <p style="margin:6px 0 0;color:#999;font-size:11px;">IBAN: MA64 011450000012210003599237</p>
          <p style="margin:2px 0 0;color:#999;font-size:11px;">SWIFT: BMCEMAMC</p>
        </td>
        <td style="vertical-align:top;width:50%;padding-left:16px;">
          <p style="margin:0 0 4px;color:#999;font-size:11px;text-transform:uppercase;letter-spacing:1px;font-weight:600;">${s.billedTo}</p>
          <p style="margin:0;color:#1a1a1a;font-size:15px;font-weight:700;">${data.billedTo || data.clientName}</p>
          ${data.billedTo ? `<p style="margin:4px 0 0;color:#666;font-size:13px;"><strong>Client:</strong> ${data.clientName}</p>` : ''}
          <p style="margin:2px 0 0;color:#666;font-size:13px;">${data.clientEmail}</p>
          ${data.clientPhone ? `<p style="margin:2px 0 0;color:#666;font-size:13px;">${data.clientPhone}</p>` : ''}
          ${data.hotel ? `<p style="margin:2px 0 0;color:#666;font-size:13px;">${data.hotel}</p>` : ''}
        </td>
      </tr>
    </table>

    <!-- Invoice Meta -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #f0f0f0;border-radius:8px;overflow:hidden;margin-bottom:24px;">
      ${row(s.invoiceNumber, `INV-${data.bookingId}`)}
      ${row(s.invoiceDate, invoiceDate)}
    </table>

    <h2 style="margin:0 0 8px;color:#1a1a1a;font-size:22px;font-family:Georgia,'Times New Roman',serif;">${s.greeting} ${data.clientName},</h2>
    <p style="margin:0 0 24px;color:#666;font-size:15px;line-height:1.5;">${s.invoiceGreeting}</p>

    ${sectionTitle(s.serviceDetails)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #f0f0f0;border-radius:8px;overflow:hidden;">
      ${row(s.dateOfService, data.date)}
      ${row(s.caregiver, data.nannyName)}
      ${row(s.scheduledTime, [data.startTime && data.endTime ? `${data.startTime} - ${data.endTime}` : data.startTime, ...extraBlocks.map((b) => `${b.start_time} - ${b.end_time}`)].join('<br>'))}
      ${row(s.hoursWorked, `${bookedHours} ${s.hours}`)}
      ${row(s.children, `${data.childrenCount}`)}
      ${row(s.accommodation, data.hotel || 'N/A')}
      ${hasTva ? row(s.subtotalExclTva, `${fmtAmount(subtotalCents)}€`) + row(s.tva, `${fmtAmount(tvaCents)}€`) : ''}
    </table>

    <!-- Total Amount Box -->
    <div style="margin:24px 0;padding:20px;background-color:#fdf3f3;border-radius:12px;text-align:center;">
      <p style="margin:0 0 4px;color:#666;font-size:13px;text-transform:uppercase;letter-spacing:1px;">${hasTva ? s.totalInclTva : s.totalAmount}</p>
      <p style="margin:0;color:#ca3232;font-size:32px;font-weight:700;">${fmtAmount(subtotalCents + tvaCents)}€</p>
      <p style="margin:8px 0 0;color:#999;font-size:12px;">${s.paymentNote}</p>
      ${hasTva ? `<p style="margin:4px 0 0;color:#666;font-size:12px;">${s.tvaNote}</p>` : ''}
    </div>

    <!-- Book Again CTA -->
    <div style="margin:24px 0;padding:20px;background-color:#fdf3f3;border-radius:12px;text-align:center;">
      <h3 style="margin:0 0 6px;color:#1a1a1a;font-size:15px;font-weight:600;">${s.rebookTitle}</h3>
      <p style="margin:0 0 16px;color:#666;font-size:13px;line-height:1.5;">${s.rebookText}</p>
      <a href="${baseUrl}/rebook/${data.bookingId}" style="display:inline-block;background:#ca3232;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:12px 28px;border-radius:50px;box-shadow:0 2px 8px rgba(202,50,50,0.3);">${s.rebookBtn}</a>
    </div>

    <p style="margin:0 0 4px;color:#999;font-size:12px;text-align:center;font-style:italic;">${s.issuedBy}: Call a Nanny · Elam Childcare SARL · RC Marrakech 179297</p>
    <p style="margin:12px 0 0;color:#999;font-size:13px;text-align:center;">${s.thankYouService}</p>
    <p style="margin:4px 0 0;color:#999;font-size:13px;text-align:center;">${s.contactUs} <a href="mailto:info@callanannycare.com" style="color:#ca3232;">info@callanannycare.com</a></p>
  `;

  const fromAddress = process.env.RESEND_FROM_EMAIL || 'Call a Nanny <onboarding@resend.dev>';

  await resend.emails.send({
    from: fromAddress,
    to: data.clientEmail,
    subject: `${s.invoiceSubject} #${data.bookingId}`,
    html: emailWrapper(content),
  });
}

// ============================================================
// Parent Booking Reminder Email (24h before)
// ============================================================

export interface ParentReminderEmailData {
  bookingId: number;
  clientName: string;
  clientEmail: string;
  date: string;
  startTime: string;
  endTime: string;
  hotel: string;
  childrenCount: number;
  nannyName: string;
  locale: string;
}

export async function sendParentReminderEmail(data: ParentReminderEmailData): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log('RESEND_API_KEY not configured. Parent reminder email skipped.');
    return false;
  }

  const resend = new Resend(apiKey);
  const locale: Locale = data.locale === 'fr' ? 'fr' : 'en';
  const s = t(locale);
  const baseUrl = process.env.SITE_URL || 'https://callanannycare.vercel.app';

  const content = `
    <h2 style="margin:0 0 8px;color:#1a1a1a;font-size:22px;font-family:Georgia,'Times New Roman',serif;">${s.greeting} ${data.clientName},</h2>
    <p style="margin:0 0 24px;color:#666;font-size:16px;line-height:1.5;">${s.reminderText}</p>

    ${sectionTitle(s.bookingDetails)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #f0f0f0;border-radius:8px;overflow:hidden;">
      ${row(s.bookingRef, `#${data.bookingId}`)}
      ${row(s.dateOfService, data.date)}
      ${row(s.timeSlot, data.startTime && data.endTime ? `${data.startTime} - ${data.endTime}` : data.startTime)}
      ${row(s.accommodation, data.hotel || 'N/A')}
      ${row(s.children, `${data.childrenCount}`)}
      ${row(s.reminderNanny, data.nannyName)}
    </table>

    <!-- Track Booking CTA -->
    <div style="margin:28px 0;padding:20px;background:#fdf3f3;border-radius:12px;text-align:center;border:1px solid #f6cfcf;">
      <h3 style="margin:0 0 6px;color:#1a1a1a;font-size:15px;font-weight:600;">${s.trackBooking}</h3>
      <p style="margin:0 0 16px;color:#666;font-size:13px;line-height:1.5;">${s.trackBookingText}</p>
      <a href="${baseUrl}/booking/${data.bookingId}" style="display:inline-block;background:#ca3232;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:12px 28px;border-radius:50px;box-shadow:0 2px 8px rgba(202,50,50,0.3);">${s.trackBookingBtn}</a>
    </div>

    <!-- Extend Booking CTA -->
    <div style="margin:28px 0;padding:20px;background-color:#eff6ff;border-radius:12px;text-align:center;">
      <h3 style="margin:0 0 6px;color:#1a1a1a;font-size:15px;font-weight:600;">🕐 ${s.extendBooking}</h3>
      <p style="margin:0 0 16px;color:#666;font-size:13px;line-height:1.5;">${s.extendBookingText}</p>
      <a href="${baseUrl}/extend/${data.bookingId}" style="display:inline-block;background:linear-gradient(135deg,#3b82f6,#6366f1);color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:12px 28px;border-radius:50px;box-shadow:0 2px 8px rgba(59,130,246,0.3);">${s.extendBookingBtn}</a>
    </div>

    <div style="margin:28px 0;padding:20px;background-color:#fdf3f3;border-radius:12px;border-left:4px solid #ca3232;">
      <h3 style="margin:0 0 8px;color:#1a1a1a;font-size:15px;font-weight:600;">${s.reminderSeeYou}</h3>
      <p style="margin:0;color:#666;font-size:14px;line-height:1.5;">${s.reminderContact}</p>
    </div>

    <p style="margin:0;color:#999;font-size:13px;text-align:center;">${s.contactUs} <a href="mailto:info@callanannycare.com" style="color:#ca3232;">info@callanannycare.com</a></p>
  `;

  const fromAddress = process.env.RESEND_FROM_EMAIL || 'Call a Nanny <onboarding@resend.dev>';

  try {
    await resend.emails.send({
      from: fromAddress,
      to: data.clientEmail,
      subject: `${s.reminderSubject} — ${data.date}`,
      html: emailWrapper(content),
    });
    return true;
  } catch (err) {
    console.error('Failed to send parent reminder email:', err);
    return false;
  }
}

// ============================================================
// Nanny Confirmed Email (sent to parent when nanny accepts)
// ============================================================

export interface NannyConfirmedEmailData {
  bookingId: number;
  clientName: string;
  clientEmail: string;
  hotel: string;
  date: string;
  endDate?: string | null;
  startTime: string;
  endTime: string;
  childrenCount: number;
  childrenAges: string;
  totalPrice: number;
  nannyName: string;
  nannyImage: string;
  nannyBio: string;
  nannyExperience: string;
  nannyRating: number;
  nannyLanguages: string[];
  nannySpecialties: string[];
  locale: string;
}

export async function sendNannyConfirmedEmail(data: NannyConfirmedEmailData): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log('RESEND_API_KEY not configured. Nanny confirmed email skipped.');
    return false;
  }

  const resend = new Resend(apiKey);
  const locale: Locale = data.locale === 'fr' ? 'fr' : 'en';
  const s = t(locale);
  const baseUrl = process.env.SITE_URL || 'https://callanannycare.vercel.app';

  const dateDisplay = data.endDate && data.endDate !== data.date
    ? `${data.date} — ${data.endDate}`
    : data.date;

  const nannyPhoto = data.nannyImage
    ? `<img src="${data.nannyImage}" alt="${data.nannyName}" style="width:80px;height:80px;border-radius:50%;object-fit:cover;border:3px solid #f6cfcf;display:block;margin:0 auto 12px;" />`
    : `<div style="width:80px;height:80px;border-radius:50%;background:#ca3232;display:block;margin:0 auto 12px;text-align:center;line-height:80px;"><span style="color:#fff;font-size:28px;font-weight:700;">${data.nannyName.charAt(0)}</span></div>`;

  const starsCount = Math.min(Math.round(data.nannyRating), 5);
  const starsHtml = Array(starsCount).fill('&#11088;').join('');
  const languagesList = data.nannyLanguages.length > 0 ? data.nannyLanguages.join(' &middot; ') : 'N/A';
  const specialtiesTags = data.nannySpecialties
    .map(sp => `<span style="display:inline-block;background:#fdf3f3;border:1px solid #f6cfcf;color:#a32626;font-size:11px;padding:3px 10px;border-radius:20px;margin:3px 3px 0 0;">${sp}</span>`)
    .join('');

  const content = `
    <!-- Congratulatory banner -->
    <div style="text-align:center;margin-bottom:28px;">
      <div style="font-size:48px;margin-bottom:8px;">&#127881;</div>
      <h2 style="margin:0 0 6px;color:#1a1a1a;font-size:24px;font-family:Georgia,'Times New Roman',serif;">${s.nannyConfirmedGreeting}</h2>
      <p style="margin:0;color:#666;font-size:15px;line-height:1.5;">${s.nannyConfirmedText}</p>
    </div>

    <!-- Nanny Profile Card -->
    ${sectionTitle(s.nannyProfileLabel)}
    <div style="border:1px solid #f6cfcf;border-radius:16px;overflow:hidden;margin-bottom:24px;">
      <div style="background:#fdf3f3;padding:24px;text-align:center;">
        ${nannyPhoto}
        <p style="margin:0;font-size:20px;font-weight:700;color:#1a1a1a;">${data.nannyName}</p>
        <p style="margin:4px 0 8px;color:#ca3232;font-size:14px;">${starsHtml} ${data.nannyRating.toFixed(1)}</p>
        ${data.nannyBio ? `<p style="margin:0;color:#666;font-size:13px;font-style:italic;line-height:1.5;">${data.nannyBio}</p>` : ''}
      </div>
      <div style="padding:16px 20px;background:#fff;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          ${row(s.nannyExperience, data.nannyExperience || 'N/A')}
          ${row(s.nannyLanguages, languagesList)}
          ${row(s.nannyRating, `${data.nannyRating.toFixed(1)} / 5`)}
        </table>
        ${data.nannySpecialties.length > 0 ? `
          <div style="margin-top:12px;">
            <p style="margin:0 0 6px;color:#666;font-size:12px;text-transform:uppercase;letter-spacing:1px;">${s.nannySpecialties}</p>
            <div>${specialtiesTags}</div>
          </div>
        ` : ''}
      </div>
    </div>

    <!-- Booking Details -->
    ${sectionTitle(s.bookingDetails)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #f0f0f0;border-radius:8px;overflow:hidden;">
      ${row(s.bookingRef, `#${data.bookingId}`)}
      ${row(s.dateOfService, dateDisplay)}
      ${row(s.timeSlot, `${data.startTime} - ${data.endTime}`)}
      ${row(s.accommodation, data.hotel || 'N/A')}
      ${row(s.children, `${data.childrenCount}${data.childrenAges ? ' (' + data.childrenAges + ')' : ''}`)}
      ${row(s.totalPrice, `<strong style="color:#ca3232;font-size:16px;">${data.totalPrice}&euro;</strong> ${s.plusTva}`)}
    </table>

    <!-- Track CTA -->
    <div style="margin:28px 0;padding:20px;background:#fdf3f3;border-radius:12px;text-align:center;border:1px solid #f6cfcf;">
      <h3 style="margin:0 0 6px;color:#1a1a1a;font-size:15px;font-weight:600;">${s.trackBooking}</h3>
      <p style="margin:0 0 16px;color:#666;font-size:13px;">${s.trackBookingText}</p>
      <a href="${baseUrl}/booking/${data.bookingId}" style="display:inline-block;background:#ca3232;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:12px 28px;border-radius:50px;box-shadow:0 2px 8px rgba(202,50,50,0.3);">${s.trackBookingBtn}</a>
    </div>

    <!-- Extend + Rebook CTAs -->
    <div style="margin:28px 0;padding:20px;background-color:#eff6ff;border-radius:12px;text-align:center;">
      <h3 style="margin:0 0 6px;color:#1a1a1a;font-size:15px;font-weight:600;">&#128336; ${s.extendBooking}</h3>
      <p style="margin:0 0 16px;color:#666;font-size:13px;line-height:1.5;">${s.extendBookingText}</p>
      <a href="${baseUrl}/extend/${data.bookingId}" style="display:inline-block;background:linear-gradient(135deg,#3b82f6,#6366f1);color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:12px 28px;border-radius:50px;box-shadow:0 2px 8px rgba(59,130,246,0.3);">${s.extendBookingBtn}</a>
    </div>

    <div style="margin:28px 0;padding:20px;background-color:#fdf3f3;border-radius:12px;text-align:center;">
      <h3 style="margin:0 0 6px;color:#1a1a1a;font-size:15px;font-weight:600;">${s.rebookTitle}</h3>
      <p style="margin:0 0 16px;color:#666;font-size:13px;line-height:1.5;">${s.rebookText}</p>
      <a href="${baseUrl}/rebook/${data.bookingId}" style="display:inline-block;background:#ca3232;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:12px 28px;border-radius:50px;box-shadow:0 2px 8px rgba(202,50,50,0.3);">${s.rebookBtn}</a>
    </div>

    <p style="margin:0;color:#999;font-size:13px;text-align:center;">${s.contactUs} <a href="mailto:info@callanannycare.com" style="color:#ca3232;">info@callanannycare.com</a></p>
  `;

  const fromAddress = process.env.RESEND_FROM_EMAIL || 'Call a Nanny <onboarding@resend.dev>';

  try {
    await resend.emails.send({
      from: fromAddress,
      to: data.clientEmail,
      cc: ['info@callanannycare.com'],
      subject: s.nannyConfirmedSubject,
      html: emailWrapper(content),
    });
    return true;
  } catch (err) {
    console.error('Failed to send nanny confirmed email:', err);
    return false;
  }
}

// ============================================================
// Cancellation Email (sent to parent when booking is cancelled)
// ============================================================

export interface CancellationEmailData {
  bookingId: number;
  clientName: string;
  clientEmail: string;
  hotel: string;
  date: string;
  startTime: string;
  endTime: string;
  childrenCount: number;
  totalPrice: number;
  cancellationReason: string;
  cancelledBy: string;
  hasCancellationFee: boolean;
  locale: string;
}

export async function sendCancellationEmail(data: CancellationEmailData): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log('RESEND_API_KEY not configured. Cancellation email skipped.');
    return false;
  }

  const resend = new Resend(apiKey);
  const locale: Locale = data.locale === 'fr' ? 'fr' : 'en';
  const s = t(locale);
  const baseUrl = process.env.SITE_URL || 'https://callanannycare.vercel.app';

  const cancelledByMap: Record<string, Record<string, string>> = {
    en: { admin: 'Call a Nanny Service', nanny: 'Your Nanny', parent: 'You' },
    fr: { admin: 'Service Call a Nanny', nanny: 'Votre Nounou', parent: 'Vous-m\u00eame' },
  };
  const cancelledByDisplay = cancelledByMap[locale]?.[data.cancelledBy] || data.cancelledBy;

  const content = `
    <!-- Cancellation banner -->
    <div style="text-align:center;margin-bottom:24px;">
      <div style="font-size:48px;margin-bottom:8px;">&#10060;</div>
      <h2 style="margin:0 0 6px;color:#1a1a1a;font-size:22px;font-family:Georgia,'Times New Roman',serif;">${s.greeting} ${data.clientName},</h2>
      <p style="margin:0;color:#666;font-size:15px;">${s.cancellationText}</p>
    </div>

    <!-- Booking Details -->
    ${sectionTitle(s.bookingDetails)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #f0f0f0;border-radius:8px;overflow:hidden;">
      ${row(s.bookingRef, `#${data.bookingId}`)}
      ${row(s.dateOfService, data.date)}
      ${row(s.timeSlot, `${data.startTime} - ${data.endTime}`)}
      ${row(s.accommodation, data.hotel || 'N/A')}
      ${row(s.children, `${data.childrenCount}`)}
      ${row(s.totalPrice, `${data.totalPrice}&euro;`)}
      ${data.cancellationReason ? row(s.cancellationReason, data.cancellationReason) : ''}
      ${row(s.cancelledByLabel, cancelledByDisplay)}
    </table>

    <!-- Fee notice -->
    <div style="margin:24px 0;padding:16px 20px;border-radius:12px;border-left:4px solid ${data.hasCancellationFee ? '#ef4444' : '#22c55e'};background:${data.hasCancellationFee ? '#fef2f2' : '#f0fdf4'};">
      <p style="margin:0;color:${data.hasCancellationFee ? '#991b1b' : '#166534'};font-size:14px;line-height:1.5;">
        ${data.hasCancellationFee ? s.cancellationFeeNote : s.cancellationNoFee}
      </p>
    </div>

    <!-- Rebook CTA -->
    <div style="margin:24px 0;padding:20px;background:#fdf3f3;border-radius:12px;text-align:center;">
      <h3 style="margin:0 0 6px;color:#1a1a1a;font-size:15px;font-weight:600;">${s.rebookTitle}</h3>
      <p style="margin:0 0 16px;color:#666;font-size:13px;">${s.rebookText}</p>
      <a href="${baseUrl}/rebook/${data.bookingId}" style="display:inline-block;background:#ca3232;color:#fff;font-size:14px;font-weight:600;text-decoration:none;padding:12px 28px;border-radius:50px;">${s.rebookBtn}</a>
    </div>

    <p style="margin:0;color:#999;font-size:13px;text-align:center;">${s.contactUs} <a href="mailto:info@callanannycare.com" style="color:#ca3232;">info@callanannycare.com</a></p>
  `;

  const fromAddress = process.env.RESEND_FROM_EMAIL || 'Call a Nanny <onboarding@resend.dev>';

  try {
    await resend.emails.send({
      from: fromAddress,
      to: data.clientEmail,
      cc: ['info@callanannycare.com'],
      subject: `${s.cancellationSubject} #${data.bookingId}`,
      html: emailWrapper(content),
    });
    return true;
  } catch (err) {
    console.error('Failed to send cancellation email:', err);
    return false;
  }
}

// ============================================================
// Review Request Email (sent to parent after booking completes)
// ============================================================

export interface ReviewRequestEmailData {
  bookingId: number;
  clientName: string;
  clientEmail: string;
  date: string;
  nannyName: string;
  reviewUrl: string;
  locale: string;
}

export async function sendReviewRequestEmail(data: ReviewRequestEmailData): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log('RESEND_API_KEY not configured. Review request email skipped.');
    return false;
  }

  const resend = new Resend(apiKey);
  const locale: Locale = data.locale === 'fr' ? 'fr' : 'en';

  const subjectText = locale === 'fr'
    ? `Votre avis compte — Réservation #${data.bookingId}`
    : `How was your experience? — Booking #${data.bookingId}`;

  const greeting = locale === 'fr' ? 'Cher(e)' : 'Dear';
  const introText = locale === 'fr'
    ? `Nous espérons que vous avez apprécié le service de <strong>${data.nannyName}</strong> le ${data.date}. Votre avis nous aide à améliorer nos services !`
    : `We hope you enjoyed the service from <strong>${data.nannyName}</strong> on ${data.date}. Your feedback helps us improve!`;
  const ctaText = locale === 'fr' ? 'Laisser un Avis' : 'Leave a Review';
  const thankYouText = locale === 'fr' ? 'Merci beaucoup pour votre confiance !' : 'Thank you so much for trusting us!';
  const onlyMinute = locale === 'fr' ? 'Cela ne prend qu\'une minute !' : 'It only takes a minute!';

  const content = `
    <!-- Star banner -->
    <div style="text-align:center;margin-bottom:24px;">
      <div style="font-size:48px;margin-bottom:8px;">&#11088;</div>
      <h2 style="margin:0 0 6px;color:#1a1a1a;font-size:24px;font-family:Georgia,'Times New Roman',serif;">${locale === 'fr' ? 'Votre Avis Compte !' : 'Your Feedback Matters!'}</h2>
    </div>

    <p style="margin:0 0 8px;color:#1a1a1a;font-size:16px;">${greeting} ${data.clientName},</p>
    <p style="margin:0 0 24px;color:#666;font-size:15px;line-height:1.5;">${introText}</p>

    <!-- CTA Button -->
    <div style="text-align:center;margin:32px 0;">
      <p style="margin:0 0 16px;color:#666;font-size:14px;">${onlyMinute}</p>
      <a href="${data.reviewUrl}" style="display:inline-block;background:#ca3232;color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;padding:14px 36px;border-radius:50px;box-shadow:0 4px 14px rgba(202,50,50,0.3);">⭐ ${ctaText}</a>
    </div>

    <div style="margin:24px 0;padding:16px;background-color:#fdf3f3;border-radius:12px;text-align:center;border:1px solid #f6cfcf;">
      <p style="margin:0;color:#666;font-size:13px;">${thankYouText}</p>
    </div>

    <p style="margin:0;color:#999;font-size:12px;text-align:center;">
      ${locale === 'fr' ? 'Ou copiez ce lien dans votre navigateur :' : 'Or copy and paste this link in your browser:'}
    </p>
    <p style="margin:4px 0 0;color:#ca3232;font-size:11px;text-align:center;word-break:break-all;">${data.reviewUrl}</p>
  `;

  const fromAddress = process.env.RESEND_FROM_EMAIL || 'Call a Nanny <onboarding@resend.dev>';

  try {
    await resend.emails.send({
      from: fromAddress,
      to: data.clientEmail,
      subject: subjectText,
      html: emailWrapper(content),
    });
    return true;
  } catch (err) {
    console.error('Failed to send review request email:', err);
    return false;
  }
}

// ============================================================
// Rate Update Notification Email (sent to super admins when supervisor changes rates)
// ============================================================

export interface RateUpdateNotificationData {
  updatedByName: string;
  updatedByEmail: string;
  newRate: number;
  nannyCount: number;
  adminEmails: string[];
}

export async function sendRateUpdateNotificationEmail(data: RateUpdateNotificationData): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log('RESEND_API_KEY not configured. Rate update notification email skipped.');
    return false;
  }

  if (data.adminEmails.length === 0) return false;

  const resend = new Resend(apiKey);
  const fromAddress = process.env.RESEND_FROM_EMAIL || 'Call a Nanny <onboarding@resend.dev>';

  const content = `
    <div style="text-align:center;margin-bottom:24px;">
      <div style="font-size:48px;margin-bottom:8px;">&#128178;</div>
      <h2 style="margin:0 0 6px;color:#1a1a1a;font-size:22px;font-family:Georgia,'Times New Roman',serif;">Nanny Rate Updated</h2>
      <p style="margin:0;color:#666;font-size:15px;">A supervisor has changed the hourly rate for all nannies.</p>
    </div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #f0f0f0;border-radius:8px;overflow:hidden;margin-bottom:24px;">
      ${row('Updated By', `${data.updatedByName} (${data.updatedByEmail})`)}
      ${row('New Hourly Rate', `<strong style="color:#ca3232;font-size:16px;">${data.newRate} €/hr</strong>`)}
      ${row('Nannies Affected', `${data.nannyCount} nannies`)}
      ${row('Updated At', new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }))}
    </table>

    <div style="margin:24px 0;padding:16px 20px;background-color:#fdf3f3;border-radius:12px;border-left:4px solid #ca3232;">
      <p style="margin:0;color:#a32626;font-size:14px;line-height:1.5;">
        This is an automated notification. If this change was not expected, please review it in the admin dashboard and contact your team.
      </p>
    </div>

    <p style="margin:0;color:#999;font-size:13px;text-align:center;">Call a Nanny &mdash; <a href="mailto:info@callanannycare.com" style="color:#ca3232;">info@callanannycare.com</a></p>
  `;

  try {
    await resend.emails.send({
      from: fromAddress,
      to: data.adminEmails,
      subject: `[Action] Nanny rates updated to ${data.newRate} €/hr by ${data.updatedByName}`,
      html: emailWrapper(content),
    });
    return true;
  } catch (err) {
    console.error('Failed to send rate update notification email:', err);
    return false;
  }
}

// ─── Nanny Deletion Notification Email ────────────────────────────

interface NannyDeletionNotificationData {
  deletedByName: string;
  deletedByEmail: string;
  deletedNannies: { id: number; name: string; email?: string }[];
  adminEmails: string[];
}

export async function sendNannyDeletionNotificationEmail(data: NannyDeletionNotificationData): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log('RESEND_API_KEY not configured. Nanny deletion notification email skipped.');
    return false;
  }

  if (data.adminEmails.length === 0) return false;

  const resend = new Resend(apiKey);
  const fromAddress = process.env.RESEND_FROM_EMAIL || 'Call a Nanny <onboarding@resend.dev>';

  const nannyListHtml = data.deletedNannies.map(n =>
    `<tr><td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;font-size:14px;color:#1a1a1a;">${n.name}</td><td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;font-size:14px;color:#666;">${n.email || 'No email'}</td></tr>`
  ).join('');

  const content = `
    <div style="text-align:center;margin-bottom:24px;">
      <div style="font-size:48px;margin-bottom:8px;">&#128465;</div>
      <h2 style="margin:0 0 6px;color:#1a1a1a;font-size:22px;font-family:Georgia,'Times New Roman',serif;">Nannies Deleted</h2>
      <p style="margin:0;color:#666;font-size:15px;">${data.deletedNannies.length} nann${data.deletedNannies.length !== 1 ? 'ies have' : 'y has'} been removed from the system.</p>
    </div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #f0f0f0;border-radius:8px;overflow:hidden;margin-bottom:24px;">
      ${row('Deleted By', `${data.deletedByName} (${data.deletedByEmail})`)}
      ${row('Count', `${data.deletedNannies.length} nann${data.deletedNannies.length !== 1 ? 'ies' : 'y'}`)}
      ${row('Deleted At', new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }))}
    </table>

    <p style="margin:0 0 8px;color:#1a1a1a;font-size:14px;font-weight:600;">Deleted nannies:</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #f0f0f0;border-radius:8px;overflow:hidden;margin-bottom:24px;">
      <tr style="background:#fafafa;"><th style="padding:8px 12px;text-align:left;font-size:12px;color:#666;text-transform:uppercase;">Name</th><th style="padding:8px 12px;text-align:left;font-size:12px;color:#666;text-transform:uppercase;">Email</th></tr>
      ${nannyListHtml}
    </table>

    <div style="margin:24px 0;padding:16px 20px;background-color:#fef2f2;border-radius:12px;border-left:4px solid #ef4444;">
      <p style="margin:0;color:#991b1b;font-size:14px;line-height:1.5;">
        This action cannot be undone. If this was not expected, please review it in the admin dashboard immediately.
      </p>
    </div>

    <p style="margin:0;color:#999;font-size:13px;text-align:center;">Call a Nanny &mdash; <a href="mailto:info@callanannycare.com" style="color:#ca3232;">info@callanannycare.com</a></p>
  `;

  try {
    await resend.emails.send({
      from: fromAddress,
      to: data.adminEmails,
      subject: `[Alert] ${data.deletedNannies.length} nann${data.deletedNannies.length !== 1 ? 'ies' : 'y'} deleted by ${data.deletedByName}`,
      html: emailWrapper(content),
    });
    return true;
  } catch (err) {
    console.error('Failed to send nanny deletion notification email:', err);
    return false;
  }
}

// ============================================================
// Admin Weekly Payroll Summary Email
// ============================================================

export interface WeeklySummaryEmailData {
  adminEmails: string[];
  periodLabel: string;
  nannySummaries: Array<{
    nannyName: string;
    bookings: Array<{
      id: number;
      date: string;
      clientName: string;
      startTime: string;
      endTime: string;
      hours: number;
      pay: number;
    }>;
    totalHours: number;
    totalPay: number;
  }>;
  grandTotalHours: number;
  grandTotalPay: number;
}

export async function sendWeeklySummaryEmail(data: WeeklySummaryEmailData): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log('RESEND_API_KEY not configured. Weekly summary email skipped.');
    return false;
  }

  const resend = new Resend(apiKey);
  const fromAddress = process.env.RESEND_FROM_EMAIL || 'Call a Nanny <onboarding@resend.dev>';
  const baseUrl = process.env.SITE_URL || 'https://callanannycare.vercel.app';

  // Build per-nanny sections
  const nannySections = data.nannySummaries.map(n => {
    const rows = n.bookings.map(b =>
      `<tr>
        <td style="padding:6px 10px;border-bottom:1px solid #f0f0f0;font-size:12px;color:#1a1a1a;">#${b.id}</td>
        <td style="padding:6px 10px;border-bottom:1px solid #f0f0f0;font-size:12px;color:#1a1a1a;">${b.date}</td>
        <td style="padding:6px 10px;border-bottom:1px solid #f0f0f0;font-size:12px;color:#666;">${b.clientName}</td>
        <td style="padding:6px 10px;border-bottom:1px solid #f0f0f0;font-size:12px;color:#666;">${b.startTime} - ${b.endTime}</td>
        <td style="padding:6px 10px;border-bottom:1px solid #f0f0f0;font-size:12px;color:#1a1a1a;text-align:right;">${b.hours.toFixed(1)}h</td>
        <td style="padding:6px 10px;border-bottom:1px solid #f0f0f0;font-size:12px;color:#1a1a1a;font-weight:600;text-align:right;">${b.pay} DH</td>
      </tr>`
    ).join('');

    return `
      <h3 style="margin:20px 0 8px;color:#1a1a1a;font-size:15px;font-weight:600;">${n.nannyName} — ${n.totalHours.toFixed(1)}h / ${n.totalPay.toLocaleString()} DH</h3>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #f0f0f0;border-radius:8px;overflow:hidden;margin-bottom:16px;">
        <tr style="background:#fafafa;">
          <th style="padding:6px 10px;text-align:left;font-size:10px;color:#666;text-transform:uppercase;">Ref</th>
          <th style="padding:6px 10px;text-align:left;font-size:10px;color:#666;text-transform:uppercase;">Date</th>
          <th style="padding:6px 10px;text-align:left;font-size:10px;color:#666;text-transform:uppercase;">Client</th>
          <th style="padding:6px 10px;text-align:left;font-size:10px;color:#666;text-transform:uppercase;">Time</th>
          <th style="padding:6px 10px;text-align:right;font-size:10px;color:#666;text-transform:uppercase;">Hours</th>
          <th style="padding:6px 10px;text-align:right;font-size:10px;color:#666;text-transform:uppercase;">Pay</th>
        </tr>
        ${rows}
      </table>
    `;
  }).join('');

  const content = `
    <div style="text-align:center;margin-bottom:24px;">
      <h2 style="margin:0 0 6px;color:#1a1a1a;font-size:22px;font-family:Georgia,'Times New Roman',serif;">Weekly Payroll Summary</h2>
      <p style="margin:0;color:#666;font-size:15px;">Here's the payroll recap for the completed pay period.</p>
    </div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #f0f0f0;border-radius:8px;overflow:hidden;margin-bottom:24px;">
      ${row('Period', data.periodLabel)}
      ${row('Nannies', `${data.nannySummaries.length}`)}
      ${row('Total Shifts', `${data.nannySummaries.reduce((s, n) => s + n.bookings.length, 0)}`)}
      ${row('Total Hours', `${data.grandTotalHours.toFixed(1)}h`)}
      ${row('Total Payroll', `${data.grandTotalPay.toLocaleString()} DH`)}
    </table>

    ${data.nannySummaries.length > 0 ? nannySections : '<p style="color:#666;font-size:14px;text-align:center;margin:16px 0;">No completed shifts this period.</p>'}

    <div style="text-align:center;margin:32px 0;">
      <a href="${baseUrl}/admin/nannies" style="display:inline-block;background:linear-gradient(135deg,#ef4444,#ca3232);color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;padding:14px 32px;border-radius:50px;box-shadow:0 4px 14px rgba(239,68,68,0.3);">View Admin Dashboard</a>
    </div>

    <p style="margin:0;color:#999;font-size:13px;text-align:center;">Call a Nanny &mdash; <a href="mailto:info@callanannycare.com" style="color:#ca3232;">info@callanannycare.com</a></p>
  `;

  try {
    await resend.emails.send({
      from: fromAddress,
      to: data.adminEmails,
      subject: `Weekly Payroll Summary — ${data.periodLabel}`,
      html: emailWrapper(content),
    });
    return true;
  } catch (err) {
    console.error('Failed to send weekly summary email:', err);
    return false;
  }
}
