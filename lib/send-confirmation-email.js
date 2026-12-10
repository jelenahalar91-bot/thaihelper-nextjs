import { Resend } from 'resend';
// Extension on purpose, like ./constants/categories.js: this module is
// required by admin scripts under plain Node, where an extensionless
// ESM import does not resolve. Next resolves both.
import { suspendCommand } from './spam-signals.js';
import { inviteCodeFor } from './invite-code.js';
import { inviteUrl } from './invite-url.js';

const resend = new Resend(process.env.RESEND_API_KEY);

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'support@thaihelper.app';

// HTML-escape user-controlled strings before interpolating them into
// email templates. Without this, a user can set their first_name to
// `<a href="http://evil.com">click</a>` and inject phishing links into
// emails sent from our verified domain — Gmail/Outlook strip <script>
// but anchor tags and inline styles survive, so the link looks
// legitimate.
//
// Apply to EVERY user-controlled value: names, bio snippets, message
// previews, free-text city/area. URLs we build server-side from tokens
// or DB primary keys do NOT need escaping — they're trusted.
function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}

// ─── ADMIN NOTIFICATION ─────────────────────────────────────────────────────
export async function sendAdminNotification({ type, firstName, lastName, email, city, area, category, helperTypes, ref, warnings = [] }) {
  const isHelper = type === 'helper';
  const label = isHelper ? 'Helper' : 'Employer';
  const color = isHelper ? '#006a62' : '#001b3d';

  // Things this registration has in common with an account we suspended, from
  // registrationResemblance() in lib/spam-signals.js. Nothing here is a verdict
  // — it is what a human would otherwise have to look up by hand, which is
  // exactly what happened with the fourth incarnation on 2026-09-15.
  const warningBlock = warnings.length ? `
      <div style="margin:20px 0 0;padding:16px;background:#fff4f4;border-left:4px solid #c0392b;border-radius:6px;">
        <p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#c0392b;">
          Resembles a suspended account
        </p>
        <ul style="margin:0;padding-left:18px;font-size:13px;color:#1a1a1a;line-height:1.6;">
          ${warnings.map((w) => `<li>${esc(w)}</li>`).join('')}
        </ul>
        <p style="margin:10px 0 0;font-size:12px;color:#666;">
          Not proof of anything — read the account first:
          <code style="font-size:12px;">${esc(suspendCommand(ref || ''))}</code>
        </p>
      </div>` : '';

  const html = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:'Helvetica Neue',Arial,sans-serif;">
  <div style="max-width:560px;margin:0 auto;padding:32px 24px;">
    <div style="background:#ffffff;border-radius:12px;padding:32px;border-left:4px solid ${color};">
      <h2 style="font-size:18px;font-weight:700;color:${color};margin:0 0 16px;">
        New ${label} Registration
      </h2>
      <table style="width:100%;border-collapse:collapse;">
        <tr>
          <td style="padding:6px 0;font-size:13px;color:#999;width:120px;">Name</td>
          <td style="padding:6px 0;font-size:14px;color:#1a1a1a;font-weight:600;">${esc(firstName)} ${esc(lastName || '')}</td>
        </tr>
        <tr>
          <td style="padding:6px 0;font-size:13px;color:#999;">Email</td>
          <td style="padding:6px 0;font-size:14px;color:#1a1a1a;">${esc(email)}</td>
        </tr>
        <tr>
          <td style="padding:6px 0;font-size:13px;color:#999;">City</td>
          <td style="padding:6px 0;font-size:14px;color:#1a1a1a;">${esc(city)}${area ? ` — ${esc(area)}` : ''}</td>
        </tr>
        ${isHelper ? `
        <tr>
          <td style="padding:6px 0;font-size:13px;color:#999;">Category</td>
          <td style="padding:6px 0;font-size:14px;color:#1a1a1a;">${esc(category)}</td>
        </tr>
        <tr>
          <td style="padding:6px 0;font-size:13px;color:#999;">Reference</td>
          <td style="padding:6px 0;font-size:14px;color:#1a1a1a;">${esc(ref)}</td>
        </tr>
        ` : `
        <tr>
          <td style="padding:6px 0;font-size:13px;color:#999;">Looking for</td>
          <td style="padding:6px 0;font-size:14px;color:#1a1a1a;">${esc(helperTypes)}</td>
        </tr>
        `}
      </table>
      ${warningBlock}
    </div>
  </div>
</body>
</html>`;

  return resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || 'ThaiHelper <onboarding@resend.dev>',
    to: ADMIN_EMAIL,
    // Flagged registrations say so in the subject: this mail arrives once a
    // day on average, so the one that needs reading has to be visible without
    // opening it.
    subject: warnings.length
      ? `\u{26A0}\u{FE0F} New ${label} (resembles a suspended account): ${firstName} ${lastName || ''} — ${city}`
      : `New ${label}: ${firstName} ${lastName || ''} — ${city}`,
    html,
  });
}

// ─── HELPER CONFIRMATION EMAIL ──────────────────────────────────────────────
export async function sendHelperConfirmation({ firstName, email, ref, category, city, verificationToken }) {
  const verifyUrl = `https://thaihelper.app/api/verify-email?token=${verificationToken}`;
  // IMPORTANT: this email must read as "one more step required", NOT
  // "all done". The old version led with "Congratulations, you're
  // registered!" + a big green ✓ — recipients felt finished and never
  // clicked the verify button, so ~all new helpers stayed unverified and
  // had to be flipped manually. Now the framing is "almost done, confirm
  // your email", and every key line is bilingual EN + TH because a large
  // share of helpers read Thai, not English.
  const html = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f8faf9;font-family:'Helvetica Neue',Arial,sans-serif;">
  <div style="max-width:560px;margin:0 auto;padding:40px 24px;">

    <!-- Logo -->
    <div style="text-align:center;margin-bottom:32px;">
      <span style="font-size:24px;font-weight:800;color:#1a1a1a;">Thai<span style="color:#006a62;">Helper</span></span>
    </div>

    <!-- Card -->
    <div style="background:#ffffff;border-radius:16px;padding:40px 32px;box-shadow:0 1px 3px rgba(0,0,0,0.08);">

      <div style="text-align:center;margin-bottom:24px;">
        <span style="display:inline-block;width:56px;height:56px;background:#fff4e5;border-radius:50%;line-height:56px;font-size:28px;">✉️</span>
      </div>

      <h1 style="font-size:22px;font-weight:700;color:#1a1a1a;text-align:center;margin:0 0 6px;">
        Almost done, ${esc(firstName)}!
      </h1>
      <p style="font-size:17px;font-weight:600;color:#006a62;text-align:center;margin:0 0 6px;">
        เกือบเสร็จแล้ว ${esc(firstName)}!
      </p>
      <p style="font-size:15px;color:#666;text-align:center;margin:0 0 4px;line-height:1.5;">
        One last step — confirm your email to activate your profile.
      </p>
      <p style="font-size:14px;color:#888;text-align:center;margin:0 0 28px;line-height:1.5;">
        อีกหนึ่งขั้นตอนสุดท้าย — ยืนยันอีเมลเพื่อเปิดใช้งานโปรไฟล์ของคุณ
      </p>

      <!-- Details -->
      <div style="background:#f8faf9;border-radius:12px;padding:20px 24px;margin-bottom:28px;">
        <table style="width:100%;border-collapse:collapse;">
          <tr>
            <td style="padding:6px 0;font-size:13px;color:#999;">Reference / รหัสอ้างอิง</td>
            <td style="padding:6px 0;font-size:13px;color:#1a1a1a;font-weight:600;text-align:right;">${esc(ref)}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;font-size:13px;color:#999;">Category / ประเภทงาน</td>
            <td style="padding:6px 0;font-size:13px;color:#1a1a1a;text-align:right;">${esc(category)}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;font-size:13px;color:#999;">City / เมือง</td>
            <td style="padding:6px 0;font-size:13px;color:#1a1a1a;text-align:right;">${esc(city)}</td>
          </tr>
        </table>
      </div>

      <!-- Verify Email Button -->
      <div style="text-align:center;margin-bottom:28px;">
        <a href="${verifyUrl}" style="display:inline-block;padding:16px 40px;background:#006a62;color:#fff;font-size:17px;font-weight:700;text-decoration:none;border-radius:10px;">
          Confirm My Email · ยืนยันอีเมล
        </a>
        <p style="font-size:12px;color:#999;margin-top:12px;">
          Your profile stays hidden until you confirm.<br>
          โปรไฟล์ของคุณจะยังไม่แสดงจนกว่าจะยืนยัน
        </p>
      </div>

      <h2 style="font-size:16px;font-weight:700;color:#1a1a1a;margin:0 0 12px;">What happens next? / ขั้นตอนต่อไป</h2>
      <ol style="font-size:14px;color:#555;line-height:1.7;margin:0 0 28px;padding-left:20px;">
        <li>Confirm your email — click the button above<br><span style="color:#888;">ยืนยันอีเมล — คลิกปุ่มด้านบน</span></li>
        <li>Your profile goes live on ThaiHelper<br><span style="color:#888;">โปรไฟล์ของคุณจะแสดงบน ThaiHelper</span></li>
        <li>Families across Thailand can find and contact you<br><span style="color:#888;">ครอบครัวทั่วประเทศไทยจะค้นหาและติดต่อคุณได้</span></li>
      </ol>
    </div>

    <!-- Footer -->
    <div style="text-align:center;margin-top:32px;">
      <p style="font-size:12px;color:#aaa;margin:0;">
        ThaiHelper — Connecting families with trusted household staff in Thailand
      </p>
      <p style="font-size:11px;color:#ccc;margin:8px 0 0;">
        <a href="https://thaihelper.app/privacy" style="color:#aaa;text-decoration:underline;">Privacy Policy</a>
        &nbsp;·&nbsp;
        <a href="https://thaihelper.app/terms" style="color:#aaa;text-decoration:underline;">Terms of Service</a>
      </p>
    </div>

  </div>
</body>
</html>`;

  return resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || 'ThaiHelper <onboarding@resend.dev>',
    to: email,
    subject: `One last step, ${firstName} — confirm your email · ยืนยันอีเมลของคุณ`,
    html,
  });
}

// ─── MAGIC-LINK LOGIN EMAIL ─────────────────────────────────────────────────
// Single big button — click to log in, no password / ref-number needed.
// Used by POST /api/auth/magic-link. Link expires after 15 minutes
// (see scripts/supabase-magic-login.sql) and is single-use.
export async function sendMagicLoginEmail({ firstName, email, role, token }) {
  const loginUrl = `https://thaihelper.app/api/auth/magic-login?token=${token}`;
  const roleLabel = role === 'employer' ? 'Family Account' : 'Helper Account';
  const html = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f8faf9;font-family:'Helvetica Neue',Arial,sans-serif;">
  <div style="max-width:560px;margin:0 auto;padding:40px 24px;">
    <div style="text-align:center;margin-bottom:32px;">
      <span style="font-size:24px;font-weight:800;color:#1a1a1a;">Thai<span style="color:#006a62;">Helper</span></span>
    </div>
    <div style="background:#ffffff;border-radius:16px;padding:40px 32px;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
      <h1 style="font-size:22px;font-weight:700;color:#1a1a1a;text-align:center;margin:0 0 8px;">
        Log in to ThaiHelper
      </h1>
      <p style="font-size:15px;color:#666;text-align:center;margin:0 0 28px;line-height:1.5;">
        Hi ${esc(firstName || 'there')}, click the button below to sign in to your <strong>${roleLabel}</strong>:
      </p>

      <div style="text-align:center;margin-bottom:24px;">
        <a href="${loginUrl}" style="display:inline-block;padding:16px 40px;background:#006a62;color:#fff;font-size:16px;font-weight:700;text-decoration:none;border-radius:10px;">
          Log In Now
        </a>
      </div>

      <div style="background:#fff8e1;border-left:3px solid #f5a623;border-radius:8px;padding:14px 18px;margin-bottom:20px;">
        <div style="font-size:13px;color:#555;line-height:1.5;">
          This link works for <strong>15 minutes</strong> and can only be used once. If you didn't request it, you can safely ignore this email — your account is not affected.
        </div>
      </div>

      <p style="font-size:12px;color:#999;line-height:1.5;text-align:center;margin:0;">
        Button not working? Copy and paste this link into your browser:<br>
        <span style="color:#666;word-break:break-all;">${loginUrl}</span>
      </p>
    </div>
    <div style="text-align:center;margin-top:32px;">
      <p style="font-size:12px;color:#aaa;margin:0;">
        ThaiHelper — Connecting families with trusted household staff in Thailand
      </p>
    </div>
  </div>
</body>
</html>`;

  return resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || 'ThaiHelper <onboarding@resend.dev>',
    to: email,
    subject: 'Your ThaiHelper login link',
    html,
  });
}

// ─── EMPLOYER CONFIRMATION EMAIL ────────────────────────────────────────────
export async function sendEmployerConfirmation({ firstName, email, city, helperTypes }) {
  const html = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f0f2f5;font-family:'Helvetica Neue',Arial,sans-serif;">
  <div style="max-width:560px;margin:0 auto;padding:40px 24px;">

    <!-- Logo -->
    <div style="text-align:center;margin-bottom:32px;">
      <span style="font-size:24px;font-weight:800;color:#1a1a1a;">Thai<span style="color:#006a62;">Helper</span></span>
    </div>

    <!-- Card -->
    <div style="background:#ffffff;border-radius:16px;padding:40px 32px;box-shadow:0 1px 3px rgba(0,0,0,0.08);">

      <div style="text-align:center;margin-bottom:24px;">
        <span style="display:inline-block;width:56px;height:56px;background:#e8edf5;border-radius:50%;line-height:56px;font-size:28px;">🎉</span>
      </div>

      <h1 style="font-size:22px;font-weight:700;color:#1a1a1a;text-align:center;margin:0 0 8px;">
        You're on the waitlist, ${esc(firstName)}!
      </h1>
      <p style="font-size:15px;color:#666;text-align:center;margin:0 0 28px;line-height:1.5;">
        Thank you for registering as an employer on ThaiHelper.
      </p>

      <!-- Details -->
      <div style="background:#f0f2f5;border-radius:12px;padding:20px 24px;margin-bottom:28px;">
        <table style="width:100%;border-collapse:collapse;">
          <tr>
            <td style="padding:6px 0;font-size:13px;color:#999;">Location</td>
            <td style="padding:6px 0;font-size:13px;color:#1a1a1a;font-weight:600;text-align:right;">${esc(city)}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;font-size:13px;color:#999;">Looking for</td>
            <td style="padding:6px 0;font-size:13px;color:#1a1a1a;text-align:right;">${esc(helperTypes)}</td>
          </tr>
        </table>
      </div>

      <h2 style="font-size:16px;font-weight:700;color:#1a1a1a;margin:0 0 12px;">What happens next?</h2>
      <ol style="font-size:14px;color:#555;line-height:1.8;margin:0 0 28px;padding-left:20px;">
        <li>We're building the largest network of helpers in Thailand</li>
        <li>As helpers register in ${esc(city)}, we'll notify you by email</li>
        <li>You can then browse profiles and contact them directly</li>
      </ol>

      <div style="text-align:center;">
        <a href="https://thaihelper.app/employers" style="display:inline-block;padding:14px 32px;background:#001b3d;color:#fff;font-size:15px;font-weight:700;text-decoration:none;border-radius:10px;">
          Visit ThaiHelper
        </a>
      </div>
    </div>

    <!-- Footer -->
    <div style="text-align:center;margin-top:32px;">
      <p style="font-size:12px;color:#aaa;margin:0;">
        ThaiHelper — Connecting families with trusted household staff in Thailand
      </p>
      <p style="font-size:11px;color:#ccc;margin:8px 0 0;">
        <a href="https://thaihelper.app/privacy" style="color:#aaa;text-decoration:underline;">Privacy Policy</a>
        &nbsp;·&nbsp;
        <a href="https://thaihelper.app/terms" style="color:#aaa;text-decoration:underline;">Terms of Service</a>
      </p>
    </div>

  </div>
</body>
</html>`;

  return resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || 'ThaiHelper <onboarding@resend.dev>',
    to: email,
    subject: `You're on the waitlist, ${firstName}! 🎉`,
    html,
  });
}

