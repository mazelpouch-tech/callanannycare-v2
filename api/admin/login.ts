import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getDb, setCors } from '../_db.js';
import crypto from 'crypto';
import type { DbAdminUser, DbNanny } from '@/types';
import {
  createSession, destroySession, getSession, revokeSessions, canManageUsers, deny, siteBase,
  throttleKeys, isThrottled, recordAttempt, clearAttempts, THROTTLED,
} from '../_auth.js';
import { hashSecret, verifySecret } from '../_passwords.js';
import { sendAdminInviteEmail, sendAdminPasswordResetEmail } from '../_emailTemplates.js';
import seedHandler from '../_seed.js';

interface AdminLoginBody {
  action?: string;
  email?: string;
  password?: string;
  name?: string;
  adminId?: number;
  currentPassword?: string;
  newPassword?: string;
  token?: string;
  resetToken?: string;
  isActive?: boolean;
  role?: string;
  partnerSlug?: string;
}

interface AdminIdRow { id: number }
interface AdminIdRoleRow { id: number; role: string }
interface AdminResetRow { id: number; reset_token_expires: string | null }

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (setCors(req, res)) return;

  const sql = getDb();

  try {
    const session = await getSession(req, sql);
    // Super admin accounts can only be changed by a super admin
    const isSuperAdmin = session?.admin?.role === 'super_admin';

    // POST: Admin Login
    if (req.method === 'POST') {
      const { action, email, password, name, adminId, currentPassword, newPassword, resetToken } = (req.body || {}) as AdminLoginBody;

      // --- Seed (DB migrations & data) ---
      if (action === 'seed') {
        if (!isSuperAdmin) return deny(res, session);
        return seedHandler(req, res);
      }

      // --- Logout (any portal) ---
      if (action === 'logout') {
        if (session) await destroySession(sql, session);
        return res.status(200).json({ success: true });
      }

      // --- Login ---
      if (!action || action === 'login') {
        if (!email || !password) {
          return res.status(400).json({ error: 'Email and password are required' });
        }

        const limits = throttleKeys(req, 'admin-login', String(email));
        if (await isThrottled(sql, limits)) return res.status(429).json(THROTTLED);

        const result = await sql`
          SELECT id, name, email, password, role, partner_slug, is_active, last_login, login_count
          FROM admin_users
          WHERE LOWER(email) = LOWER(${email})
        ` as DbAdminUser[];

        const admin = result[0];
        if (!(await verifySecret(password, admin?.password)) || !admin) {
          await recordAttempt(sql, limits);
          return res.status(401).json({ error: 'Invalid credentials' });
        }

        if (!admin.is_active) {
          return res.status(403).json({ error: 'Your account has been deactivated. Contact the super admin.' });
        }
        await clearAttempts(sql, limits);

        // Update login tracking
        await sql`
          UPDATE admin_users SET
            last_login = NOW(),
            login_count = COALESCE(login_count, 0) + 1
          WHERE id = ${admin.id}
        `;

        // Check for linked nanny account (same email) — enables dual-role access
        let linkedNanny: ({ id: number } & Record<string, unknown>) | null = null;
        try {
          const nannyResult = await sql`
            SELECT id, name, email, image, location, rating, experience, bio,
                   specialties, languages, rate, available, status, phone, age
            FROM nannies
            WHERE LOWER(email) = LOWER(${email}) AND status = 'active'
          ` as DbNanny[];
          if (nannyResult.length > 0) {
            const n = nannyResult[0];
            linkedNanny = {
              id: n.id,
              name: n.name,
              email: n.email,
              image: n.image,
              location: n.location,
              rating: n.rating,
              experience: n.experience,
              bio: n.bio,
              specialties: typeof n.specialties === 'string' ? JSON.parse(n.specialties) : n.specialties || [],
              languages: typeof n.languages === 'string' ? JSON.parse(n.languages) : n.languages || [],
              rate: n.rate,
              available: n.available,
              status: n.status,
              phone: n.phone,
              age: n.age,
            };
          }
        } catch { /* Non-critical — ignore if nannies table lookup fails */ }

        const token = await createSession(req, sql, { adminId: admin.id, nannyId: linkedNanny?.id });

        return res.status(200).json({
          success: true,
          token,
          admin: {
            id: admin.id,
            name: admin.name,
            email: admin.email,
            role: admin.role,
            partnerSlug: admin.partner_slug || '',
            lastLogin: admin.last_login,
            loginCount: (admin.login_count || 0) + 1
          },
          ...(linkedNanny ? { linkedNanny } : {}),
        });
      }

      // --- Add Admin User (invite via email) ---
      if (action === 'add_user') {
        if (!canManageUsers(session)) return deny(res, session);
        const { role: newRole, partnerSlug } = (req.body || {}) as AdminLoginBody;
        if (!name || !email) {
          return res.status(400).json({ error: 'Name and email are required' });
        }

        const inviteRole = newRole || 'admin';
        if (!['admin', 'supervisor', 'partner'].includes(inviteRole)) {
          return res.status(400).json({ error: 'Invalid role' });
        }
        if (inviteRole === 'partner' && !partnerSlug) {
          return res.status(400).json({ error: 'A partner must be selected for partner accounts' });
        }

        const existing = await sql`SELECT id FROM admin_users WHERE LOWER(email) = LOWER(${email})` as AdminIdRow[];
        if (existing.length > 0) {
          return res.status(409).json({ error: 'An admin with this email already exists' });
        }

        // Generate a random temp password (admin will set their own via registration link)
        const tempPassword = crypto.randomBytes(16).toString('hex');
        // Generate registration token (24h expiry)
        const registrationToken = crypto.randomBytes(32).toString('hex');
        const tokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

        const created = await sql`
          INSERT INTO admin_users (name, email, password, role, partner_slug, is_active, reset_token, reset_token_expires)
          VALUES (${name}, ${email}, ${await hashSecret(tempPassword)}, ${inviteRole}, ${inviteRole === 'partner' ? (partnerSlug || '') : ''}, false, ${registrationToken}, ${tokenExpires.toISOString()})
          RETURNING id, name, email, role, partner_slug, is_active, created_at
        ` as DbAdminUser[];

        // Send registration email
        const registrationLink = `${siteBase(req)}/admin/login?register=${registrationToken}`;

        let emailSent = false;
        try {
          emailSent = await sendAdminInviteEmail({
            adminName: name,
            adminEmail: email,
            registrationLink,
          });
        } catch (err) {
          console.error('Failed to send admin invite email:', err);
        }

        return res.status(201).json({
          success: true,
          emailSent,
          admin: {
            id: created[0].id,
            name: created[0].name,
            email: created[0].email,
            role: created[0].role,
            partnerSlug: created[0].partner_slug || '',
            isActive: created[0].is_active,
            createdAt: created[0].created_at
          }
        });
      }

      // --- Change Password ---
      if (action === 'change_password') {
        if (!session?.admin || session.admin.id !== Number(adminId)) return deny(res, session);
        if (!adminId || !currentPassword || !newPassword) {
          return res.status(400).json({ error: 'Admin ID, current password, and new password are required' });
        }

        if (newPassword.length < 6) {
          return res.status(400).json({ error: 'New password must be at least 6 characters' });
        }

        const admin = await sql`SELECT id, password FROM admin_users WHERE id = ${adminId}` as DbAdminUser[];
        if (admin.length === 0) {
          return res.status(404).json({ error: 'Admin not found' });
        }

        if (!(await verifySecret(currentPassword, admin[0].password))) {
          return res.status(400).json({ error: 'Current password is incorrect' });
        }

        await sql`
          UPDATE admin_users SET password = ${await hashSecret(newPassword)}, updated_at = NOW()
          WHERE id = ${adminId}
        `;
        await revokeSessions(sql, { adminId: Number(adminId) }, session.tokenHash);

        return res.status(200).json({ success: true, message: 'Password changed successfully' });
      }

      // --- Request Password Reset ---
      if (action === 'forgot_password') {
        if (!email) {
          return res.status(400).json({ error: 'Email is required' });
        }

        const manager = canManageUsers(session);
        if (!manager) {
          const limits = throttleKeys(req, 'forgot', String(email));
          if (await isThrottled(sql, limits)) return res.status(429).json(THROTTLED);
          await recordAttempt(sql, limits);
        }

        const admin = await sql`SELECT id, name, email, role FROM admin_users WHERE LOWER(email) = LOWER(${email}) AND is_active = true` as DbAdminUser[];
        if (admin.length === 0) {
          // Don't reveal if email exists
          return res.status(200).json({ success: true, message: 'If that email is registered, a reset link has been emailed to it.' });
        }

        const resetTokenValue = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + 1 * 60 * 60 * 1000); // 1 hour

        await sql`
          UPDATE admin_users SET
            reset_token = ${resetTokenValue},
            reset_token_expires = ${expiresAt.toISOString()},
            updated_at = NOW()
          WHERE id = ${admin[0].id}
        `;

        const resetLink = `${siteBase(req)}/admin/login?reset=${resetTokenValue}`;

        let emailSent = false;
        try {
          emailSent = await sendAdminPasswordResetEmail({ adminName: admin[0].name, adminEmail: admin[0].email, resetLink });
        } catch (err) {
          console.error('Failed to send password reset email:', err);
        }

        // The link itself is a credential: only a signed-in admin may copy it, everyone else gets the email
        if (manager && (admin[0].role !== 'super_admin' || isSuperAdmin)) {
          return res.status(200).json({
            success: true,
            message: emailSent ? 'Reset link emailed. You can also share it securely.' : 'Reset link generated. Share it securely with the user.',
            resetLink
          });
        }
        return res.status(200).json({ success: true, message: 'If that email is registered, a reset link has been emailed to it.' });
      }

      // --- Reset Password (with token) ---
      if (action === 'reset_password') {
        if (!resetToken || !newPassword) {
          return res.status(400).json({ error: 'Reset token and new password are required' });
        }

        if (newPassword.length < 6) {
          return res.status(400).json({ error: 'New password must be at least 6 characters' });
        }

        const admin = await sql`
          SELECT id, reset_token_expires
          FROM admin_users
          WHERE reset_token = ${resetToken} AND is_active = true
        ` as AdminResetRow[];

        if (admin.length === 0) {
          return res.status(400).json({ error: 'Invalid or expired reset link' });
        }

        if (admin[0].reset_token_expires && new Date(admin[0].reset_token_expires) < new Date()) {
          return res.status(400).json({ error: 'This reset link has expired. Please request a new one.' });
        }

        await sql`
          UPDATE admin_users SET
            password = ${await hashSecret(newPassword)},
            reset_token = NULL,
            reset_token_expires = NULL,
            updated_at = NOW()
          WHERE id = ${admin[0].id}
        `;
        await revokeSessions(sql, { adminId: admin[0].id });

        return res.status(200).json({ success: true, message: 'Password has been reset successfully. You can now log in.' });
      }

      // --- Register Admin (complete registration from invite) ---
      if (action === 'register_admin') {
        if (!resetToken || !newPassword) {
          return res.status(400).json({ error: 'Registration token and password are required' });
        }

        if (newPassword.length < 6) {
          return res.status(400).json({ error: 'Password must be at least 6 characters' });
        }

        // Find the invited (inactive) admin by token
        const admin = await sql`
          SELECT id, reset_token_expires
          FROM admin_users
          WHERE reset_token = ${resetToken} AND is_active = false
        ` as AdminResetRow[];

        if (admin.length === 0) {
          return res.status(400).json({ error: 'Invalid or expired registration link' });
        }

        if (admin[0].reset_token_expires && new Date(admin[0].reset_token_expires) < new Date()) {
          return res.status(400).json({ error: 'This registration link has expired. Please ask the admin to resend the invite.' });
        }

        // Set password, activate account, clear token
        await sql`
          UPDATE admin_users SET
            password = ${await hashSecret(newPassword)},
            is_active = true,
            reset_token = NULL,
            reset_token_expires = NULL,
            updated_at = NOW()
          WHERE id = ${admin[0].id}
        `;

        return res.status(200).json({ success: true, message: 'Registration complete! You can now sign in.' });
      }

      return res.status(400).json({ error: 'Unknown action' });
    }

    // Everything below manages admin accounts
    if (!canManageUsers(session)) return deny(res, session);

    // GET: List admin users
    if (req.method === 'GET') {
      const admins = await sql`
        SELECT id, name, email, role, partner_slug, is_active, last_login, login_count, created_at
        FROM admin_users
        ORDER BY created_at ASC
      ` as DbAdminUser[];

      return res.status(200).json(admins.map(a => ({
        id: a.id,
        name: a.name,
        email: a.email,
        role: a.role,
        partnerSlug: a.partner_slug || '',
        isActive: a.is_active,
        lastLogin: a.last_login,
        loginCount: a.login_count || 0,
        createdAt: a.created_at
      })));
    }

    // PUT: Update admin user (toggle active, update name/email/role)
    if (req.method === 'PUT') {
      const { adminId, name, email, isActive, role, partnerSlug } = req.body as AdminLoginBody;

      if (!adminId) {
        return res.status(400).json({ error: 'Admin ID is required' });
      }

      const existing = await sql`SELECT id, role FROM admin_users WHERE id = ${adminId}` as AdminIdRoleRow[];
      if (existing.length === 0) {
        return res.status(404).json({ error: 'Admin not found' });
      }

      if ((existing[0].role === 'super_admin' || role === 'super_admin') && !isSuperAdmin) return deny(res, session);

      // Check email uniqueness if changing email
      if (email) {
        const emailCheck = await sql`SELECT id FROM admin_users WHERE LOWER(email) = LOWER(${email}) AND id != ${adminId}` as AdminIdRow[];
        if (emailCheck.length > 0) {
          return res.status(409).json({ error: 'Another admin already uses this email' });
        }
      }

      // Validate role if provided
      const validRoles = ['super_admin', 'admin', 'supervisor', 'partner'];
      if (role && !validRoles.includes(role)) {
        return res.status(400).json({ error: 'Invalid role' });
      }

      const updated = await sql`
        UPDATE admin_users SET
          name = COALESCE(${name || null}, name),
          email = COALESCE(${email || null}, email),
          is_active = COALESCE(${isActive !== undefined ? isActive : null}, is_active),
          role = COALESCE(${role || null}, role),
          partner_slug = COALESCE(${partnerSlug !== undefined ? partnerSlug : null}, partner_slug),
          updated_at = NOW()
        WHERE id = ${adminId}
        RETURNING id, name, email, role, partner_slug, is_active, last_login, login_count, created_at
      ` as DbAdminUser[];

      const a = updated[0];
      if (!a.is_active) await revokeSessions(sql, { adminId: a.id });
      return res.status(200).json({
        success: true,
        admin: {
          id: a.id,
          name: a.name,
          email: a.email,
          role: a.role,
          partnerSlug: a.partner_slug || '',
          isActive: a.is_active,
          lastLogin: a.last_login,
          loginCount: a.login_count || 0,
          createdAt: a.created_at
        }
      });
    }

    // DELETE: Remove admin user
    if (req.method === 'DELETE') {
      const { adminId } = (req.body || {}) as AdminLoginBody;

      if (!adminId) {
        return res.status(400).json({ error: 'Admin ID is required' });
      }

      // Prevent deleting the last super_admin
      const superAdmins = await sql`SELECT id FROM admin_users WHERE role = 'super_admin' AND is_active = true` as AdminIdRow[];
      const target = await sql`SELECT id, role FROM admin_users WHERE id = ${adminId}` as AdminIdRoleRow[];

      if (target.length === 0) {
        return res.status(404).json({ error: 'Admin not found' });
      }

      if (target[0].role === 'super_admin' && !isSuperAdmin) return deny(res, session);
      if (target[0].role === 'super_admin' && superAdmins.length <= 1) {
        return res.status(400).json({ error: 'Cannot delete the last super admin' });
      }

      await sql`DELETE FROM admin_users WHERE id = ${adminId}`;

      return res.status(200).json({ success: true, message: 'Admin user removed' });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Admin login/user error:', message);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
