// Dates in a chat. Spelled-out months, and the Gregorian calendar in Thai:
// a bare th-TH date comes back in the Buddhist era (2569).
const LOCALES = { en: 'en-GB', th: 'th-TH-u-ca-gregory', my: 'my-MM' };
const TODAY = { en: 'Today', th: 'วันนี้', my: 'ဒီနေ့' };
const YESTERDAY = { en: 'Yesterday', th: 'เมื่อวาน', my: 'မနေ့က' };

function dayKey(date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

/** True when two timestamps fall on the same local calendar day. */
export function isSameDay(a, b) {
  return !!a && !!b && dayKey(new Date(a)) === dayKey(new Date(b));
}

/** "Today", "Yesterday", "Mon 14 December" — with the year once it differs. */
export function formatDay(iso, lang = 'en', { short = false } = {}) {
  if (!iso) return '';
  const date = new Date(iso);
  const now = new Date();
  if (isSameDay(date, now)) return TODAY[lang] || TODAY.en;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(date, yesterday)) return YESTERDAY[lang] || YESTERDAY.en;
  return date.toLocaleDateString(LOCALES[lang] || LOCALES.en, {
    weekday: short ? undefined : 'short',
    day: 'numeric',
    month: short ? 'short' : 'long',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  });
}

export function formatClock(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
