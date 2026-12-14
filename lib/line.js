/**
 * LINE Messaging API wrapper.
 *
 * Used to:
 *   - push notifications to a user (sendPush)
 *   - reply to incoming webhook events (sendReply)
 *   - verify webhook signatures so attackers can't spoof events
 *
 * Env vars (set in Vercel):
 *   LINE_CHANNEL_ACCESS_TOKEN  — long-lived token from Messaging API tab
 *   LINE_CHANNEL_SECRET        — Channel secret from Basic settings
 *   LINE_OA_BASIC_ID           — public bot id like "@thaihelper" (used to
 *                                 build add-friend QR URLs)
 *
 * If the access token is missing we log + no-op rather than throwing —
 * keeps the app running in dev without a configured LINE account.
 */

import crypto from 'crypto';

const PUSH_URL  = 'https://api.line.me/v2/bot/message/push';
const REPLY_URL = 'https://api.line.me/v2/bot/message/reply';

function getToken() {
  const t = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!t) console.warn('[line] LINE_CHANNEL_ACCESS_TOKEN missing — push/reply will no-op');
  return t || null;
}

// The free tier is 300 pushes a month and the weekly digest needs more than
// that on its own. Once the month is spent, every further push comes back
// 429 "You have reached your monthly limit" — 59 of them between 2026-09-28
// and 2026-11-23, each one a round trip and a line in the error report that
// looks like a fault and is not one.
//
// So the first 429 stops the rest: a run that has hit the ceiling will not
// hit it again 200 more times. The flag lives in module scope, which means
// it lasts as long as the warm function instance and no longer — nothing has
// to remember to clear it when the quota refills on the first of the month.
//
// Replies are unaffected and deliberately not gated: sendReply answers a
// message someone just sent the bot, and LINE does not charge quota for it.
let monthlyQuotaSpent = false;

export function lineQuotaSpent() {
  return monthlyQuotaSpent;
}

/**
 * Send a push notification to a single LINE userId.
 * Returns { ok: boolean, error?: string }.
 */
export async function sendPush(lineUserId, messages) {
  const token = getToken();
  if (!token) return { ok: false, error: 'LINE not configured' };
  if (!lineUserId) return { ok: false, error: 'missing lineUserId' };

  if (monthlyQuotaSpent) return { ok: false, error: 'LINE monthly quota spent' };

  const msgs = Array.isArray(messages) ? messages : [messages];

  try {
    const r = await fetch(PUSH_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ to: lineUserId, messages: msgs }),
    });
    if (!r.ok) {
      const body = await r.text().catch(() => '');
      // 429 is the monthly ceiling, not rate limiting per second: LINE's
      // own wording. Latch it so the rest of this run stops asking.
      if (r.status === 429 && /monthly limit/i.test(body)) {
        monthlyQuotaSpent = true;
        console.warn('[line] monthly push quota spent — no further pushes this run');
        return { ok: false, error: 'LINE monthly quota spent' };
      }
      console.error('[line] push failed:', r.status, body);
      return { ok: false, error: `push ${r.status}: ${body.slice(0, 200)}` };
    }
    return { ok: true };
  } catch (e) {
    console.error('[line] push threw:', e);
    return { ok: false, error: e.message };
  }
}

/**
 * Reply to a webhook event using its replyToken (free of message quota).
 * replyToken expires ~1 minute after the event so call this synchronously.
 */
export async function sendReply(replyToken, messages) {
  const token = getToken();
  if (!token) return { ok: false, error: 'LINE not configured' };
  if (!replyToken) return { ok: false, error: 'missing replyToken' };

  const msgs = Array.isArray(messages) ? messages : [messages];

  try {
    const r = await fetch(REPLY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ replyToken, messages: msgs }),
    });
    if (!r.ok) {
      const body = await r.text().catch(() => '');
      console.error('[line] reply failed:', r.status, body);
      return { ok: false, error: `reply ${r.status}: ${body.slice(0, 200)}` };
    }
    return { ok: true };
  } catch (e) {
    console.error('[line] reply threw:', e);
    return { ok: false, error: e.message };
  }
}

/**
 * Verify the X-Line-Signature header on a webhook request.
 * LINE signs the raw request body with HMAC-SHA256 using channel secret.
 * Caller must pass the EXACT raw body bytes (a string is fine if utf-8).
 */
