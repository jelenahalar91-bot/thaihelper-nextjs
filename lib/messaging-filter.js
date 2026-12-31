// Detects contact info that would let users continue the conversation off-platform.
// We block these in messages so all communication stays on thaihelper.app.
//
// Caught patterns:
//   - URLs (https://, http://, www.) and bare domains (line.me, wa.me, t.me, etc.)
//   - Email addresses
//   - Phone numbers — any sequence with 7+ digits using common phone separators
//     (space, dash, parens, leading +). Dots are NOT treated as separators so
//     European date formats (15.05.2026) and decimals stay readable.

const URL_RE = /(?:https?:\/\/|www\.)\S+/gi;
const BARE_DOMAIN_RE = /\b[a-z0-9-]+\.(?:com|net|org|app|me|co|io|info|biz|us|uk|de|th|fr|es|jp|cn|sg|my|ph|au|ca|nz|nl|se|no|dk|fi|ch|at|be|cz|pl|ru|kr|in|id|vn|tw|hk)(?:\/\S*)?\b/gi;
const EMAIL_RE = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/gi;
const PHONE_RE = /(?:\+?\d[\d\s\-\(\)]{5,}\d)/g;

// A year followed by a bracket: "20 Feb 2027 (3 weeks)", and the same date in
// the Thai calendar, "2570 (3 สัปดาห์)". PHONE_RE reads "2570 (3" as seven
// characters of phone number. On 2026-12-30 that counted a family in Chiang
// Mai as having shared contact details in 22 conversations when it had shared
// none, on its way to the limit that refuses messages.
const YEAR_BRACKET_RE = /^(?:19|20|25)\d{2}\s*\(\d{0,2}$/;

export function findContactInfo(text) {
  if (typeof text !== 'string' || !text) return [];
  const hits = [];
  for (const re of [URL_RE, BARE_DOMAIN_RE, EMAIL_RE, PHONE_RE]) {
    const matches = text.match(re);
    if (matches) hits.push(...matches.filter((m) => !YEAR_BRACKET_RE.test(m)));
  }
  return hits;
}

export function hasContactInfo(text) {
  return findContactInfo(text).length > 0;
}
