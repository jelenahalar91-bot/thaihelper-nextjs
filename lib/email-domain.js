// Is there a mailbox behind this address, or only a typo?
//
// WHY THIS EXISTS. On 2026-12-04 one helper signed up twice inside eleven
// minutes: once as "alinasbd12@gmail.coma", once as "alinasbd12@gmail.com".
// Both bounced. Resend then put the second address on its suppression list,
// so the eight verification links she asked for over the next day were never
// sent at all — the API reports them as "suppressed", the app told her "we
// just sent you a new link", and the account stayed unverified for good.
// Everything behind email_verified (sending a message, verifying a phone)
// was shut to her, with no way out from inside the product.
//
// A bounce is cheap to prevent and impossible to undo, so the check belongs
// at the one moment the address is still editable: signup.
//
// WHAT IT DOES NOT DO. It cannot tell whether a mailbox exists — only
// whether the domain can receive mail at all. "alinasbd12@gmail.com" is
// well-formed and gmail.com accepts mail, so this would have let it through;
// only the typo domain is caught here. That is the honest limit, and it is
// still the difference between four accounts and three.

import { promises as dns } from 'dns';

// Deliberately loose: the point is to catch "no @" and stray spaces, not to
// relitigate RFC 5322. The domain check below is the one that decides.
const SHAPE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

// Domains our helpers and families actually use. Used only to word the error
// — "did you mean gmail.com?" — never to reject on its own, because plenty of
// real domains sit one keystroke from these (email.com vs gmail.com).
const COMMON_DOMAINS = [
  'gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'icloud.com',
  'live.com', 'me.com', 'msn.com', 'protonmail.com', 'aol.com',
  'windowslive.com', 'ymail.com', 'hotmail.co.th', 'yahoo.co.th',
];

function editDistance(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(
        prev[j] + 1,
        prev[j - 1] + 1,
        diag + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
      diag = tmp;
    }
  }
  return prev[b.length];
}

/** The common domain this one is probably a slip of, or null. */
export function suggestDomain(domain) {
  if (COMMON_DOMAINS.includes(domain)) return null;
  for (const candidate of COMMON_DOMAINS) {
    if (editDistance(domain, candidate) <= 2) return candidate;
  }
  return null;
}

async function withTimeout(promise, ms) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('dns_timeout')), ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Can this domain receive mail?
 *
 * Fails OPEN on anything that is not a clear "no such domain": a DNS timeout
 * or a server error must never cost us a signup, because the cost of a wrong
 * reject (a helper turned away at the door) is far worse than the cost of a
 * wrong accept (one bounced email).
 *
 * @returns {Promise<null | { error: string, suggestion?: string }>}
 */
export async function emailDeliveryError(email) {
  const address = String(email || '').trim().toLowerCase();
  if (!SHAPE.test(address)) return { error: 'invalid_email' };

  const domain = address.slice(address.lastIndexOf('@') + 1);
  const suggestion = suggestDomain(domain) || undefined;

  let hasMailHost = true;
  try {
    const mx = await withTimeout(dns.resolveMx(domain), 2000);
    hasMailHost = Array.isArray(mx) && mx.length > 0;
    if (!hasMailHost) {
      // No MX is legal — the A record is the fallback mail host (RFC 5321).
      const a = await withTimeout(dns.resolve4(domain), 2000);
      hasMailHost = Array.isArray(a) && a.length > 0;
    }
  } catch (err) {
    // ENOTFOUND / NXDOMAIN: the domain does not exist. Anything else —
    // timeout, SERVFAIL, our own network — is our problem, not the user's.
    if (err.code === 'ENOTFOUND' || err.code === 'ENODATA') {
      try {
        const a = await withTimeout(dns.resolve4(domain), 2000);
        hasMailHost = Array.isArray(a) && a.length > 0;
      } catch {
        hasMailHost = false;
      }
    } else {
      return null;
    }
  }

  if (hasMailHost) return null;
  return { error: 'email_undeliverable', ...(suggestion ? { suggestion } : {}) };
}