// ─── "DON'T REPLY BY EMAIL" NOTICE ──────────────────────────────────────────
// Notification mails are sent from support@thaihelper.app, so hitting Reply
// lands in the support inbox and never reaches the other person. Helpers do
// this often — they answer an employer's question by email and then wait for
// a reply that cannot come, while the employer sees silence. Say it in both
// languages, next to the button, and repeat it in the plain-text part.
const NO_REPLY_NOTICE_HTML = `
      <div style="background:#fff8e6;border:1px solid #f0d9a0;border-radius:10px;padding:14px 16px;margin-top:24px;">
        <p style="font-size:13px;color:#7a5c12;line-height:1.5;margin:0;">
          <strong>Please do not reply to this email.</strong> An email reply does not reach the other person. Open the chat on ThaiHelper and answer there.
        </p>
        <p style="font-size:13px;color:#7a5c12;line-height:1.7;margin:10px 0 0;">
          <strong>กรุณาอย่าตอบกลับทางอีเมลนี้</strong> ข้อความที่ตอบกลับทางอีเมลจะไม่ถึงอีกฝ่าย กรุณาเข้าสู่ระบบ ThaiHelper แล้วตอบในแชท
        </p>
      </div>`;

const NO_REPLY_NOTICE_TEXT = [
  'Please do not reply to this email. An email reply does not reach the other person.',
  'Open the chat on ThaiHelper and answer there.',
  'กรุณาอย่าตอบกลับทางอีเมลนี้ ข้อความที่ตอบกลับทางอีเมลจะไม่ถึงอีกฝ่าย กรุณาเข้าสู่ระบบ ThaiHelper แล้วตอบในแชท',
].join('\n');

