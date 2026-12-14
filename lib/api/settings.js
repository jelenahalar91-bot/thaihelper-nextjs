/**
 * Client-side API functions for user settings.
 */

export async function fetchSettings() {
  const res = await fetch('/api/settings');
  if (res.status === 401) return { preferred_language: 'en' };
  return res.json();
}

/**
 * Set the language incoming chat messages get translated into.
 *
 * This went missing for a while ("translation deferred to later phase") and
 * the value was only ever written once, at registration, derived from the
 * languages a helper ticked. That was survivable while the choice was
 * English or Thai. It stopped being survivable when Burmese was added on
 * 2026-12-09: every helper who signed up before that date has 'th' or 'en'
 * stored and no way to say otherwise.
 */
export async function updateLanguagePreference(preferred_language) {
  const res = await fetch('/api/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ preferred_language }),
  });
  if (!res.ok) throw new Error('Failed to save language preference');
  return res.json();
}