export function verifySignature(rawBody, signature) {
  const secret = process.env.LINE_CHANNEL_SECRET;
  if (!secret) {
    console.warn('[line] LINE_CHANNEL_SECRET missing — webhook signature check disabled');
    return false;
  }
  if (!signature) return false;

  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('base64');

  // Constant-time compare to prevent timing attacks.
  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected),
      Buffer.from(signature)
    );
  } catch {
    return false;
  }
}

/**
 * Build the "Add @thaihelper as friend" deep link / QR target.
 * Use this URL as the data inside a QR code, or as an `https:` link the
 * user can tap on mobile.
 */
export function getAddFriendUrl() {
  const id = process.env.LINE_OA_BASIC_ID || '';
  // basic-id format like "@thaihelper" — strip leading @ for the URL slug
  const slug = id.replace(/^@/, '');
  if (!slug) return '';
  return `https://line.me/R/ti/p/@${slug}`;
}

/**
 * Build a short link/text payload that helpers will be told to send to
 * the bot after adding it as a friend. The webhook parses this and
 * connects the LINE userId to the helper/employer record.
 */
export function buildLinkMessage(token) {
  return `link ${token}`;
}

/**
 * Parse an incoming text message; returns the link token if the message
 * matches the format "link XXXXXXXX", else null.
 */
export function parseLinkMessage(text) {
  if (typeof text !== 'string') return null;
  const m = text.trim().match(/^link\s+([A-Za-z0-9]{6,16})$/i);
  return m ? m[1].toLowerCase() : null;
}

/**
 * Generate a short, easy-to-type link token. 8 hex chars = 4 bytes of
 * entropy — fine for a 30-minute window since the bot only accepts it
 * paired with a freshly-added LINE userId.
 */
export function generateLinkToken() {
  return crypto.randomBytes(4).toString('hex');
}

/**
 * Format common message templates so callers can send a notification
 * with one line of code.
 *
 * `lang` can be 'en', 'th', or 'both'. Webhook replies use 'both' because
 * we don't know the LINE user's UI language at the time of the event.
 * Push notifications (where we know the recipient's preference) use 'en'/'th'.
 */
const SEP = '\n\n— — —\n\n';