// ─── NEW MESSAGE NOTIFICATION ───────────────────────────────────────────────
// Sent when a helper or employer receives a new message on the platform.
// Keeps it simple: tells them who wrote, shows a short preview, links to inbox.
export async function sendNewMessageNotification({ recipientName, recipientEmail, senderName, senderRole, recipientRole, senderRef, messagePreview, unsubscribeUrl }) {
  const senderLabel = senderRole === 'helper' ? 'helper' : 'employer';
  // The two roles have separate dashboards behind separate cookies. Sending
  // an employer to /profile (the helper dashboard) just shows "please log in"
  // even though they are signed in. Derive the recipient's own dashboard —
  // fall back to the opposite of the sender when recipientRole is missing.
  const recipientIsHelper = recipientRole
    ? recipientRole === 'helper'
    : senderRole !== 'helper';
  // Both dashboards open a thread from ?message=<the other party's ref>
  // (the same deep link the match emails use). Landing inside the chat is
  // half the reason people answer there instead of hitting Reply in Gmail.
  const inboxBase = recipientIsHelper
    ? 'https://thaihelper.app/profile'
    : 'https://thaihelper.app/employer-dashboard';
  const inboxUrl = senderRef
    ? `${inboxBase}?message=${encodeURIComponent(senderRef)}`
    : inboxBase;
  const previewText = messagePreview.length > 120
    ? messagePreview.slice(0, 120) + '…'
    : messagePreview;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f8faf9;font-family:'Helvetica Neue',Arial,sans-serif;">
  <div style="max-width:560px;margin:0 auto;padding:40px 24px;">

    <!-- Logo -->
    <div style="text-align:center;margin-bottom:32px;">
      <span style="font-size:24px;font-weight:800;color:#1a1a1a;">Thai<span style="color:#006a62;">Helper</span></span>
    </div>

    <!-- Card -->
    <div style="background:#ffffff;border-radius:16px;padding:40px 32px;box-shadow:0 1px 3px rgba(0,0,0,0.08);">

      <div style="text-align:center;margin-bottom:24px;">
        <span style="display:inline-block;width:56px;height:56px;background:#e6f5f3;border-radius:50%;line-height:56px;font-size:28px;">💬</span>
      </div>

      <h1 style="font-size:22px;font-weight:700;color:#1a1a1a;text-align:center;margin:0 0 8px;">
        New message from ${esc(senderName)}
      </h1>
      <p style="font-size:15px;color:#666;text-align:center;margin:0 0 28px;line-height:1.5;">
        You have a new message from a ${senderLabel} on ThaiHelper.
      </p>

      <!-- Message Preview -->
      <div style="background:#f8faf9;border-radius:12px;padding:20px 24px;margin-bottom:28px;border-left:3px solid #006a62;">
        <p style="font-size:14px;color:#333;line-height:1.6;margin:0;font-style:italic;">
          "${esc(previewText)}"
        </p>
        <p style="font-size:12px;color:#999;margin:8px 0 0;">— ${esc(senderName)}</p>
      </div>

      <div style="text-align:center;">
        <a href="${inboxUrl}" style="display:inline-block;padding:16px 36px;background:#006a62;color:#fff;font-size:16px;font-weight:700;text-decoration:none;border-radius:10px;">
          Open the chat
        </a>
        <p style="font-size:12px;color:#999;margin-top:12px;">Log in to read the full message and reply there</p>
      </div>
${NO_REPLY_NOTICE_HTML}
    </div>

    <!-- Footer -->
    <div style="text-align:center;margin-top:32px;">
      <p style="font-size:12px;color:#aaa;margin:0;">
        ThaiHelper — Connecting families with trusted household staff in Thailand
      </p>
      <p style="font-size:11px;color:#ccc;margin:8px 0 0;">
        <a href="https://thaihelper.app/privacy" style="color:#aaa;text-decoration:underline;">Privacy Policy</a>
        &nbsp;·&nbsp;
        <a href="https://thaihelper.app/terms" style="color:#aaa;text-decoration:underline;">Terms of Service</a>
      </p>
      ${unsubscribeUrl ? `
      <p style="font-size:11px;color:#ccc;margin:12px 0 0;">
        Don't want these notifications?
        <a href="${unsubscribeUrl}" style="color:#aaa;text-decoration:underline;">Unsubscribe with one click</a>
      </p>
      ` : ''}
    </div>

  </div>
</body>
</html>`;

  // Plain-text part: better deliverability, and it carries the same
  // "answer in the chat, not by email" line for text-only clients.
  const text = [
    `New message from ${senderName} on ThaiHelper.`,
    '',
    `"${previewText}"`,
    '',
    `Open the chat: ${inboxUrl}`,
    '',
    NO_REPLY_NOTICE_TEXT,
  ].join('\n');

  // List-Unsubscribe headers (RFC 8058) so Gmail/Outlook show a native
  // "Unsubscribe" button at the top of the email and one-click works.
  const headers = unsubscribeUrl
    ? {
        'List-Unsubscribe': `<${unsubscribeUrl}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      }
    : undefined;

  return resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || 'ThaiHelper <onboarding@resend.dev>',
    to: recipientEmail,
    subject: `New message from ${senderName} on ThaiHelper`,
    html,
    text,
    headers,
  });
}

// ─── 24-HOUR REMINDER FOR UNREAD MESSAGES ──────────────────────────────────
// Sent by the /api/cron/message-reminders cron when a message has been sitting
// in someone's inbox unread for 24+ hours and we haven't already pinged them.
// The unsubscribe link uses the same token system as the new-message email.
export async function sendMessageReminderEmail({ recipientName, recipientEmail, senderName, senderRole, recipientRole, senderRef, messagePreview, unsubscribeUrl }) {
  const senderLabel = senderRole === 'helper' ? 'helper' : 'employer';
  // Same role-aware dashboard as sendNewMessageNotification — /profile is
  // the helper dashboard and shows "please log in" to a signed-in employer.
  const recipientIsHelper = recipientRole
    ? recipientRole === 'helper'
    : senderRole !== 'helper';
  // Same ?message=<ref> deep link as the new-message mail.
  const inboxBase = recipientIsHelper
    ? 'https://thaihelper.app/profile'
    : 'https://thaihelper.app/employer-dashboard';
  const inboxUrl = senderRef
    ? `${inboxBase}?message=${encodeURIComponent(senderRef)}`
    : inboxBase;
  const previewText = messagePreview && messagePreview.length > 120
    ? messagePreview.slice(0, 120) + '…'
    : (messagePreview || '');

  const html = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f8faf9;font-family:'Helvetica Neue',Arial,sans-serif;">
  <div style="max-width:560px;margin:0 auto;padding:40px 24px;">
    <div style="text-align:center;margin-bottom:32px;">
      <span style="font-size:24px;font-weight:800;color:#1a1a1a;">Thai<span style="color:#006a62;">Helper</span></span>
    </div>
    <div style="background:#ffffff;border-radius:16px;padding:40px 32px;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
      <div style="text-align:center;margin-bottom:24px;">
        <span style="display:inline-block;width:56px;height:56px;background:#fef3c7;border-radius:50%;line-height:56px;font-size:28px;">⏰</span>
      </div>
      <h1 style="font-size:22px;font-weight:700;color:#1a1a1a;text-align:center;margin:0 0 8px;">
        Reminder: a message is waiting for you
      </h1>
      <p style="font-size:15px;color:#666;text-align:center;margin:0 0 28px;line-height:1.5;">
        ${esc(senderName)} (${senderLabel}) sent you a message on ThaiHelper${recipientName ? ', ' + esc(recipientName) : ''} about a day ago and it's still unread.
      </p>
      ${previewText ? `
      <div style="background:#f8faf9;border-radius:12px;padding:20px 24px;margin-bottom:28px;border-left:3px solid #006a62;">
        <p style="font-size:14px;color:#333;line-height:1.6;margin:0;font-style:italic;">"${esc(previewText)}"</p>
        <p style="font-size:12px;color:#999;margin:8px 0 0;">— ${esc(senderName)}</p>
      </div>
      ` : ''}
      <div style="text-align:center;">
        <a href="${inboxUrl}" style="display:inline-block;padding:16px 36px;background:#006a62;color:#fff;font-size:16px;font-weight:700;text-decoration:none;border-radius:10px;">
          Read &amp; Reply
        </a>
        <p style="font-size:12px;color:#999;margin-top:12px;">We won't send another reminder for this message.</p>
      </div>
${NO_REPLY_NOTICE_HTML}
    </div>
    <div style="text-align:center;margin-top:32px;">
      <p style="font-size:12px;color:#aaa;margin:0;">ThaiHelper — Connecting families with trusted household staff in Thailand</p>
      <p style="font-size:11px;color:#ccc;margin:8px 0 0;">
        <a href="https://thaihelper.app/privacy" style="color:#aaa;text-decoration:underline;">Privacy</a>
        &nbsp;·&nbsp;
        <a href="https://thaihelper.app/terms" style="color:#aaa;text-decoration:underline;">Terms</a>
      </p>
      ${unsubscribeUrl ? `
      <p style="font-size:11px;color:#ccc;margin:12px 0 0;">
        Don't want these notifications?
        <a href="${unsubscribeUrl}" style="color:#aaa;text-decoration:underline;">Unsubscribe with one click</a>
      </p>
      ` : ''}
    </div>
  </div>
</body>
</html>`;

  const text = [
    `${senderName} sent you a message on ThaiHelper and it is still unread.`,
    '',
    previewText ? `"${previewText}"\n` : '',
    `Read and reply: ${inboxUrl}`,
    '',
    NO_REPLY_NOTICE_TEXT,
  ].join('\n');

  const headers = unsubscribeUrl
    ? {
        'List-Unsubscribe': `<${unsubscribeUrl}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      }
    : undefined;

  return resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || 'ThaiHelper <onboarding@resend.dev>',
    to: recipientEmail,
    subject: `Reminder: ${senderName} is waiting for your reply on ThaiHelper`,
    html,
    text,
    headers,
  });
}

