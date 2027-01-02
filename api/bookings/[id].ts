import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getDb, setCors, bookingsOverlap, getDateRange } from '../_db.js';
import {
  getSession, isStaff, deny, staffBooking, limitedBooking, parentBooking, parentUpdate, nannyUpdate,
  throttleKeys, isThrottled, recordAttempt, THROTTLED,
} from '../_auth.js';
import { findClosedDate, closedDateMessage } from '../_closedDates.js';
import { changeActor, diffBooking, logEntry } from '../_changeLog.js';
import type { DbBookingWithNanny, BookingStatus, BookingPlan } from '@/types';

interface UpdateBookingBody {
  nanny_id?: number | null;
  status?: BookingStatus;
  client_name?: string;
  client_email?: string;
  client_phone?: string;
  hotel?: string;
  date?: string;
  end_date?: string | null;
  start_time?: string;
  end_time?: string;
  plan?: BookingPlan;
  children_count?: number;
  children_ages?: string;
  notes?: string;
  total_price?: number;
  clock_in?: string | null;
  clock_out?: string | null;
  resend_invoice?: boolean;
  send_reminder?: boolean;
  cancellation_reason?: string;
  cancelled_by?: string;
  collected_by?: string;
  collected_at?: string | null;
  collection_note?: string;
  payment_method?: string;
  restore?: boolean; // Restore a soft-deleted booking
  admin_notes?: string;
  billed_to?: string;
  extra_dates?: string | null;
  extra_times?: string | null;
  sender_info?: string | null;
  skip_conflict_check?: boolean;
  verify_email?: string; // Parent pages: the booking's email, checked on every request
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const sql = getDb();
  const { id } = req.query;
  
  if (setCors(req, res)) return;