export const templates = {
  newMessage: ({ senderName, snippet, lang = 'en' }) => {
    const copy = {
      en: {
        title: '💬 New message on ThaiHelper',
        body: `${senderName} just wrote you:\n"${(snippet || '').slice(0, 140)}"\n\nReply: https://thaihelper.app/profile`,
      },
      th: {
        title: '💬 ข้อความใหม่บน ThaiHelper',
        body: `${senderName} เพิ่งส่งข้อความถึงคุณ:\n"${(snippet || '').slice(0, 140)}"\n\nตอบกลับ: https://thaihelper.app/profile`,
      },
      my: {
        title: "💬 ThaiHelper မှာ မက်ဆေ့ချ်အသစ်",
        body: `${senderName} က ခင်ဗျားကို စာရေးလိုက်ပါပြီ-
"${(snippet || '').slice(0, 140)}"

ပြန်ကြားချက်- https://thaihelper.app/profile`,
      },
    };
    const render = (c) => `${c.title}\n\n${c.body}`;
    const text = lang === 'both'
      ? `${render(copy.th)}${SEP}${render(copy.en)}`
      : render(copy[lang] || copy.en);
    return [{ type: 'text', text }];
  },

  linkSuccess: ({ lang = 'en' }) => {
    const copy = {
      en: '✓ Connected! You will now receive instant LINE notifications when families message you on ThaiHelper.',
      th: '✓ เชื่อมต่อแล้ว! คุณจะได้รับการแจ้งเตือน LINE ทันทีเมื่อมีครอบครัวส่งข้อความบน ThaiHelper',
      my: "✓ ချိတ်ဆက်ပြီးပါပြီ။ မိသားစုများက ThaiHelper မှာ သင့်ထံ မက်ဆေ့ခ်ျပို့တဲ့အခါ LINE အကြောင်းကြားချက်တွေကို ချက်ချင်းရရှိပါမယ်။",
    };
    const text = lang === 'both' ? `${copy.th}${SEP}${copy.en}` : (copy[lang] || copy.en);
    return [{ type: 'text', text }];
  },

  linkInvalidToken: ({ lang = 'en' }) => {
    const copy = {
      en: 'That link code is not valid or has expired. Open your ThaiHelper profile and request a new one.',
      th: 'รหัสลิงก์นี้ไม่ถูกต้องหรือหมดอายุแล้ว กรุณาเปิดโปรไฟล์ ThaiHelper และขอรหัสใหม่',
      my: "ထိုလင့်ခ်ကုဒ်သည် အကျုံးမဝင်ပါ သို့မဟုတ် သက်တမ်းကုန်ဆုံးသွားပါပြီ။ သင့် ThaiHelper ပရိုဖိုင်ကိုဖွင့်ပြီး အသစ်တစ်ခုတောင်းဆိုပါ။",
    };
    const text = lang === 'both' ? `${copy.th}${SEP}${copy.en}` : (copy[lang] || copy.en);
    return [{ type: 'text', text }];
  },

  followGreeting: ({ lang = 'en' }) => {
    const copy = {
      en: 'Welcome to ThaiHelper notifications! 🔔\n\nTo finish connecting, open your ThaiHelper profile and copy the "link XXXX" code shown there, then paste it here.',
      th: 'ยินดีต้อนรับสู่การแจ้งเตือน ThaiHelper! 🔔\n\nเปิดโปรไฟล์ ThaiHelper ของคุณ คัดลอกรหัส "link XXXX" และส่งมาที่นี่เพื่อเชื่อมต่อ',
      my: "ThaiHelper အသိပေးချက်များသို့ ကြိုဆိုပါတယ်။ 🔔\n\nချိတ်ဆက်မှုကို အပြီးသတ်ရန်အတွက် သင့် ThaiHelper ပရိုဖိုင်ကို ဖွင့်ပြီး ထိုနေရာတွင် ပြသထားသော \"လင့်ခ် XXXX\" ကုဒ်ကို ကူးယူပြီးနောက် ဤနေရာတွင် ကူးထည့်ပါ။",
    };
    const text = lang === 'both' ? `${copy.th}${SEP}${copy.en}` : (copy[lang] || copy.en);
    return [{ type: 'text', text }];
  },

  // Sent to a HELPER when a new employer registers in the same city looking
  // for the helper's category. categoryLabel should be the friendly label
  // (e.g. "Nanny & Babysitter"), not the raw slug.
  newJobMatch: ({ city, categoryLabel, lang = 'both' }) => {
    const copy = {
      en: {
        title: '🔔 A family is looking for you on ThaiHelper',
        body: `A new family in ${city} is looking for a ${categoryLabel}.\n\nYou reach them by messaging them — open the families looking for you:\nhttps://thaihelper.app/profile?matches=1`,
      },
      th: {
        title: '🔔 มีครอบครัวกำลังมองหาคุณบน ThaiHelper',
        body: `ครอบครัวใหม่ใน${city}กำลังมองหา ${categoryLabel}\n\nคุณติดต่อได้ด้วยการส่งข้อความ — เปิดรายชื่อครอบครัวที่กำลังมองหาคุณ:\nhttps://thaihelper.app/profile?matches=1`,
      },
      my: {
        title: "🔔 မိသားစုတစ်စုက ThaiHelper မှာ သင့်ကို ရှာဖွေနေပါတယ်",
        body: `${city} မှာရှိတဲ့ မိသားစုအသစ်တစ်စုက ${categoryLabel} ကို ရှာဖွေနေပါတယ်။

သင်က သူတို့ကို မက်ဆေ့ခ်ျပို့ခြင်းဖြင့် ဆက်သွယ်နိုင်ပါတယ် — သင့်ကို ရှာဖွေနေတဲ့ မိသားစုတွေကို ဖွင့်ပါ-
https://thaihelper.app/profile?matches=1`,
      },
    };
    const render = (c) => `${c.title}\n\n${c.body}`;
    const text = lang === 'both'
      ? `${render(copy.th)}${SEP}${render(copy.en)}`
      : render(copy[lang] || copy.en);
    return [{ type: 'text', text }];
  },

  // Sent to an EMPLOYER when a new helper registers in the same city in
  // a category the employer is looking for.
  newHelperMatch: ({ city, categoryLabel, lang = 'both' }) => {
    const copy = {
      en: {
        title: '🔔 New helper match on ThaiHelper',
        body: `A new ${categoryLabel} just registered in ${city}.\n\nBrowse helpers to see if it's a fit:\nhttps://thaihelper.app/helpers`,
      },
      th: {
        title: '🔔 มีผู้ช่วยใหม่ที่ตรงกับคุณบน ThaiHelper',
        body: `${categoryLabel}คนใหม่เพิ่งสมัครใน${city}\n\nดูรายชื่อผู้ช่วยเพื่อเช็คว่าเหมาะกับคุณไหม:\nhttps://thaihelper.app/helpers`,
      },
      my: {
        title: "🔔 ThaiHelper မှာ အကူအညီပေးသူ ပွဲစဉ်အသစ်",
        body: `${categoryLabel} အသစ်တစ်ခု ${city} မှာ မှတ်ပုံတင်ထားပါတယ်။

သင့်တော်မှုရှိမရှိ helpers တွေကို ကြည့်ရှုပါ-
https://thaihelper.app/helpers`,
      },
    };
    const render = (c) => `${c.title}\n\n${c.body}`;
    const text = lang === 'both'
      ? `${render(copy.th)}${SEP}${render(copy.en)}`
      : render(copy[lang] || copy.en);
    return [{ type: 'text', text }];
  },

  // Digest sent to a HELPER from the cron — multiple new employer matches
  // accumulated since the last notification.
  jobMatchDigest: ({ count, lang = 'both' }) => {
    const copy = {
      en: {
        title: `🔔 ${count} ${count === 1 ? 'family is' : 'families are'} looking for you on ThaiHelper`,
        body: `${count} ${count === 1 ? 'family has' : 'new families have'} registered recently looking for someone like you.\n\nSee them and message them:\nhttps://thaihelper.app/profile?matches=1`,
      },
      th: {
        title: `🔔 มี ${count} ครอบครัวกำลังมองหาคุณบน ThaiHelper`,
        body: `มีครอบครัว ${count} ครอบครัวเพิ่งสมัครและกำลังมองหาคนแบบคุณ\n\nดูรายชื่อและส่งข้อความได้เลย:\nhttps://thaihelper.app/profile?matches=1`,
      },
      my: {
        title: `🔔 ${count} ${count === 1 ? 'family is' : 'families are'} ThaiHelper မှာ သင့်ကို ရှာနေပါတယ်`,
        body: `${count} ${count === 1 ? 'family has' : 'new families have'} မကြာသေးမီက မှတ်ပုံတင်ပြီး သင့်လိုလူကို ရှာဖွေနေပါတယ်။

သူတို့ကို ကြည့်ပြီး မက်ဆေ့ချ်ပို့ပါ-
https://thaihelper.app/profile?matches=1`,
      },
    };
    const render = (c) => `${c.title}\n\n${c.body}`;
    const text = lang === 'both'
      ? `${render(copy.th)}${SEP}${render(copy.en)}`
      : render(copy[lang] || copy.en);
    return [{ type: 'text', text }];
  },

  // Digest sent to an EMPLOYER from the cron — multiple new helper matches
  // accumulated since the last notification.
  helperMatchDigest: ({ count, lang = 'both' }) => {
    const copy = {
      en: {
        title: `🔔 ${count} new ${count === 1 ? 'helper' : 'helpers'} on ThaiHelper`,
        body: `${count} ${count === 1 ? 'helper has' : 'new helpers have'} registered recently matching what you're looking for.\n\nBrowse helpers:\nhttps://thaihelper.app/helpers`,
      },
      th: {
        title: `🔔 มีผู้ช่วยใหม่ ${count} คนบน ThaiHelper`,
        body: `มีผู้ช่วย ${count} คนเพิ่งสมัครและตรงกับที่คุณมองหา\n\nดูรายชื่อ:\nhttps://thaihelper.app/helpers`,
      },
      my: {
        title: `🔔 ThaiHelper မှာ ${count} အသစ် ${count === 1 ? 'helper' : 'helpers'}`,
        body: `${count} ${count === 1 ? 'helper has' : 'new helpers have'} မကြာသေးမီက သင်ရှာဖွေနေသည့်အရာနှင့် ကိုက်ညီသော မှတ်ပုံတင်ထားပါသည်။

အကူအညီပေးသူများကို ကြည့်ရှုပါ-
https://thaihelper.app/helpers`,
      },
    };
    const render = (c) => `${c.title}\n\n${c.body}`;
    const text = lang === 'both'
      ? `${render(copy.th)}${SEP}${render(copy.en)}`
      : render(copy[lang] || copy.en);
    return [{ type: 'text', text }];
  },
};