// ─── EMPLOYER ACCOUNT CONFIRMATION EMAIL ────────────────────────────────────
// Sent when an employer creates a full account (not just the lead form).
// Includes the employer_ref number that they'll use to log in.
export async function sendEmployerAccountConfirmation({ firstName, email, ref, city, verificationToken }) {
  const verifyUrl = `https://thaihelper.app/api/verify-email?token=${verificationToken}`;
  const html = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f8faf9;font-family:'Helvetica Neue',Arial,sans-serif;">
  <div style="max-width:560px;margin:0 auto;padding:40px 24px;">

    <!-- Logo -->
    <div style="text-align:center;margin-bottom:32px;">
      <span style="font-size:24px;font-weight:800;color:#1a1a1a;">Thai<span style="color:#006a62;">Helper</span></span>
    </div>

    <!-- Card -->
    <div style="background:#ffffff;border-radius:16px;padding:40px 32px;box-shadow:0 1px 3px rgba(0,0,0,0.08);">

      <div style="text-align:center;margin-bottom:24px;">
        <span style="display:inline-block;width:56px;height:56px;background:#e8edf5;border-radius:50%;line-height:56px;font-size:28px;">✓</span>
      </div>

      <h1 style="font-size:22px;font-weight:700;color:#1a1a1a;text-align:center;margin:0 0 8px;">
        Welcome to ThaiHelper, ${esc(firstName)}!
      </h1>
      <p style="font-size:15px;color:#666;text-align:center;margin:0 0 28px;line-height:1.5;">
        Your employer account is ready. You can now browse helpers and message them directly.
      </p>

      <!-- Reference Number (important — used for login) -->
      <div style="background:#f0f2f5;border-radius:12px;padding:20px 24px;margin-bottom:20px;text-align:center;">
        <div style="font-size:12px;color:#999;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">
          Your Reference Number
        </div>
        <div style="font-size:22px;font-weight:700;color:#001b3d;font-family:monospace;letter-spacing:1px;">
          ${esc(ref)}
        </div>
        <div style="font-size:12px;color:#999;margin-top:8px;">
          Save this — you'll need it to log in
        </div>
      </div>

      <!-- Verify Email Button -->
      <div style="text-align:center;margin-bottom:20px;">
        <a href="${verifyUrl}" style="display:inline-block;padding:16px 36px;background:#001b3d;color:#fff;font-size:16px;font-weight:700;text-decoration:none;border-radius:10px;">
          Verify My Email
        </a>
        <p style="font-size:12px;color:#999;margin-top:12px;">Click the button to activate your account</p>
      </div>

      <!-- How to log in -->
      <div style="background:#fff8e1;border-left:3px solid #f5a623;border-radius:8px;padding:14px 18px;margin-bottom:28px;">
        <div style="font-size:13px;color:#1a1a1a;font-weight:600;margin-bottom:4px;">How to log in</div>
        <div style="font-size:13px;color:#555;line-height:1.5;">
          Go to <a href="https://thaihelper.app/login" style="color:#001b3d;">thaihelper.app/login</a>
          and enter your email (<strong>${esc(email)}</strong>) together with the reference number above.
        </div>
      </div>

      <h2 style="font-size:16px;font-weight:700;color:#1a1a1a;margin:0 0 12px;">What you can do now</h2>
      <ol style="font-size:14px;color:#555;line-height:1.8;margin:0 0 28px;padding-left:20px;">
        <li>Browse trusted helpers in ${esc(city)}</li>
        <li>Save your favourites to your shortlist</li>
        <li>Send messages — we'll auto-translate between Thai and your language</li>
      </ol>

      <div style="text-align:center;">
        <a href="https://thaihelper.app/helpers" style="display:inline-block;padding:14px 32px;background:#001b3d;color:#fff;font-size:15px;font-weight:700;text-decoration:none;border-radius:10px;">
          Browse Helpers
        </a>
      </div>
    </div>

    <!-- Footer -->
    <div style="text-align:center;margin-top:32px;">
      <p style="font-size:12px;color:#aaa;margin:0;">
        ThaiHelper — Connecting families with trusted household staff in Thailand
      </p>
      <p style="font-size:11px;color:#ccc;margin:8px 0 0;">
        <a href="https://thaihelper.app/privacy" style="color:#aaa;text-decoration:underline;">Privacy Policy</a>
        &nbsp;·&nbsp;
        <a href="https://thaihelper.app/terms" style="color:#aaa;text-decoration:underline;">Terms of Service</a>
      </p>
    </div>

  </div>
</body>
</html>`;

  return resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || 'ThaiHelper <onboarding@resend.dev>',
    to: email,
    subject: `Welcome to ThaiHelper, ${firstName} — your account is ready`,
    html,
  });
}

// ─── MATCH NOTIFICATIONS ────────────────────────────────────────────────────
// Sent when a new registration on the opposite side matches an existing user's
// city + category. Bilingual EN/TH so both audiences understand.

const CATEGORY_LABELS = {
  nanny:       { en: 'Nanny & Babysitter',    th: 'พี่เลี้ยงเด็ก',
  my: "အိမ်အကူနှင့် ကလေးထိန်း", },
  housekeeper: { en: 'Housekeeper & Cleaner', th: 'แม่บ้าน',
  my: "အိမ်အကူနှင့် သန့်ရှင်းရေးဝန်ထမ်း", },
  chef:        { en: 'Private Chef & Cook',   th: 'พ่อครัว / แม่ครัว',
  my: "ကိုယ်ပိုင်စားဖိုမှူးနှင့်ချက်ပြုတ်သူ", },
  driver:      { en: 'Driver & Chauffeur',    th: 'คนขับรถ',
  my: "ယာဉ်မောင်းနှင့် ယာဉ်မောင်း", },
  gardener:    { en: 'Gardener & Pool Care',  th: 'คนสวน / ดูแลสระ',
  my: "ဥယျာဉ်မှူးနှင့် ရေကူးကန် စောင့်ရှောက်မှု", },
  elder_care:  { en: 'Elder Care',            th: 'ดูแลผู้สูงอายุ',
  my: "သက်ကြီးရွယ်အိုစောင့်ရှောက်ရေး", },
  tutor:       { en: 'Tutor & Teacher',       th: 'ติวเตอร์',
  my: "ကျူရှင်ဆရာနှင့် ဆရာ/မ", },
  petsitter:   { en: 'Pet Sitter & Dog Walker', th: 'ดูแลสัตว์เลี้ยง / พาสุนัขเดินเล่น',
  my: "အိမ်မွေးတိရစ္ဆာန်ထိန်းနှင့် ခွေးလမ်းလျှောက်သူ", },
  multiple:    { en: 'Multiple Services',     th: 'หลายบริการ',
  my: "ဝန်ဆောင်မှုများစွာ", },
};

const CITY_LABELS = {
  bangkok:    'Bangkok',
  phuket:     'Phuket',
  chiang_mai: 'Chiang Mai',
  pattaya:    'Pattaya',
  koh_samui:  'Koh Samui',
  hua_hin:    'Hua Hin',
  other:      'Thailand',
};

// ─── JOB DESCRIPTION REMINDER ───────────────────────────────────────────────
// One-off catch-up for families whose post predates the rule that a job has
// to be described (required at registration since 2026-10-02). Their listing
// shows ticked categories and nothing else, so a helper cannot tell the
// hours, the children's ages or how big the dogs are — she applies blind or
// skips the post.
//
// Sent by scripts/send-job-description-reminders.js, which records the date
// on the account so nobody is asked twice. The per-category example is the
// same text the form shows as a placeholder, so the mail and the box the
// family lands in say the same thing.
export async function sendJobDescriptionReminderEmail({ firstName, email, categories = [], examples = {} }) {
  const rows = categories.map((cat) => {
    const label = formatCategory(cat, 'en');
    const example = examples[cat] || '';
    return `
      <div style="background:#f8faf9;border-radius:12px;padding:16px 20px;margin-bottom:12px;border-left:3px solid #006a62;">
        <p style="font-size:14px;font-weight:700;color:#1a1a1a;margin:0 0 6px;">${esc(label)}</p>
        ${example ? `<p style="font-size:13px;color:#666;line-height:1.6;margin:0;font-style:italic;">${esc(example)}</p>` : ''}
      </div>`;
  }).join('');

  const html = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f8faf9;font-family:'Helvetica Neue',Arial,sans-serif;">
  <div style="max-width:560px;margin:0 auto;padding:40px 24px;">
    <div style="text-align:center;margin-bottom:32px;">
      <span style="font-size:24px;font-weight:800;color:#1a1a1a;">Thai<span style="color:#006a62;">Helper</span></span>
    </div>
    <div style="background:#ffffff;border-radius:16px;padding:40px 32px;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
      <h1 style="font-size:22px;font-weight:700;color:#1a1a1a;margin:0 0 8px;">
        Your job post is still empty${firstName ? ', ' + esc(firstName) : ''}
      </h1>
      <p style="font-size:15px;color:#666;margin:0 0 24px;line-height:1.6;">
        Helpers can see what kind of help you are looking for, but not what the job actually is —
        no hours, no ages, no details. Most of them move on to a post they can judge.
        A few lines are enough:
      </p>
      ${rows}
      <div style="text-align:center;margin-top:28px;">
        <a href="https://thaihelper.app/employer-profile#job" style="display:inline-block;padding:16px 36px;background:#006a62;color:#fff;font-size:16px;font-weight:700;text-decoration:none;border-radius:10px;">
          Describe the job
        </a>
        <p style="font-size:12px;color:#999;margin-top:12px;">Takes a minute. We will not send this reminder again.</p>
      </div>
    </div>
    <div style="text-align:center;margin-top:32px;">
      <p style="font-size:12px;color:#aaa;margin:0;">ThaiHelper — Connecting families with trusted household staff in Thailand</p>
      <p style="font-size:11px;color:#ccc;margin:8px 0 0;">
        <a href="https://thaihelper.app/privacy" style="color:#aaa;text-decoration:underline;">Privacy</a>
        &nbsp;·&nbsp;
        <a href="https://thaihelper.app/terms" style="color:#aaa;text-decoration:underline;">Terms</a>
      </p>
    </div>
  </div>
</body>
</html>`;

  return resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || 'ThaiHelper <onboarding@resend.dev>',
    to: email,
    subject: 'Your ThaiHelper job post has no description yet',
    html,
  });
}