  try {
    // ─── Who is calling? Staff, the assigned nanny, or the parent who knows the booking's email ───
    const emailGiven = req.method === 'GET' ? req.query.email
      : req.method === 'PUT' ? (req.body as UpdateBookingBody | undefined)?.verify_email
      : undefined;
    const isParent = typeof emailGiven === 'string' && emailGiven.trim() !== '';
    const session = isParent ? null : await getSession(req, sql);
    const staff = isStaff(session);

    if (isParent) {
      const limits = throttleKeys(req, 'booking', String(id));
      if (await isThrottled(sql, limits)) return res.status(429).json(THROTTLED);
      const owned = await sql`
        SELECT id FROM bookings
        WHERE id = ${id} AND deleted_at IS NULL AND LOWER(TRIM(client_email)) = LOWER(TRIM(${emailGiven}))
      ` as { id: number }[];
      if (owned.length === 0) {
        await recordAttempt(sql, limits);
        return res.status(403).json({ error: 'Email does not match this booking' });
      }
    } else if (!staff) {
      if (!session?.nanny) return deny(res, session);
      const assigned = await sql`
        SELECT id FROM bookings WHERE id = ${id} AND nanny_id = ${session.nanny.id} AND deleted_at IS NULL
      ` as { id: number }[];
      if (assigned.length === 0) return deny(res, session);
    }
    const visible = <T extends object>(b: T) => (staff ? staffBooking(b) : isParent ? parentBooking(b) : limitedBooking(b));

    // Ensure migration columns exist
    await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS admin_notes TEXT DEFAULT ''`;
    await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS billed_to TEXT DEFAULT ''`;
    await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS extra_dates TEXT DEFAULT NULL`;
    await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS extra_times TEXT`;
    await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS sender_info TEXT DEFAULT NULL`;
    await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS change_log JSONB`;

    if (req.method === 'GET') {
      const result = await sql`
        SELECT b.*, n.name as nanny_name, n.image as nanny_image
        FROM bookings b
        LEFT JOIN nannies n ON b.nanny_id = n.id
        WHERE b.id = ${id} AND b.deleted_at IS NULL
      ` as DbBookingWithNanny[];
      if (result.length === 0) return res.status(404).json({ error: 'Booking not found' });

      // Include payment/payout ledger when requested
      if (req.query.include === 'payments') {
        if (!staff) return deny(res, session);
        const payments = await sql`SELECT * FROM booking_payments WHERE booking_id = ${id} ORDER BY created_at ASC`;
        const payouts  = await sql`SELECT * FROM booking_payouts  WHERE booking_id = ${id} ORDER BY created_at ASC`;
        return res.status(200).json({ ...visible(result[0]), payments, payouts });
      }

      return res.status(200).json(visible(result[0]));
    }

    // ─── Payment / Payout ledger actions ────────────────────────────
    if (req.method === 'POST') {
      if (!staff) return deny(res, session);
      const { action, amount, amount_eur, currency, method, received_by, paid_by, note, paymentId, payoutId } = req.body as {
        action: string;
        amount?: number;
        amount_eur?: number;
        currency?: string;
        method?: string;
        received_by?: string;
        paid_by?: string;
        note?: string;
        paymentId?: number;
        payoutId?: number;
      };

      if (action === 'addPayment') {
        if (!amount || amount <= 0) return res.status(400).json({ error: 'Invalid amount' });
        const cur = currency || 'EUR';
        // amount_eur: use provided value for DH payments; for EUR payments fall back to amount itself
        const eurEquiv = amount_eur && amount_eur > 0 ? amount_eur : (cur === 'EUR' ? amount : 0);
        const r = await sql`
          INSERT INTO booking_payments (booking_id, amount, amount_eur, currency, method, received_by, note)
          VALUES (${id}, ${amount}, ${eurEquiv}, ${cur}, ${method || 'cash'}, ${received_by || ''}, ${note || ''})
          RETURNING *
        `;
        return res.status(201).json(r[0]);
      }

      if (action === 'deletePayment') {
        if (!paymentId) return res.status(400).json({ error: 'Missing paymentId' });
        await sql`DELETE FROM booking_payments WHERE id = ${paymentId} AND booking_id = ${id}`;
        return res.status(200).json({ success: true });
      }

      if (action === 'addPayout') {
        if (!amount || amount <= 0) return res.status(400).json({ error: 'Invalid amount' });
        const bookingRows = await sql`SELECT nanny_id FROM bookings WHERE id = ${id}` as { nanny_id: number | null }[];
        const nannyId = bookingRows[0]?.nanny_id ?? null;
        const r = await sql`
          INSERT INTO booking_payouts (booking_id, nanny_id, amount, currency, method, paid_by, note)
          VALUES (${id}, ${nannyId}, ${amount}, ${currency || 'DH'}, ${method || 'cash'}, ${paid_by || ''}, ${note || ''})
          RETURNING *
        `;
        return res.status(201).json(r[0]);
      }

      if (action === 'deletePayout') {
        if (!payoutId) return res.status(400).json({ error: 'Missing payoutId' });
        await sql`DELETE FROM booking_payouts WHERE id = ${payoutId} AND booking_id = ${id}`;
        return res.status(200).json({ success: true });
      }

      return res.status(400).json({ error: 'Invalid action' });
    }
    // ────────────────────────────────────────────────────────────────
    
    if (req.method === 'PUT') {
      const requested = (req.body || {}) as UpdateBookingBody;
      let body: UpdateBookingBody = requested;
      if (isParent) {
        const current = await sql`SELECT status FROM bookings WHERE id = ${id}` as { status: string }[];
        if (current[0]?.status === 'cancelled' || current[0]?.status === 'completed') {
          return res.status(409).json({ error: 'This booking can no longer be changed online.' });
        }
        if (requested.status !== undefined && requested.status !== 'cancelled') return deny(res, session);
        body = parentUpdate(requested);
      } else if (!staff) {
        body = nannyUpdate(requested);
      }
      const { nanny_id, status, client_name, client_email, client_phone, hotel, date, end_date, start_time, end_time, plan, children_count, children_ages, notes, total_price, clock_in, clock_out, resend_invoice, send_reminder, cancellation_reason, collected_by, collected_at, collection_note, payment_method, restore, admin_notes, billed_to, extra_dates, extra_times, sender_info, skip_conflict_check } = body;

      // Restore a soft-deleted booking
      if (restore) {
        const restored = await sql`
          UPDATE bookings SET deleted_at = NULL, deleted_by = '', updated_at = NOW(),
            change_log = COALESCE(change_log, '[]'::jsonb) || ${logEntry(changeActor(session, ''), 'restored')}::jsonb
          WHERE id = ${id} RETURNING *
        ` as DbBookingWithNanny[];
        if (restored.length === 0) return res.status(404).json({ error: 'Booking not found' });
        return res.status(200).json(visible(restored[0]));
      }

      const beforeRows = await sql`SELECT * FROM bookings WHERE id = ${id}` as DbBookingWithNanny[];
      if (beforeRows.length === 0) return res.status(404).json({ error: 'Booking not found' });
      const before = beforeRows[0];
      const actor = changeActor(session, before.client_name);

      // ─── Fully booked dates: a booking can't be moved onto one (already there is fine) ───
      if (!staff && (date || end_date !== undefined || extra_dates !== undefined)) {
        const closedDate = findClosedDate(
          date || before.date,
          end_date !== undefined ? end_date : before.end_date,
          extra_dates !== undefined ? extra_dates : before.extra_dates,
        );
        if (closedDate && !findClosedDate(before.date, before.end_date, before.extra_dates)) {
          return res.status(409).json({ error: closedDateMessage(closedDate, before.locale), code: 'DATE_CLOSED' });
        }
      }

      // ─── Conflict check when nanny/date/time actually changes ────
      if (nanny_id !== undefined || date || end_date !== undefined || start_time || end_time || extra_times !== undefined) {
        const currentRows = await sql`SELECT * FROM bookings WHERE id = ${id}` as DbBookingWithNanny[];
        if (currentRows.length > 0) {
          const cur = currentRows[0];
          const effNannyId = nanny_id !== undefined ? nanny_id : cur.nanny_id;
          const effDate = date || cur.date;
          const effEndDate = end_date !== undefined ? end_date : cur.end_date;
          const effStartTime = start_time || cur.start_time;
          const effEndTime = end_time || cur.end_time;
          const effExtraTimes = extra_times !== undefined ? extra_times : cur.extra_times;

          // Only run conflict check if the schedule actually changed
          const scheduleChanged =
            (nanny_id !== undefined && nanny_id !== cur.nanny_id) ||
            (date && date !== cur.date) ||
            (end_date !== undefined && end_date !== (cur.end_date || null)) ||
            (start_time && start_time !== cur.start_time) ||
            (end_time && end_time !== cur.end_time) ||
            (extra_times !== undefined && (extra_times || null) !== (cur.extra_times || null));

          if (effNannyId && scheduleChanged) {
            const bookingDates = getDateRange(effDate, effEndDate || null);
            // Fetch conflicts one date at a time to avoid ANY() array compatibility issues with Neon driver
            let conflicts: { id: number; date: string; start_time: string; end_time: string; extra_times: string | null; client_name: string }[] = [];
            for (const d of bookingDates) {
              const rows = await sql`
                SELECT id, date, start_time, end_time, extra_times, client_name FROM bookings
                WHERE nanny_id = ${effNannyId} AND id != ${id} AND status != 'cancelled' AND deleted_at IS NULL AND date = ${d}
              ` as { id: number; date: string; start_time: string; end_time: string; extra_times: string | null; client_name: string }[];
              conflicts = conflicts.concat(rows);
            }

            const overlapping = conflicts.filter(
              c => bookingsOverlap({ start_time: effStartTime, end_time: effEndTime, extra_times: effExtraTimes }, c)
            );
            if (overlapping.length > 0 && !skip_conflict_check) {
              return res.status(409).json({
                error: 'Scheduling conflict: this nanny already has a booking at this time.',
                // Other clients' details are for signed-in users only
                ...(isParent ? {} : {
                  conflicts: overlapping.map(c => ({
                    bookingId: c.id, date: c.date, startTime: c.start_time, endTime: c.end_time, clientName: c.client_name,
                  })),
                }),
              });
            }
          }
        }
      }
      // ────────────────────────────────────────────────────────────

      // Normalize all values: convert undefined → null so Neon driver doesn't choke
      const _nanny_id = nanny_id !== undefined ? nanny_id : null;
      const _status = status ?? null;
      const _client_name = client_name ?? null;
      const _client_email = client_email ?? null;
      const _client_phone = client_phone ?? null;
      const _hotel = hotel ?? null;
      const _date = date ?? null;
      const _end_date = end_date !== undefined ? end_date : null;
      const _start_time = start_time ?? null;
      const _end_time = end_time ?? null;
      const _plan = plan ?? null;
      const _children_count = children_count ?? null;
      const _children_ages = children_ages ?? null;
      const _notes = notes ?? null;
      const _total_price = total_price ?? null;
      const _clock_in = clock_in || null;
      const _clock_out = clock_out || null;
      const _cancellation_reason = cancellation_reason || '';
      const _collected_by = collected_by || null;
      const _collected_at = collected_at || null;
      const _collection_note = collection_note || null;
      const _payment_method = payment_method || null;
      const _admin_notes = admin_notes !== undefined ? admin_notes : null;
      const _billed_to = billed_to !== undefined ? billed_to : null;
      const _extra_dates = extra_dates !== undefined ? extra_dates : null;
      const _extra_times = extra_times !== undefined ? extra_times : null;
      const _sender_info = sender_info !== undefined ? sender_info : null;

      const result = await sql`
        UPDATE bookings SET
          nanny_id = COALESCE(${_nanny_id}, nanny_id),
          status = COALESCE(${_status}, status),
          client_name = COALESCE(${_client_name}, client_name),
          client_email = COALESCE(${_client_email}, client_email),
          client_phone = COALESCE(${_client_phone}, client_phone),
          hotel = COALESCE(${_hotel}, hotel),
          date = COALESCE(${_date}, date),
          end_date = COALESCE(${_end_date}, end_date),
          start_time = COALESCE(${_start_time}, start_time),
          end_time = COALESCE(${_end_time}, end_time),
          plan = COALESCE(${_plan}, plan),
          children_count = COALESCE(${_children_count}, children_count),
          children_ages = COALESCE(${_children_ages}, children_ages),
          notes = COALESCE(${_notes}, notes),
          total_price = COALESCE(${_total_price}, total_price),
          clock_in = COALESCE(${_clock_in}, clock_in),
          clock_out = COALESCE(${_clock_out}, clock_out),
          cancelled_at = CASE WHEN ${_status} = 'cancelled' AND (status IS DISTINCT FROM 'cancelled' OR cancelled_at IS NULL) THEN NOW() ELSE cancelled_at END,
          cancellation_reason = CASE WHEN ${_status} = 'cancelled' AND (status IS DISTINCT FROM 'cancelled' OR ${_cancellation_reason} <> '') THEN ${_cancellation_reason} ELSE cancellation_reason END,
          cancelled_by = CASE WHEN ${_status} = 'cancelled' AND status IS DISTINCT FROM 'cancelled' THEN ${actor.role} ELSE cancelled_by END,
          collected_by = COALESCE(${_collected_by}, collected_by),
          collected_at = COALESCE(${_collected_at}, collected_at),
          collection_note = COALESCE(${_collection_note}, collection_note),
          payment_method = COALESCE(${_payment_method}, payment_method),
          admin_notes = COALESCE(${_admin_notes}, admin_notes),
          billed_to = COALESCE(${_billed_to}, billed_to),
          extra_dates = COALESCE(${_extra_dates}, extra_dates),
          extra_times = CASE WHEN ${extra_times !== undefined} THEN ${_extra_times} ELSE extra_times END,
          sender_info = CASE WHEN ${sender_info !== undefined} THEN ${_sender_info} ELSE sender_info END,
          updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      ` as DbBookingWithNanny[];
      if (result.length === 0) return res.status(404).json({ error: 'Booking not found' });

      // ─── Record who changed what ─────────────────────────────────
      try {
        const changes = diffBooking(before, result[0]);
        if (before.nanny_id !== result[0].nanny_id) {
          const names = await sql`
            SELECT id, name FROM nannies WHERE id = ${before.nanny_id} OR id = ${result[0].nanny_id}
          ` as { id: number; name: string }[];
          const nannyName = (nid: number | null) => names.find(n => n.id === nid)?.name || 'Unassigned';
          changes.push({ label: 'Nanny', from: nannyName(before.nanny_id), to: nannyName(result[0].nanny_id) });
        }
        if (changes.length > 0) {
          const cancelledNow = result[0].status === 'cancelled' && before.status !== 'cancelled';
          const logged = await sql`
            UPDATE bookings
            SET change_log = COALESCE(change_log, '[]'::jsonb) || ${logEntry(actor, cancelledNow ? 'cancelled' : 'changed', changes)}::jsonb
            WHERE id = ${id} RETURNING change_log
          ` as Pick<DbBookingWithNanny, 'change_log'>[];
          if (logged[0]) result[0].change_log = logged[0].change_log;
        }
      } catch (logErr: unknown) {
        // The booking itself is already saved, so don't fail the request
        console.error('Booking change log failed:', logErr);
      }

      // Create notification for nanny on status change
      if (status && result[0] && result[0].nanny_id) {
        try {
          const notifMessages = {
            confirmed: { title: 'Booking Confirmed', type: 'booking_confirmed', message: `Your booking with ${result[0].client_name} on ${result[0].date} has been confirmed.` },
            cancelled: { title: 'Booking Cancelled', type: 'booking_cancelled', message: `The booking with ${result[0].client_name} on ${result[0].date} has been cancelled.` },
            completed: { title: 'Booking Completed', type: 'booking_completed', message: `Your booking with ${result[0].client_name} on ${result[0].date} has been marked as completed.` },
          };
          const notif = notifMessages[status as keyof typeof notifMessages];
          if (notif) {
            await sql`
              INSERT INTO nanny_notifications (nanny_id, type, title, message, booking_id)
              VALUES (${result[0].nanny_id}, ${notif.type}, ${notif.title}, ${notif.message}, ${id})
            `;
          }
        } catch (notifError: unknown) {
          console.error('Failed to create notification:', notifError);
        }
      }

      // Send push notifications on status change (best-effort)
      if (status && result[0]) {
        try {
          const { sendPushToUser, sendPushToAllAdmins } = await import('../_pushUtils.js');

          // Fetch nanny name (RETURNING * doesn't include the JOIN)
          let pushNannyName = '';
          if (result[0].nanny_id) {
            try {
              const nr = await sql`SELECT name FROM nannies WHERE id = ${result[0].nanny_id}` as { name: string }[];
              pushNannyName = nr[0]?.name || '';
            } catch { /* ignore */ }
          }

          if (result[0].nanny_id) {
            const pushMessages: Record<string, { title: string; body: string }> = {
              confirmed: { title: 'Booking Confirmed', body: `Booking with ${result[0].client_name} on ${result[0].date} confirmed` },
              cancelled: { title: 'Booking Cancelled', body: `Booking with ${result[0].client_name} on ${result[0].date} was cancelled` },
              completed: { title: 'Booking Completed', body: `Booking with ${result[0].client_name} marked as completed` },
            };
            const pushMsg = pushMessages[status];
            if (pushMsg) {
              await sendPushToUser('nanny', result[0].nanny_id, {
                ...pushMsg,
                url: `/nanny/bookings?booking=${id}`,
                tag: `booking-${status}-${id}`,
              });
            }
          }

          const nannyLabel = pushNannyName ? ` — ${pushNannyName}` : '';
          await sendPushToAllAdmins({
            title: `Booking ${status.charAt(0).toUpperCase() + status.slice(1)}`,
            body: `${result[0].client_name}${nannyLabel} booking is now ${status}`,
            url: `/admin/bookings?booking=${id}`,
            tag: `admin-booking-status-${id}`,
          });
        } catch (pushError: unknown) {
          console.error('Push notification (status) failed:', pushError);
        }
      }

      // ─── Collection notification → push to admin when supervisor marks collected ───
      if (collected_by && collected_at && result[0]) {
        try {
          const { sendPushToAllAdmins: pushCollect } = await import('../_pushUtils.js');
          await pushCollect({
            title: 'Payment Collected',
            body: `${collected_by} collected ${result[0].total_price}€ from ${result[0].client_name} (booking #${id})${payment_method ? ` via ${payment_method}` : ''}`,
            url: '/admin/bookings',
            tag: `collection-${id}`,
          });
        } catch (pushCollectErr: unknown) {
          console.error('Push notification (collection) failed:', pushCollectErr);
        }
      }

      // ─── Nanny confirmed → send parent a confirmation email with nanny profile — DISABLED (parent emails paused) ───
      if (status === 'confirmed' && result[0] && result[0].nanny_id && result[0].client_email) {
        // try {
        //   const nannyProfileRows = await sql`
        //     SELECT name, image, bio, experience, rating, languages, specialties
        //     FROM nannies WHERE id = ${result[0].nanny_id}
        //   ` as { name: string; image: string; bio: string; experience: string; rating: number; languages: string | string[]; specialties: string | string[] }[];
        //
        //   if (nannyProfileRows[0]) {
        //     const np = nannyProfileRows[0];
        //     const parsedLangs = typeof np.languages === 'string' ? JSON.parse(np.languages || '[]') : np.languages;
        //     const parsedSpecs = typeof np.specialties === 'string' ? JSON.parse(np.specialties || '[]') : np.specialties;
        //
        //     const { sendNannyConfirmedEmail } = await import('../_emailTemplates.js');
        //     await sendNannyConfirmedEmail({
        //       bookingId: result[0].id,
        //       clientName: result[0].client_name,
        //       clientEmail: result[0].client_email,
        //       hotel: result[0].hotel || '',
        //       date: result[0].date,
        //       endDate: result[0].end_date || null,
        //       startTime: result[0].start_time,
        //       endTime: result[0].end_time || '',
        //       childrenCount: result[0].children_count || 1,
        //       childrenAges: result[0].children_ages || '',
        //       totalPrice: result[0].total_price || 0,
        //       nannyName: np.name,
        //       nannyImage: np.image || '',
        //       nannyBio: np.bio || '',
        //       nannyExperience: np.experience || '',
        //       nannyRating: np.rating || 5,
        //       nannyLanguages: parsedLangs,
        //       nannySpecialties: parsedSpecs,
        //       locale: result[0].locale || 'en',
        //     });
        //   }
        // } catch (confirmedEmailError: unknown) {
        //   console.error('Nanny confirmed email to parent failed:', confirmedEmailError);
        // }

        // WhatsApp confirmation to parent (automatic — no button click needed)
        const WA_TOKEN_CF = process.env.WHATSAPP_TOKEN;
        const WA_PHONE_ID_CF = process.env.WHATSAPP_PHONE_ID;

        if (WA_TOKEN_CF && WA_PHONE_ID_CF && result[0].client_phone) {
          try {
            let parentPhoneCF = result[0].client_phone.replace(/[\s\-\(\)]/g, '');
            if (parentPhoneCF.startsWith('0')) parentPhoneCF = '212' + parentPhoneCF.slice(1);
            if (!parentPhoneCF.startsWith('+') && !parentPhoneCF.match(/^\d{10,}/)) parentPhoneCF = '+' + parentPhoneCF;
            parentPhoneCF = parentPhoneCF.replace('+', '');

            // Fetch nanny name for the message
            let confirmedNannyName = 'your nanny';
            try {
              const nnRows = await sql`SELECT name FROM nannies WHERE id = ${result[0].nanny_id}` as { name: string }[];
              if (nnRows[0]) confirmedNannyName = nnRows[0].name;
            } catch { /* ignore */ }

            const baseUrl = process.env.SITE_URL || 'https://callanannycare.vercel.app';
            const trackUrl = `${baseUrl}/booking/${result[0].id}`;

            const waConfirmMsg = [
                  '🎉 *Bonne Nouvelle — Nounou Confirmée !*',
                  '🎉 *Great News — Nanny Confirmed!*',
                  '',
                  `Bonjour ${result[0].client_name},`,
                  `Votre nounou *${confirmedNannyName}* a accepté votre réservation !`,
                  '',
                  `Hi ${result[0].client_name},`,
                  `Your nanny *${confirmedNannyName}* has accepted your booking!`,
                  '',
                  `📋 *Réservation / Booking #:* ${result[0].id}`,
                  `📅 *Date :* ${result[0].date}`,
                  `🕐 *Heure / Time :* ${result[0].start_time} - ${result[0].end_time || ''}`,
                  `🏨 *Lieu / Location :* ${result[0].hotel || 'N/A'}`,
                  `👶 *Enfants / Children :* ${result[0].children_count || 1}`,
                  `💰 *Total :* ${result[0].total_price || 0}€ + 20% TVA`,
                  '',
                  `📍 Suivez votre réservation / Track your booking : ${trackUrl}`,
                  '',
                  '_Merci de votre confiance ! / Thank you for choosing us!_',
                  '💕 Call a Nanny — Marrakech',
                ].join('\n');

            await fetch(`https://graph.facebook.com/v18.0/${WA_PHONE_ID_CF}/messages`, {
              method: 'POST',
              headers: { Authorization: `Bearer ${WA_TOKEN_CF}`, 'Content-Type': 'application/json' },
              body: JSON.stringify({ messaging_product: 'whatsapp', to: parentPhoneCF, type: 'text', text: { body: waConfirmMsg } }),
            });
          } catch (waConfirmErr: unknown) {
            console.error('WhatsApp confirmation to parent failed:', waConfirmErr);
          }
        }

        // WhatsApp confirmation to business
        const WA_BIZ_CF = process.env.WHATSAPP_BUSINESS_NUMBER;
        if (WA_TOKEN_CF && WA_PHONE_ID_CF && WA_BIZ_CF) {
          try {
            let bizNannyName = 'Unknown';
            try {
              const nnRows2 = await sql`SELECT name FROM nannies WHERE id = ${result[0].nanny_id}` as { name: string }[];
              if (nnRows2[0]) bizNannyName = nnRows2[0].name;
            } catch { /* ignore */ }

            const waBizConfirm = [
              '✅ *Nounou a confirmé la réservation / Nanny Confirmed Booking*',
              '',
              `📋 *Réservation / Booking #:* ${result[0].id}`,
              `👤 *Parent :* ${result[0].client_name}`,
              `👩‍👧 *Nounou / Nanny :* ${bizNannyName}`,
              `📅 *Date :* ${result[0].date}`,
              `🕐 *Heure / Time :* ${result[0].start_time} - ${result[0].end_time || ''}`,
              `🏨 *Hôtel / Hotel :* ${result[0].hotel || 'N/A'}`,
              `💰 *Montant / Amount :* ${result[0].total_price || 0}€`,
              '',
              '_WhatsApp de confirmation envoyé au parent / Confirmation WhatsApp sent to parent._',
            ].join('\n');

            await fetch(`https://graph.facebook.com/v18.0/${WA_PHONE_ID_CF}/messages`, {
              method: 'POST',
              headers: { Authorization: `Bearer ${WA_TOKEN_CF}`, 'Content-Type': 'application/json' },
              body: JSON.stringify({ messaging_product: 'whatsapp', to: WA_BIZ_CF, type: 'text', text: { body: waBizConfirm } }),
            });
          } catch (waBizConfirmErr: unknown) {
            console.error('WhatsApp confirmation to business failed:', waBizConfirmErr);
          }
        }
      }

      // ─── Cancellation → email to parent + nanny + WhatsApp to business + parent ───
      if (status === 'cancelled' && result[0]) {
        const booking = result[0];
        const bookingDateTime = new Date(`${booking.date}T${(booking.start_time || '09:00').replace('h', ':')}:00`);
        const hoursUntilBooking = (bookingDateTime.getTime() - Date.now()) / 3600000;
        const hasCancellationFee = hoursUntilBooking < 24;

        // 1. Send cancellation email to parent — DISABLED (parent emails paused)
        // if (booking.client_email) {
        //   try {
        //     const { sendCancellationEmail } = await import('../_emailTemplates.js');
        //     await sendCancellationEmail({
        //       bookingId: booking.id,
        //       clientName: booking.client_name,
        //       clientEmail: booking.client_email,
        //       hotel: booking.hotel || '',
        //       date: booking.date,
        //       startTime: booking.start_time,
        //       endTime: booking.end_time || '',
        //       childrenCount: booking.children_count || 1,
        //       totalPrice: booking.total_price || 0,
        //       cancellationReason: cancellation_reason || '',
        //       cancelledBy: actor.role,
        //       hasCancellationFee,
        //       locale: booking.locale || 'en',
        //     });
        //   } catch (cancelEmailErr: unknown) {
        //     console.error('Cancellation email to parent failed:', cancelEmailErr);
        //   }
        // }

        // 2. Send cancellation email to nanny (inline)
        if (booking.nanny_id) {
          try {
            const nannyRowsCancel = await sql`SELECT name, email FROM nannies WHERE id = ${booking.nanny_id}` as { name: string; email: string | null }[];
            if (nannyRowsCancel[0]?.email) {
              const resendModule = await import('resend');
              const ResendClass = resendModule.Resend;
              const apiKey = process.env.RESEND_API_KEY;
              if (apiKey) {
                const resendClient = new ResendClass(apiKey);
                const fromAddr = process.env.RESEND_FROM_EMAIL || 'Call a Nanny <onboarding@resend.dev>';
                await resendClient.emails.send({
                  from: fromAddr,
                  to: nannyRowsCancel[0].email,
                  subject: `Booking Cancelled #${booking.id}`,
                  html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:20px;">
                    <h2 style="color:#ef4444;">Booking Cancelled</h2>
                    <p>Hi ${nannyRowsCancel[0].name},</p>
                    <p>The booking with <strong>${booking.client_name}</strong> on <strong>${booking.date}</strong> (${booking.start_time} - ${booking.end_time || ''}) has been cancelled.</p>
                    ${cancellation_reason ? `<p><strong>Reason:</strong> ${cancellation_reason}</p>` : ''}
                    <p style="color:#666;font-size:13px;">No action required on your end. Your schedule has been updated automatically.</p>
                    <p style="color:#999;font-size:12px;">— Call a Nanny Team</p>
                  </div>`,
                });
              }
            }
          } catch (nannyCancelErr: unknown) {
            console.error('Cancellation email to nanny failed:', nannyCancelErr);
          }
        }

        // 3. WhatsApp cancellation to business
        const WA_TOKEN_C = process.env.WHATSAPP_TOKEN;
        const WA_PHONE_ID_C = process.env.WHATSAPP_PHONE_ID;
        const WA_BIZ_C = process.env.WHATSAPP_BUSINESS_NUMBER;

        if (WA_TOKEN_C && WA_PHONE_ID_C && WA_BIZ_C) {
          try {
            const waCancelBiz = [
              '❌ *Réservation Annulée / Booking Cancelled*',
              '',
              `📋 *Réservation / Booking #:* ${booking.id}`,
              `👤 *Parent :* ${booking.client_name}`,
              `📅 *Date :* ${booking.date}`,
              `🕐 *Heure / Time :* ${booking.start_time} - ${booking.end_time || ''}`,
              `💰 *Montant / Amount :* ${booking.total_price || 0}€`,
              cancellation_reason ? `📝 *Raison / Reason :* ${cancellation_reason}` : '',
              `👤 *Annulé par / Cancelled by :* ${actor.by} (${actor.role})`,
              hasCancellationFee ? '⚠️ *Frais 24h appliqués / 24h fee applies*' : '✅ *Pas de frais (>24h) / No fee (>24h)*',
            ].filter(Boolean).join('\n');

            await fetch(`https://graph.facebook.com/v18.0/${WA_PHONE_ID_C}/messages`, {
              method: 'POST',
              headers: { Authorization: `Bearer ${WA_TOKEN_C}`, 'Content-Type': 'application/json' },
              body: JSON.stringify({ messaging_product: 'whatsapp', to: WA_BIZ_C, type: 'text', text: { body: waCancelBiz } }),
            });
          } catch (waCancelBizErr: unknown) {
            console.error('WhatsApp cancel to business failed:', waCancelBizErr);
          }
        }

        // 4. WhatsApp cancellation to parent
        if (WA_TOKEN_C && WA_PHONE_ID_C && booking.client_phone) {
          try {
            let parentPhoneC = booking.client_phone.replace(/[\s\-\(\)]/g, '');
            if (parentPhoneC.startsWith('0')) parentPhoneC = '212' + parentPhoneC.slice(1);
            if (!parentPhoneC.startsWith('+') && !parentPhoneC.match(/^\d{10,}/)) parentPhoneC = '+' + parentPhoneC;
            parentPhoneC = parentPhoneC.replace('+', '');

            const waCancelParent = [
                  '❌ *Réservation Annulée / Booking Cancelled*',
                  '',
                  `Bonjour ${booking.client_name},`,
                  `Votre réservation #${booking.id} du ${booking.date} a été annulée.`,
                  '',
                  `Hi ${booking.client_name},`,
                  `Your booking #${booking.id} on ${booking.date} has been cancelled.`,
                  cancellation_reason ? `📝 *Raison / Reason :* ${cancellation_reason}` : '',
                  hasCancellationFee ? '⚠️ Des frais d\'annulation peuvent s\'appliquer (annulation <24h). / A cancellation fee may apply (cancelled <24h before service).' : '✅ Aucun frais d\'annulation. / No cancellation fee applies.',
                  '',
                  '💕 Vous pouvez réserver à nouveau sur callanannycare.com / You can rebook anytime at callanannycare.com',
                ].filter(Boolean).join('\n');

            await fetch(`https://graph.facebook.com/v18.0/${WA_PHONE_ID_C}/messages`, {
              method: 'POST',
              headers: { Authorization: `Bearer ${WA_TOKEN_C}`, 'Content-Type': 'application/json' },
              body: JSON.stringify({ messaging_product: 'whatsapp', to: parentPhoneC, type: 'text', text: { body: waCancelParent } }),
            });
          } catch (waCancelParentErr: unknown) {
            console.error('WhatsApp cancel to parent failed:', waCancelParentErr);
          }
        }
      }

      // Send assignment email when nanny_id is changed (nanny reassigned/assigned)
      if (nanny_id !== undefined && nanny_id && result[0]) {
        try {
          const nannyRows = await sql`SELECT name, email FROM nannies WHERE id = ${nanny_id}` as { name: string; email: string | null }[];
          if (nannyRows[0]?.email) {
            const { sendNannyAssignmentEmail } = await import('../_emailTemplates.js');
            await sendNannyAssignmentEmail({
              nannyName: nannyRows[0].name,
              nannyEmail: nannyRows[0].email,
              bookingId: result[0].id,
              clientName: result[0].client_name,
              date: result[0].date,
              endDate: result[0].end_date || null,
              startTime: result[0].start_time,
              endTime: result[0].end_time || '',
              hotel: result[0].hotel || '',
              childrenCount: result[0].children_count || 1,
              totalPrice: result[0].total_price || 0,
            });
          }
        } catch (nannyEmailError: unknown) {
          console.error('Nanny assignment email failed:', nannyEmailError);
        }

        // Push notification to newly assigned nanny
        try {
          const { sendPushToUser } = await import('../_pushUtils.js');
          const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
          const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
          const dateObj = new Date(result[0].date + 'T12:00:00');
          const dayName = days[dateObj.getDay()];
          const dayNum = dateObj.getDate();
          const suffix = dayNum === 1 || dayNum === 21 || dayNum === 31 ? 'st' : dayNum === 2 || dayNum === 22 ? 'nd' : dayNum === 3 || dayNum === 23 ? 'rd' : 'th';
          const monthName = months[dateObj.getMonth()];
          const fmtDate = `${dayName} ${String(dayNum).padStart(2, '0')}${suffix} ${monthName}`;
          await sendPushToUser('nanny', nanny_id, {
            title: 'New Booking Assigned',
            body: `${result[0].client_name} - ${fmtDate}`,
            url: `/nanny/bookings?booking=${result[0].id}`,
            tag: `booking-assigned-${result[0].id}`,
          });
        } catch (pushErr: unknown) {
          console.error('Push (reassign) failed:', pushErr);
        }
      }

      // Handle shift completion on clock_out (nanny checkout)
      if (status === 'completed' && clock_out && result[0]) {
        // Query nanny name for the invoice
        let invoiceNannyName = 'Your Nanny';
        try {
          const nannyRows = await sql`
            SELECT name FROM nannies WHERE id = ${result[0].nanny_id}
          ` as { name: string }[];
          invoiceNannyName = nannyRows[0]?.name || 'Your Nanny';
        } catch { /* ignore */ }

        const clockInTime = result[0].clock_in || clock_out;
        const clockOutTime = clock_out;

        // Calculate hours worked
        let hoursWorked = '0';
        try {
          const diff = new Date(clockOutTime).getTime() - new Date(clockInTime).getTime();
          hoursWorked = Math.max(0, diff / 3600000).toFixed(1);
        } catch { /* ignore */ }

        // Notify business WhatsApp of shift completion
        const WA_TOKEN = process.env.WHATSAPP_TOKEN;
        const WA_PHONE_ID = process.env.WHATSAPP_PHONE_ID;
        const WA_BIZ_NUMBER = process.env.WHATSAPP_BUSINESS_NUMBER;
        if (WA_TOKEN && WA_PHONE_ID && WA_BIZ_NUMBER) {
          try {
            const waBizMsg = [
              '✅ *Service Terminé / Shift Completed*',
              '',
              `📋 *Réservation / Booking #:* ${result[0].id}`,
              `👤 *Parent :* ${result[0].client_name}`,
              `👩‍👧 *Nounou / Nanny :* ${invoiceNannyName}`,
              `📅 *Date :* ${result[0].date}`,
              `⏱ *Heures / Hours :* ${hoursWorked}h`,
              `💰 *Montant / Amount :* ${result[0].total_price || 0}€`,
            ].join('\n');

            await fetch(
              `https://graph.facebook.com/v18.0/${WA_PHONE_ID}/messages`,
              {
                method: 'POST',
                headers: {
                  Authorization: `Bearer ${WA_TOKEN}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  messaging_product: 'whatsapp',
                  to: WA_BIZ_NUMBER,
                  type: 'text',
                  text: { body: waBizMsg },
                }),
              }
            );
          } catch (waBizError: unknown) {
            console.error('WhatsApp business notification failed:', waBizError);
          }
        }

        // Send review link to parent
        const parentPhone = result[0].client_phone;
        try {
          const crypto = await import('crypto');
          const reviewToken = crypto.randomBytes(32).toString('hex');
          await sql`UPDATE bookings SET review_token = ${reviewToken}, review_sent_at = NOW() WHERE id = ${id}`;

          const reviewBaseUrl = process.env.SITE_URL || 'https://callanannycare.vercel.app';
          const reviewUrl = `${reviewBaseUrl}/review/${result[0].id}?token=${reviewToken}`;
          const reviewLocale = result[0].locale || 'en';

          // Email — DISABLED (parent emails paused)
          // if (result[0].client_email) {
          //   try {
          //     const { sendReviewRequestEmail } = await import('../_emailTemplates.js');
          //     await sendReviewRequestEmail({
          //       bookingId: result[0].id,
          //       clientName: result[0].client_name,
          //       clientEmail: result[0].client_email,
          //       date: result[0].date,
          //       nannyName: invoiceNannyName,
          //       reviewUrl,
          //       locale: reviewLocale,
          //     });
          //   } catch (reviewEmailErr: unknown) {
          //     console.error('Review request email failed:', reviewEmailErr);
          //   }
          // }

          // WhatsApp
          if (WA_TOKEN && WA_PHONE_ID && parentPhone) {
            try {
              let reviewPhone = parentPhone.replace(/[\s\-\(\)]/g, '');
              if (reviewPhone.startsWith('0')) reviewPhone = '212' + reviewPhone.slice(1);
              if (!reviewPhone.startsWith('+') && !reviewPhone.match(/^\d{10,}/)) reviewPhone = '+' + reviewPhone;
              reviewPhone = reviewPhone.replace('+', '');

              const waReviewMsg = [
                    '⭐ *Votre avis compte ! / Your Feedback Matters!*',
                    '',
                    `Bonjour ${result[0].client_name},`,
                    `Nous espérons que vous avez apprécié le service de *${invoiceNannyName}*.`,
                    '',
                    `Hi ${result[0].client_name},`,
                    `We hope you enjoyed the service from *${invoiceNannyName}*.`,
                    '',
                    `Pourriez-vous prendre un instant pour laisser un avis ? / Could you take a moment to leave a review?`,
                    `📝 ${reviewUrl}`,
                    '',
                    '_Merci beaucoup ! / Thank you!_',
                    '💕 Call a Nanny',
                  ].join('\n');

              await fetch(`https://graph.facebook.com/v18.0/${WA_PHONE_ID}/messages`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${WA_TOKEN}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ messaging_product: 'whatsapp', to: reviewPhone, type: 'text', text: { body: waReviewMsg } }),
              });
            } catch (waReviewErr: unknown) {
              console.error('WhatsApp review request failed:', waReviewErr);
            }
          }
        } catch (reviewErr: unknown) {
          console.error('Auto-send review link failed:', reviewErr);
        }
      }

      // Resend invoice email on admin request
      if (resend_invoice && result[0] && result[0].client_email && result[0].clock_out) {
        try {
          const nannyRows2 = await sql`
            SELECT name FROM nannies WHERE id = ${result[0].nanny_id}
          ` as { name: string }[];
          const nannyName2 = nannyRows2[0]?.name || 'Your Nanny';

          const { sendInvoiceEmail: resendInvoiceFn } = await import('../_emailTemplates.js');
          await resendInvoiceFn({
            bookingId: result[0].id,
            clientName: result[0].client_name,
            clientEmail: result[0].client_email,
            clientPhone: result[0].client_phone,
            hotel: result[0].hotel,
            date: result[0].date,
            startTime: result[0].start_time,
            endTime: result[0].end_time,
            clockIn: result[0].clock_in || result[0].clock_out,
            clockOut: result[0].clock_out,
            childrenCount: result[0].children_count,
            childrenAges: result[0].children_ages,
            totalPrice: result[0].total_price,
            nannyName: nannyName2,
            locale: result[0].locale || 'en',
            billedTo: result[0].billed_to || '',
            collectedAt: result[0].collected_at,
            extraTimes: result[0].extra_times,
          });
        } catch (resendError: unknown) {
          console.error('Resend invoice email failed:', resendError);
        }
      }

      // Send reminder email to nanny for pending bookings
      if (send_reminder && result[0] && result[0].nanny_id && result[0].status === 'pending') {
        try {
          const nannyRowsR = await sql`SELECT name, email FROM nannies WHERE id = ${result[0].nanny_id}` as { name: string; email: string | null }[];
          if (nannyRowsR[0]?.email) {
            const { sendNannyReminderEmail } = await import('../_emailTemplates.js');
            await sendNannyReminderEmail({
              nannyName: nannyRowsR[0].name,
              nannyEmail: nannyRowsR[0].email,
              bookingId: result[0].id,
              clientName: result[0].client_name,
              date: result[0].date,
              endDate: result[0].end_date || null,
              startTime: result[0].start_time,
              endTime: result[0].end_time || '',
              hotel: result[0].hotel || '',
              childrenCount: result[0].children_count || 1,
              totalPrice: result[0].total_price || 0,
            });
          }
        } catch (reminderError: unknown) {
          console.error('Reminder email failed:', reminderError);
        }
        return res.status(200).json({ ...visible(result[0]), reminded: true });
      }

      return res.status(200).json(visible(result[0]));
    }

    if (req.method === 'DELETE') {
      // The audit trail records the signed-in account, not a name sent by the browser
      const deleted_by = staff ? session.admin.name : session?.nanny?.name;
      await sql`
        UPDATE bookings SET deleted_at = NOW(), deleted_by = ${deleted_by || 'Admin'}, updated_at = NOW(),
          change_log = COALESCE(change_log, '[]'::jsonb) || ${logEntry(changeActor(session, ''), 'deleted')}::jsonb
        WHERE id = ${id}
      `;
      return res.status(200).json({ success: true });
    }
    
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Booking API error:', message, error);
    return res.status(500).json({ error: message });
  }
}
