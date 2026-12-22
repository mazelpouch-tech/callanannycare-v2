import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getDb, setCors } from './_db.js';
import { getSession, isStaff, deny } from './_auth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const sql = getDb();

  if (setCors(req, res)) return;

  try {
    // Identity always comes from the session, never from what the browser sends
    const session = await getSession(req, sql);
    const me = isStaff(session)
      ? { type: 'admin', id: session.admin.id, name: session.admin.name }
      : session?.nanny ? { type: 'nanny', id: session.nanny.id, name: session.nanny.name } : null;
    if (!me) return deny(res, session);
    const canUseChannel = (channel: unknown) => me.type === 'admin' || channel === 'group_all' || channel === `dm_${me.id}`;

    // ─── GET: Fetch messages or channel list ───
    if (req.method === 'GET') {
      const { channel } = req.query;
      const readerType = me.type;
      const readerId = me.id;

      if (!channel) {
        return res.status(400).json({ error: 'channel is required' });
      }

      // Return conversation list with unread counts
      if (channel === 'list') {
        const rid = readerId;

        if (readerType === 'admin') {
          // Admin sees all channels
          const channels = await sql`
            WITH last_msgs AS (
              SELECT DISTINCT ON (channel)
                channel, content as last_message, sender_name as last_sender, created_at as last_at
              FROM chat_messages
              ORDER BY channel, created_at DESC
            ),
            unreads AS (
              SELECT cm.channel, COUNT(cm.id) as unread_count
              FROM chat_messages cm
              LEFT JOIN chat_reads cr
                ON cr.channel = cm.channel
                AND cr.reader_type = ${readerType}
                AND cr.reader_id = ${rid}
              WHERE cm.created_at > COALESCE(cr.last_read_at, '1970-01-01'::timestamp)
                AND NOT (cm.sender_type = ${readerType} AND cm.sender_id = ${rid})
              GROUP BY cm.channel
            )
            SELECT lm.*, COALESCE(u.unread_count, 0) as unread_count
            FROM last_msgs lm
            LEFT JOIN unreads u ON u.channel = lm.channel
            ORDER BY lm.last_at DESC
          `;
          return res.status(200).json(channels);
        } else {
          // Nanny sees only group_all and their own dm channel
          const dmChannel = `dm_${readerId}`;
          const channels = await sql`
            WITH my_channels(ch) AS (
              VALUES ('group_all'), (${dmChannel})
            ),
            last_msgs AS (
              SELECT DISTINCT ON (channel)
                channel, content as last_message, sender_name as last_sender, created_at as last_at
              FROM chat_messages
              WHERE channel IN ('group_all', ${dmChannel})
              ORDER BY channel, created_at DESC
            ),
            unreads AS (
              SELECT cm.channel, COUNT(cm.id) as unread_count
              FROM chat_messages cm
              LEFT JOIN chat_reads cr
                ON cr.channel = cm.channel
                AND cr.reader_type = ${readerType}
                AND cr.reader_id = ${rid}
              WHERE cm.channel IN ('group_all', ${dmChannel})
                AND cm.created_at > COALESCE(cr.last_read_at, '1970-01-01'::timestamp)
                AND NOT (cm.sender_type = ${readerType} AND cm.sender_id = ${rid})
              GROUP BY cm.channel
            )
            SELECT mc.ch as channel,
                   lm.last_message, lm.last_sender, lm.last_at,
                   COALESCE(u.unread_count, 0) as unread_count
            FROM my_channels mc
            LEFT JOIN last_msgs lm ON lm.channel = mc.ch
            LEFT JOIN unreads u ON u.channel = mc.ch
            ORDER BY lm.last_at DESC NULLS LAST
          `;
          return res.status(200).json(channels);
        }
      }

      if (!canUseChannel(channel)) return deny(res, session);

      // Fetch messages for a specific channel (latest 50)
      const messages = await sql`
        SELECT * FROM chat_messages
        WHERE channel = ${channel}
        ORDER BY created_at DESC
        LIMIT 50
      `;
      return res.status(200).json((messages as unknown[]).reverse());
    }

    // ─── POST: Send a message ───
    if (req.method === 'POST') {
      const { channel, content } = req.body;
      const { type: senderType, id: senderId, name: senderName } = me;
      if (!channel || !content) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      // Nannies can only post to group_all or their own dm channel
      if (!canUseChannel(channel)) return deny(res, session);

      const result = await sql`
        INSERT INTO chat_messages (channel, sender_type, sender_id, sender_name, content)
        VALUES (${channel}, ${senderType}, ${senderId}, ${senderName || 'Unknown'}, ${content})
        RETURNING *
      `;

      // Auto-update sender's read position
      await sql`
        INSERT INTO chat_reads (channel, reader_type, reader_id, last_read_at)
        VALUES (${channel}, ${senderType}, ${senderId}, NOW())
        ON CONFLICT (channel, reader_type, reader_id)
        DO UPDATE SET last_read_at = NOW()
      `;

      return res.status(201).json(result[0]);
    }

    // ─── PUT: Mark channel as read ───
    if (req.method === 'PUT') {
      const { channel } = req.body;
      const { type: readerType, id: readerId } = me;
      if (!channel) {
        return res.status(400).json({ error: 'Missing required fields' });
      }
      if (!canUseChannel(channel)) return deny(res, session);

      await sql`
        INSERT INTO chat_reads (channel, reader_type, reader_id, last_read_at)
        VALUES (${channel}, ${readerType}, ${readerId}, NOW())
        ON CONFLICT (channel, reader_type, reader_id)
        DO UPDATE SET last_read_at = NOW()
      `;
      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Messages API error:', message);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