export function formatCategory(slug, lang = 'en') {
  const label = CATEGORY_LABELS[slug];
  if (!label) return slug || '';
  return label[lang] || label.en;
}

// Thai names keyed the SAME WAY as CITY_LABELS (underscores). CITIES_DATA in
// lib/constants/cities.js carries name_th too, but under hyphenated slugs
// (chiang-mai vs chiang_mai), so looking them up from here would silently miss.
const CITY_LABELS_TH = {
  bangkok:    'กรุงเทพ',
  phuket:     'ภูเก็ต',
  chiang_mai: 'เชียงใหม่',
  pattaya:    'พัทยา',
  koh_samui:  'เกาะสมุย',
  hua_hin:    'หัวหิน',
  other:      'ประเทศไทย',
};

export function formatCity(slug, lang = 'en') {
  if (lang === 'th' && CITY_LABELS_TH[slug]) return CITY_LABELS_TH[slug];
  return CITY_LABELS[slug] || (slug ? slug.charAt(0).toUpperCase() + slug.slice(1).replace(/_/g, ' ') : '');
}

// Sent to existing EMPLOYERS when a new helper in their city + category registers.
export async function sendNewHelperMatchEmail({
  recipientName,
  recipientEmail,
  helperRef,
  helperFirstName,
  helperCity,
  helperCategory,
  unsubscribeUrl,
}) {
  const cityLabel = formatCity(helperCity);
  const catEn = formatCategory(helperCategory, 'en');
  const catTh = formatCategory(helperCategory, 'th');
  // Open the conversation with THIS helper. The button used to say "View
  // helper profile" while pointing at the whole directory, which made the
  // family hunt for someone the mail had just named.
  const browseUrl = helperRef
    ? `https://thaihelper.app/employer-dashboard?message=${encodeURIComponent(helperRef)}`
    : 'https://thaihelper.app/helpers';

  const html = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f8faf9;font-family:'Helvetica Neue',Arial,sans-serif;">
  <div style="max-width:560px;margin:0 auto;padding:40px 24px;">

    <div style="text-align:center;margin-bottom:32px;">
      <span style="font-size:24px;font-weight:800;color:#1a1a1a;">Thai<span style="color:#006a62;">Helper</span></span>
    </div>

    <div style="background:#ffffff;border-radius:16px;padding:40px 32px;box-shadow:0 1px 3px rgba(0,0,0,0.08);">

      <div style="text-align:center;margin-bottom:24px;">
        <span style="display:inline-block;width:56px;height:56px;background:#e6f5f3;border-radius:50%;line-height:56px;font-size:28px;">✨</span>
      </div>

      <h1 style="font-size:22px;font-weight:700;color:#1a1a1a;text-align:center;margin:0 0 8px;">
        A new match for you${recipientName ? ', ' + esc(recipientName) : ''}!
      </h1>
      <p style="font-size:15px;color:#666;text-align:center;margin:0 0 24px;line-height:1.5;">
        <strong>${esc(helperFirstName)}</strong> just registered as a <strong>${esc(catEn)}</strong> in <strong>${esc(cityLabel)}</strong> — exactly what you're looking for.
      </p>

      <div style="background:#f8faf9;border-radius:12px;padding:20px 24px;margin-bottom:24px;">
        <table style="width:100%;border-collapse:collapse;">
          <tr>
            <td style="padding:6px 0;font-size:13px;color:#999;width:100px;">Category</td>
            <td style="padding:6px 0;font-size:14px;color:#1a1a1a;font-weight:600;">${esc(catEn)}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;font-size:13px;color:#999;">Location</td>
            <td style="padding:6px 0;font-size:14px;color:#1a1a1a;">${esc(cityLabel)}</td>
          </tr>
        </table>
      </div>

      <div style="text-align:center;margin-bottom:24px;">
        <a href="${browseUrl}" style="display:inline-block;padding:16px 36px;background:#006a62;color:#fff;font-size:16px;font-weight:700;text-decoration:none;border-radius:10px;">
          Message ${esc(helperFirstName)}
        </a>
        <p style="font-size:12px;color:#999;margin-top:12px;">Log in to see the full profile and message directly</p>
      </div>

      <!-- Thai version -->
      <div style="border-top:1px solid #eee;padding-top:20px;margin-top:8px;">
        <p style="font-size:14px;color:#555;line-height:1.6;margin:0;">
          <strong>มีผู้ให้บริการใหม่ตรงกับที่คุณต้องการ!</strong><br>
          ${esc(helperFirstName)} เพิ่งลงทะเบียนเป็น ${esc(catTh)} ใน ${esc(cityLabel)} เข้าเว็บไซต์เพื่อดูโปรไฟล์และส่งข้อความได้เลย
        </p>
      </div>
    </div>

    <div style="text-align:center;margin-top:32px;">
      <p style="font-size:12px;color:#aaa;margin:0;">
        ThaiHelper — Connecting families with trusted household staff in Thailand
      </p>
      <p style="font-size:11px;color:#ccc;margin:8px 0 0;">
        <a href="https://thaihelper.app/privacy" style="color:#aaa;text-decoration:underline;">Privacy</a>
        &nbsp;·&nbsp;
        <a href="https://thaihelper.app/terms" style="color:#aaa;text-decoration:underline;">Terms</a>
      </p>
      ${unsubscribeUrl ? `
      <p style="font-size:11px;color:#ccc;margin:12px 0 0;">
        Don't want match notifications?
        <a href="${unsubscribeUrl}" style="color:#aaa;text-decoration:underline;">Unsubscribe with one click</a>
      </p>
      ` : ''}
    </div>

  </div>
</body>
</html>`;

  const headers = unsubscribeUrl
    ? {
        'List-Unsubscribe': `<${unsubscribeUrl}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      }
    : undefined;

  return resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || 'ThaiHelper <onboarding@resend.dev>',
    to: recipientEmail,
    subject: `New ${catEn} in ${cityLabel} — matches what you're looking for`,
    html,
    headers,
  });
}

