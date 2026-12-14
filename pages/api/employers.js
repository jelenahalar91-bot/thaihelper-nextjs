// GET /api/employers — Public employer browse list
//
// Returns ALL employers from employer_accounts, including ones that
// haven't verified their email yet (since 2026-06-11): jobs should be
// visible to helpers immediately after signup so the marketplace looks
// alive and helpers can reach out. Verification is enforced at login
// instead (see /api/employer-auth). We no longer surface
// employer_registrations (legacy quote-request leads) — those users
// only filled out a "request a quote" form and never consented to
// being listed publicly. Strips sensitive info (email, phone).
// Shape mirrors /api/helpers for consistency.

import { getServiceSupabase, selectAll } from '../../lib/supabase';
import { isPubliclyListable, hiddenForMissingJobText, hiddenForInactivity } from '../../lib/access';
import { areaFieldsLatin } from '../../lib/constants/areas';

function toPublicCard(row) {
  return {
    ref: row.employer_ref || null,
    firstName: row.first_name || '',
    lastName: row.last_name ? row.last_name.charAt(0) + '.' : '',
    city: row.city || '',
    ...areaFieldsLatin(row),
    lookingFor: row.looking_for || '',
    neededSkills: row.needed_skills || '',
    scheduleDays: row.schedule_days || '',
    scheduleTime: row.schedule_time || '',
    duration: row.duration || '',
    childAgeGroups: row.child_age_groups || '',
    jobDescription: row.job_description || '',
    jobDescriptionEn: row.job_description_en || '',
    jobDescriptionMy: row.job_description_my || '',
    jobDetails: row.job_details || null,
    photo: row.photo_url || '',
    arrangementPreference: row.arrangement_preference || null,
    startTiming: row.start_timing || null,
    preferredAgeRange: row.preferred_age_range || null,
    searchStatus: row.search_status || 'searching',
    source: 'account',
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
    lastActiveAt: row.last_login_at || null,
    // Booleans, never the number itself — this response is public and
    // unauthenticated. What a reader needs is "someone answered an SMS at a
    // real number", not the number.
    phoneVerified: !!row.phone_verified_at,
    lineVerified: !!row.line_linked_at,
  };
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const supabase = getServiceSupabase();

    // Paged. Only ~190 families today, but /api/helpers hit the silent
    // 1000-row ceiling the week it crossed it, and this list is built the
    // same way. See selectAll() in lib/supabase.js.
    const { data: accounts, error: accErr } = await selectAll(() =>
      supabase
        .from('employer_accounts')
        .select(
          'employer_ref, first_name, last_name, city, area, area_slugs, ' +
          'looking_for, needed_skills, schedule_days, schedule_time, duration, ' +
          'child_age_groups, arrangement_preference, start_timing, preferred_age_range, ' +
          'job_description, job_description_en, job_description_my, job_details, photo_url, search_status, status, created_at, updated_at, ' +
          // Same trust signals helpers already publish on their cards
          // (pages/api/helpers.js). A helper deciding whether to answer a
          // stranger needs these more than a family does: every scam this
          // platform has had ran family -> helper.
          'last_login_at, phone_verified_at, line_linked_at'
        )
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
    );

    if (accErr) {
      console.error('Employer accounts list error:', accErr);
      return res.status(500).json({ error: 'Failed to load employers' });
    }

    // Drop employers who set themselves to 'hidden', and families staff have
    // stopped. Until now only the first filter existed: every suspended
    // account happened to be 'hidden' too, because whoever suspended it set
    // both by hand. That is a habit, not a guarantee — suspend one family and
    // forget the second column and a scam listing stays in the directory.
    // /api/helpers has filtered its side since the status column landed.
    //
    // Both filtered in JS (not the query) so pre-migration rows with a NULL
    // search_status or status are kept — a Postgres `.neq()` drops NULLs, and
    // only an explicit 'suspended' should deny (same reasoning as
    // hasActiveAccess in lib/access.js).
    const employers = (accounts || [])
      .filter((row) => row.search_status !== 'hidden'
        && isPubliclyListable(row)
        && !hiddenForMissingJobText(row)
        // A family that has not opened the site in three months is a dead end
        // for the helper who writes to it, exactly as a dormant helper is for
        // the family. Derived, so logging back in re-lists them.
        && !hiddenForInactivity(row))
      .map(toPublicCard);

    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    return res.status(200).json({ employers });
  } catch (err) {
    console.error('Employers list error:', err);
    return res.status(500).json({ error: 'Failed to load employers' });
  }
}