// Sent to existing HELPERS when a new employer in their city looking for their category registers.
//
// `thaiFirst` puts the Thai version on top, with its own button and detail
// table, and drops English below the divider. It is keyed on the helper's
// NATIONALITY, not on `languages`: speaking Thai and reading the script are
// different skills, and many Myanmar and Lao helpers speak it without reading.
export async function sendNewEmployerMatchEmail({
  recipientName,
  recipientEmail,
  employerRef,
  employerFirstName,
  employerCity,
  lookingForCategory,
  thaiFirst = false,
  unsubscribeUrl,
}) {
  const cityLabel = formatCity(employerCity);
  const cityLabelTh = formatCity(employerCity, 'th');
  const catEn = formatCategory(lookingForCategory, 'en');
  const catTh = formatCategory(lookingForCategory, 'th');
  const famName = esc(employerFirstName);

  // Land on the conversation with this family, not on the dashboard — the
  // point of the mail is to get them talking, not to admire their profile.
  const actionUrl = employerRef
    ? `https://thaihelper.app/profile?message=${encodeURIComponent(employerRef)}`
    : 'https://thaihelper.app/profile';
  // Every family looking for someone like her, in her dashboard.
  const matchesUrl = 'https://thaihelper.app/profile?matches=1';

  // A helper wrote back to one of these mails with "I don't see any work in
  // my profile": "a new job match for you" reads as though a job had been
  // filed somewhere in her account and she had to go find it. Nothing lands
  // in her profile — she reaches a family by writing to them. So the mail
  // says who is looking, and the note under the button says where the work
  // of answering actually happens.
  const button = (label, note) => `
      <div style="text-align:center;margin-bottom:24px;">
        <a href="${actionUrl}" style="display:inline-block;padding:16px 36px;background:#006a62;color:#fff;font-size:16px;font-weight:700;text-decoration:none;border-radius:10px;">
          ${label}
        </a>
        <p style="font-size:12.5px;color:#999;margin:12px 0 0;line-height:1.5;">
          ${note}
        </p>
      </div>`;

  const detailRow = (k1, v1, k2, v2) => `
      <div style="background:#f8faf9;border-radius:12px;padding:20px 24px;margin-bottom:24px;">
        <table style="width:100%;border-collapse:collapse;">
          <tr>
            <td style="padding:6px 0;font-size:13px;color:#999;width:110px;">${k1}</td>
            <td style="padding:6px 0;font-size:14px;color:#1a1a1a;font-weight:600;">${v1}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;font-size:13px;color:#999;">${k2}</td>
            <td style="padding:6px 0;font-size:14px;color:#1a1a1a;">${v2}</td>
          </tr>
        </table>
      </div>`;

  const englishMain = `
      <h1 style="font-size:22px;font-weight:700;color:#1a1a1a;text-align:center;margin:0 0 8px;">
        ${famName} is looking for a ${esc(catEn)} in ${esc(cityLabel)}
      </h1>
      <p style="font-size:15px;color:#666;text-align:center;margin:0 0 24px;line-height:1.5;">
        That's what you do${recipientName ? ', ' + esc(recipientName) : ''} — so you can write to ${famName} directly. The button opens the chat.
      </p>
      ${detailRow('Looking for', esc(catEn), 'Location', esc(cityLabel))}
      ${button(
        `Message ${famName}`,
        `Jobs are not added to your profile — you reach a family by messaging them. <a href="${matchesUrl}" style="color:#006a62;">See every family looking for someone like you</a>.`
      )}`;

  const thaiMain = `
      <h1 style="font-size:22px;font-weight:700;color:#1a1a1a;text-align:center;margin:0 0 8px;">
        ${famName} กำลังมองหา ${esc(catTh)} ใน ${esc(cityLabelTh)}
      </h1>
      <p style="font-size:15px;color:#666;text-align:center;margin:0 0 24px;line-height:1.5;">
        ตรงกับงานที่คุณทำ${recipientName ? ' ' + esc(recipientName) : ''} — คุณส่งข้อความหา ${famName} ได้เลย กดปุ่มด้านล่างเพื่อเปิดแชท
      </p>
      ${detailRow('ต้องการ', esc(catTh), 'พื้นที่', esc(cityLabelTh))}
      ${button(
        `ส่งข้อความหา ${famName}`,
        `งานจะไม่ถูกเพิ่มเข้าไปในโปรไฟล์ของคุณ — คุณติดต่อครอบครัวได้ด้วยการส่งข้อความ <a href="${matchesUrl}" style="color:#006a62;">ดูครอบครัวทั้งหมดที่กำลังมองหาคนแบบคุณ</a>`
      )}`;

  const englishSecondary = `
        <p style="font-size:14px;color:#555;line-height:1.6;margin:0;">
          <strong>${famName} is looking for a ${esc(catEn)} in ${esc(cityLabel)}.</strong><br>
          You can write to her directly —
          <a href="${actionUrl}" style="color:#006a62;">message ${famName}</a>.
        </p>`;

  const thaiSecondary = `
        <p style="font-size:14px;color:#555;line-height:1.6;margin:0;">
          <strong>${famName} กำลังมองหา ${esc(catTh)} ใน ${esc(cityLabelTh)}</strong><br>
          คุณส่งข้อความหาเธอได้โดยตรง —
          <a href="${actionUrl}" style="color:#006a62;">ส่งข้อความหา ${famName}</a>
        </p>`;

  const main = thaiFirst ? thaiMain : englishMain;
  const secondary = thaiFirst ? englishSecondary : thaiSecondary;

  const html = `
<!DOCTYPE html>
<html lang="${thaiFirst ? 'th' : 'en'}">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f8faf9;font-family:'Helvetica Neue',Arial,sans-serif;">
  <div style="max-width:560px;margin:0 auto;padding:40px 24px;">

    <div style="text-align:center;margin-bottom:32px;">
      <span style="font-size:24px;font-weight:800;color:#1a1a1a;">Thai<span style="color:#006a62;">Helper</span></span>
    </div>

    <div style="background:#ffffff;border-radius:16px;padding:40px 32px;box-shadow:0 1px 3px rgba(0,0,0,0.08);">

      <div style="text-align:center;margin-bottom:24px;">
        <span style="display:inline-block;width:56px;height:56px;background:#e6f5f3;border-radius:50%;line-height:56px;font-size:28px;">🎯</span>
      </div>

      ${main}

      <div style="border-top:1px solid #eee;padding-top:20px;margin-top:8px;">
        ${secondary}
      </div>
    </div>

    <div style="text-align:center;margin-top:32px;">
      <p style="font-size:12px;color:#aaa;margin:0;">
        ThaiHelper — Connecting families with trusted household staff in Thailand
      </p>
      <p style="font-size:11px;color:#ccc;margin:8px 0 0;">
        <a href="https://thaihelper.app/privacy" style="color:#aaa;text-decoration:underline;">Privacy</a>
        &nbsp;·&nbsp;
        <a href="https://thaihelper.app/terms" style="color:#aaa;text-decoration:underline;">Terms</a>
      </p>
      ${unsubscribeUrl ? `
      <p style="font-size:11px;color:#ccc;margin:12px 0 0;">
        Don't want match notifications?
        <a href="${unsubscribeUrl}" style="color:#aaa;text-decoration:underline;">Unsubscribe with one click</a>
      </p>
      ` : ''}
    </div>

  </div>
</body>
</html>`;

  const headers = unsubscribeUrl
    ? {
        'List-Unsubscribe': `<${unsubscribeUrl}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      }
    : undefined;

  return resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || 'ThaiHelper <onboarding@resend.dev>',
    to: recipientEmail,
    // Name the family and the job in the subject. "Might be a match" told
    // the reader nothing about what to do with the mail.
    subject: thaiFirst
      ? `${employerFirstName || 'ครอบครัวใหม่'} กำลังมองหา ${catTh} ใน ${cityLabelTh}`
      : `${employerFirstName || 'A family'} in ${cityLabel} is looking for a ${catEn}`,
    html,
    headers,
  });
}

// ─── DIGEST EMAILS ──────────────────────────────────────────────────────────
// Sent by the /api/cron/match-digest job every few days, batching all new
// matches accumulated for one recipient since the last notification.

// helpers param: array of { firstName, category, city }
export async function sendHelperMatchDigestEmail({
  recipientName,
  recipientEmail,
  helpers,
  unsubscribeUrl,
}) {
  if (!helpers || helpers.length === 0) return null;
  const browseUrl = 'https://thaihelper.app/helpers';
  const count = helpers.length;

  const rowsHtml = helpers.map((h) => {
    const cityLabel = formatCity(h.city);
    const catEn = formatCategory(h.category, 'en');
    return `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #eee;">
          <div style="font-size:15px;color:#1a1a1a;font-weight:600;">${esc(h.firstName || 'New helper')}</div>
          <div style="font-size:13px;color:#666;margin-top:2px;">${esc(catEn)} · ${esc(cityLabel)}</div>
        </td>
      </tr>`;
  }).join('');

  const html = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f8faf9;font-family:'Helvetica Neue',Arial,sans-serif;">
  <div style="max-width:560px;margin:0 auto;padding:40px 24px;">
    <div style="text-align:center;margin-bottom:32px;">
      <span style="font-size:24px;font-weight:800;color:#1a1a1a;">Thai<span style="color:#006a62;">Helper</span></span>
    </div>
    <div style="background:#ffffff;border-radius:16px;padding:40px 32px;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
      <div style="text-align:center;margin-bottom:24px;">
        <span style="display:inline-block;width:56px;height:56px;background:#e6f5f3;border-radius:50%;line-height:56px;font-size:28px;">✨</span>
      </div>
      <h1 style="font-size:22px;font-weight:700;color:#1a1a1a;text-align:center;margin:0 0 8px;">
        ${count} new ${count === 1 ? 'match' : 'matches'} for you${recipientName ? ', ' + esc(recipientName) : ''}!
      </h1>
      <p style="font-size:15px;color:#666;text-align:center;margin:0 0 24px;line-height:1.5;">
        Helpers who registered recently and match what you're looking for. Check their profiles to see if any could be a fit.
      </p>
      <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">${rowsHtml}</table>
      <div style="text-align:center;margin-bottom:24px;">
        <a href="${browseUrl}" style="display:inline-block;padding:16px 36px;background:#006a62;color:#fff;font-size:16px;font-weight:700;text-decoration:none;border-radius:10px;">
          Browse helpers
        </a>
      </div>
      <div style="border-top:1px solid #eee;padding-top:20px;margin-top:8px;">
        <p style="font-size:14px;color:#555;line-height:1.6;margin:0;">
          <strong>มีผู้ช่วยใหม่ ${count} คนที่ตรงกับที่คุณต้องการ</strong><br>
          เข้าเว็บไซต์เพื่อดูโปรไฟล์และส่งข้อความได้เลย
        </p>
      </div>
    </div>
    <div style="text-align:center;margin-top:32px;">
      <p style="font-size:12px;color:#aaa;margin:0;">
        ThaiHelper — Connecting families with trusted household staff in Thailand
      </p>
      <p style="font-size:11px;color:#ccc;margin:8px 0 0;">
        <a href="https://thaihelper.app/privacy" style="color:#aaa;text-decoration:underline;">Privacy</a>
        &nbsp;·&nbsp;
        <a href="https://thaihelper.app/terms" style="color:#aaa;text-decoration:underline;">Terms</a>
      </p>
      ${unsubscribeUrl ? `
      <p style="font-size:11px;color:#ccc;margin:12px 0 0;">
        Don't want match notifications?
        <a href="${unsubscribeUrl}" style="color:#aaa;text-decoration:underline;">Unsubscribe with one click</a>
      </p>
      ` : ''}
    </div>
  </div>
</body>
</html>`;

  const headers = unsubscribeUrl
    ? {
        'List-Unsubscribe': `<${unsubscribeUrl}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      }
    : undefined;

  return resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || 'ThaiHelper <onboarding@resend.dev>',
    to: recipientEmail,
    subject: `${count} new ${count === 1 ? 'helper' : 'helpers'} matching what you're looking for`,
    html,
    headers,
  });
}

// employers param: array of { firstName, lookingForCategory, city }
export async function sendEmployerMatchDigestEmail({
  recipientName,
  recipientEmail,
  employers,
  helperRef,
  unsubscribeUrl,
}) {
  if (!employers || employers.length === 0) return null;
  // The invite link rides along in this letter because the dashboard card it
  // comes from (components/InviteFriendCard.jsx) only reaches a helper who
  // logs in, and most of them do not: on 2026-11-25, 159 of 636 listed
  // helpers had been on the site within a fortnight. This is the weekly mail
  // that reaches the rest. Null when the ref or JWT_SECRET is missing, in
  // which case the block is left out rather than linking to a codeless URL
  // that would credit nobody.
  const inviteCode = inviteCodeFor(helperRef);
  // Her own dashboard, filtered to the families who match her — not the
  // public directory, where she would have to rebuild the filter by hand.
  const browseUrl = 'https://thaihelper.app/profile?matches=1';
  const count = employers.length;

  // Each row carries its own way in: a family named in a list is no use if
  // reaching her means going back and searching for the name.
  const rowsHtml = employers.map((e) => {
    const cityLabel = formatCity(e.city);
    const catEn = formatCategory(e.lookingForCategory, 'en');
    const rowUrl = e.ref
      ? `https://thaihelper.app/profile?message=${encodeURIComponent(e.ref)}`
      : browseUrl;
    return `
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid #eee;">
          <div style="font-size:15px;color:#1a1a1a;font-weight:600;">${esc(e.firstName || 'New family')}</div>
          <div style="font-size:13px;color:#666;margin-top:2px;">Looking for ${esc(catEn)} · ${esc(cityLabel)}</div>
          <a href="${rowUrl}" style="display:inline-block;margin-top:6px;font-size:13px;font-weight:700;color:#006a62;text-decoration:none;">Message ${esc(e.firstName || 'this family')} →</a>
        </td>
      </tr>`;
  }).join('');

  const html = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f8faf9;font-family:'Helvetica Neue',Arial,sans-serif;">
  <div style="max-width:560px;margin:0 auto;padding:40px 24px;">
    <div style="text-align:center;margin-bottom:32px;">
      <span style="font-size:24px;font-weight:800;color:#1a1a1a;">Thai<span style="color:#006a62;">Helper</span></span>
    </div>
    <div style="background:#ffffff;border-radius:16px;padding:40px 32px;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
      <div style="text-align:center;margin-bottom:24px;">
        <span style="display:inline-block;width:56px;height:56px;background:#e6f5f3;border-radius:50%;line-height:56px;font-size:28px;">✨</span>
      </div>
      <h1 style="font-size:22px;font-weight:700;color:#1a1a1a;text-align:center;margin:0 0 8px;">
        ${count} ${count === 1 ? 'family is' : 'families are'} looking for someone like you${recipientName ? ', ' + esc(recipientName) : ''}
      </h1>
      <p style="font-size:15px;color:#666;text-align:center;margin:0 0 24px;line-height:1.5;">
        They registered recently and want the work you do. Write to any of them — the family who hears from you first is the one who can answer.
      </p>
      <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">${rowsHtml}</table>
      <div style="text-align:center;margin-bottom:24px;">
        <a href="${browseUrl}" style="display:inline-block;padding:16px 36px;background:#006a62;color:#fff;font-size:16px;font-weight:700;text-decoration:none;border-radius:10px;">
          See all ${count} ${count === 1 ? 'family' : 'families'}
        </a>
        <p style="font-size:12.5px;color:#999;margin:12px 0 0;line-height:1.5;">
          This opens the <strong>Families looking for you</strong> list in your ThaiHelper dashboard. Jobs are not added to your profile — you reach a family by messaging them.
        </p>
      </div>
      <div style="border-top:1px solid #eee;padding-top:20px;margin-top:8px;">
        <p style="font-size:14px;color:#555;line-height:1.6;margin:0;">
          <strong>มี ${count} ครอบครัวกำลังมองหาคนแบบคุณ</strong><br>
          กดปุ่มด้านบนเพื่อดูรายชื่อในแดชบอร์ดของคุณ แล้วส่งข้อความหาครอบครัวได้เลย
          (งานจะไม่ถูกเพิ่มเข้าไปในโปรไฟล์ของคุณ)
        </p>
      </div>
      ${inviteCode ? `
      <div style="border-top:1px solid #eee;padding-top:20px;margin-top:20px;">
        <p style="font-size:14px;color:#555;line-height:1.6;margin:0 0 6px;">
          <strong>Know someone looking for work?</strong><br>
          Send her your link — signing up is free, and families looking for a helper will see her profile.
        </p>
        <p style="font-size:13px;margin:0 0 10px;word-break:break-all;">
          <a href="${inviteUrl(inviteCode, 'en')}" style="color:#006a62;text-decoration:underline;">${inviteUrl(inviteCode, 'en')}</a>
        </p>
        <p style="font-size:14px;color:#555;line-height:1.6;margin:0 0 6px;">
          <strong>รู้จักใครที่กำลังหางานอยู่ไหม</strong><br>
          ส่งลิงก์ของคุณให้เธอ สมัครฟรี แล้วครอบครัวที่กำลังหาผู้ช่วยจะเห็นโปรไฟล์ของเธอ
        </p>
        <p style="font-size:13px;margin:0;word-break:break-all;">
          <a href="${inviteUrl(inviteCode, 'th')}" style="color:#006a62;text-decoration:underline;">${inviteUrl(inviteCode, 'th')}</a>
        </p>
      </div>
      ` : ''}
    </div>
    <div style="text-align:center;margin-top:32px;">
      <p style="font-size:12px;color:#aaa;margin:0;">
        ThaiHelper — Connecting families with trusted household staff in Thailand
      </p>
      <p style="font-size:11px;color:#ccc;margin:8px 0 0;">
        <a href="https://thaihelper.app/privacy" style="color:#aaa;text-decoration:underline;">Privacy</a>
        &nbsp;·&nbsp;
        <a href="https://thaihelper.app/terms" style="color:#aaa;text-decoration:underline;">Terms</a>
      </p>
      ${unsubscribeUrl ? `
      <p style="font-size:11px;color:#ccc;margin:12px 0 0;">
        Don't want match notifications?
        <a href="${unsubscribeUrl}" style="color:#aaa;text-decoration:underline;">Unsubscribe with one click</a>
      </p>
      ` : ''}
    </div>
  </div>
</body>
</html>`;

  const headers = unsubscribeUrl
    ? {
        'List-Unsubscribe': `<${unsubscribeUrl}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      }
    : undefined;

  return resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || 'ThaiHelper <onboarding@resend.dev>',
    to: recipientEmail,
    subject: `${count} ${count === 1 ? 'family is' : 'families are'} looking for someone like you on ThaiHelper`,
    html,
    headers,
  });
}

// ─── NEW RATING: TELL THE HELPER ───────────────────────────────────────────
// Sent when a family posts or edits a rating. Added 2026-09-12: before this,
// a helper had no way of knowing a review about her existed. A suspended
// family had accused one of theft, and she only found out because she went
// looking — then had to hunt down a support address and write to us in a
// second language.
//
// Reply-to is the admin inbox on purpose. A report button in the app would
// reach the helpers who open the app; a reply reaches everyone, including
// someone reading this on a phone in Burmese who will simply hit "reply".
//
// Bilingual EN + TH in one mail — we do not reliably know which she reads.
export async function sendNewRatingNotification({
  recipientName, recipientEmail, employerName, stars, comment, isPublic, minPublicReviews,
  // One-click dispute link (lib/review-dispute.js). Optional: when it is
  // missing the email falls back to "reply and tell us", which is how this
  // worked before 2026-09-16 and still works.
  disputeUrl = null,
}) {
  const name = recipientName || 'there';
  const from = employerName || 'A family';
  const filled = '★'.repeat(stars) + '☆'.repeat(5 - stars);

  const visibility = isPublic
    ? 'This review is visible on your profile.'
    : `This review is NOT on your profile yet. Reviews only become visible once you have ${minPublicReviews}, so that no single family decides how you look to everyone else.`;
  const visibilityTh = isPublic
    ? 'รีวิวนี้แสดงอยู่บนโปรไฟล์ของคุณแล้ว'
    : `รีวิวนี้ยังไม่แสดงบนโปรไฟล์ของคุณ รีวิวจะแสดงเมื่อคุณมีครบ ${minPublicReviews} รายการ เพื่อไม่ให้ครอบครัวเดียวตัดสินภาพลักษณ์ของคุณ`;

  const text = `Hi ${name},

${from} left you a rating on ThaiHelper: ${stars} out of 5.

${comment ? `"${comment}"\n\n` : ''}${visibility}

If this rating is unfair, untrue, or comes from someone you never worked with, tell us:
${disputeUrl ? `${disputeUrl}\n\nOr simply reply to this email.` : 'reply to this email.'}

We read every one, and we do remove reviews that turn out to be false — we have done it before.

You do not need to explain yourself or be polite about it. Just tell us what happened.

Jelena
thaihelper.app

─────────────────────────

สวัสดีค่ะ ${name}

${from} ได้ให้คะแนนคุณใน ThaiHelper: ${stars} จาก 5 คะแนน

${comment ? `"${comment}"\n\n` : ''}${visibilityTh}

หากคะแนนนี้ไม่เป็นธรรม ไม่เป็นความจริง หรือมาจากคนที่คุณไม่เคยทำงานด้วย แจ้งเราได้เลย:
${disputeUrl ? `${disputeUrl}\n\nหรือตอบกลับอีเมลนี้ก็ได้` : 'กรุณาตอบกลับอีเมลนี้'}

เราอ่านทุกฉบับ และเราลบรีวิวที่พิสูจน์ได้ว่าเป็นเท็จจริง ๆ

ไม่ต้องอธิบายยืดยาวหรือเกรงใจ แค่เล่าให้เราฟังว่าเกิดอะไรขึ้น

เจเลน่า
thaihelper.app
`;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f8faf9;font-family:'Helvetica Neue',Arial,sans-serif;">
  <div style="max-width:560px;margin:0 auto;padding:40px 24px;">

    <div style="text-align:center;margin-bottom:32px;">
      <span style="font-size:24px;font-weight:800;color:#1a1a1a;">Thai<span style="color:#006a62;">Helper</span></span>
    </div>

    <div style="background:#ffffff;border-radius:16px;padding:40px 32px;box-shadow:0 1px 3px rgba(0,0,0,0.08);">

      <h1 style="font-size:22px;font-weight:700;color:#1a1a1a;margin:0 0 8px;">
        ${esc(from)} rated you
      </h1>
      <div style="font-size:24px;color:#F4A261;letter-spacing:2px;margin:0 0 20px;">${filled}</div>

      ${comment ? `<blockquote style="margin:0 0 20px;padding:12px 16px;border-left:3px solid #e5e7eb;background:#f9fafb;border-radius:8px;font-size:15px;color:#374151;">${esc(comment)}</blockquote>` : ''}

      <p style="font-size:14px;color:#666;line-height:1.6;margin:0 0 24px;">${esc(visibility)}</p>

      <div style="border-left:4px solid #F4A261;background:#fff8f0;padding:14px 16px;border-radius:8px;">
        <p style="margin:0;font-size:14px;color:#7a5330;line-height:1.6;">
          <strong style="color:#8a4b12;">Is this rating unfair or untrue?</strong><br>
          Tell us — especially if it comes from someone you never worked with. We read every one, and we do remove reviews that turn out to be false.
        </p>
        ${disputeUrl ? `<div style="margin-top:12px;">
          <a href="${disputeUrl}" style="display:inline-block;background:#8a4b12;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px;font-size:14px;font-weight:700;">This review is not true</a>
        </div>` : ''}
      </div>

      <hr style="border:none;border-top:1px solid #e5e7eb;margin:28px 0;">

      <h2 style="font-size:17px;font-weight:700;color:#1a1a1a;margin:0 0 12px;">${esc(from)} ให้คะแนนคุณ</h2>
      ${comment ? `<blockquote style="margin:0 0 16px;padding:12px 16px;border-left:3px solid #e5e7eb;background:#f9fafb;border-radius:8px;font-size:15px;color:#374151;">${esc(comment)}</blockquote>` : ''}
      <p style="font-size:14px;color:#666;line-height:1.7;margin:0 0 20px;">${esc(visibilityTh)}</p>
      <div style="border-left:4px solid #F4A261;background:#fff8f0;padding:14px 16px;border-radius:8px;">
        <p style="margin:0;font-size:14px;color:#7a5330;line-height:1.7;">
          <strong style="color:#8a4b12;">คะแนนนี้ไม่เป็นธรรมหรือไม่จริงใช่ไหม?</strong><br>
          แจ้งเราได้เลย โดยเฉพาะหากมาจากคนที่คุณไม่เคยทำงานด้วย เราอ่านทุกฉบับ และเราลบรีวิวที่เป็นเท็จจริง ๆ
        </p>
        ${disputeUrl ? `<div style="margin-top:12px;">
          <a href="${disputeUrl}" style="display:inline-block;background:#8a4b12;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px;font-size:14px;font-weight:700;">รีวิวนี้ไม่เป็นความจริง</a>
        </div>` : ''}
      </div>

      <p style="font-size:14px;color:#666;margin:24px 0 0;">Jelena<br>thaihelper.app</p>
    </div>
  </div>
</body>
</html>`;

  return resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || 'ThaiHelper <onboarding@resend.dev>',
    to: recipientEmail,
    replyTo: ADMIN_EMAIL,
    subject: `${from} rated you on ThaiHelper / ${from} ให้คะแนนคุณใน ThaiHelper`,
    text,
    html,
  });
}
