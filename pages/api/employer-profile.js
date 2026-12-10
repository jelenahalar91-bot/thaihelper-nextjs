// GET  /api/employer-profile — Get the current employer's profile
// PUT  /api/employer-profile — Update the current employer's profile
// DELETE /api/employer-profile — Permanently delete the employer account

import { getEmployerSession, clearSessionCookie } from '../../lib/auth';
import { getServiceSupabase } from '../../lib/supabase';
import { notifyHelpersOfNewEmployer } from '../../lib/match-notifications';
import { translateToEnglish, translateToBurmese } from '../../lib/translate';
import { looksLikeFullAddress } from '../../lib/address-guard';
import { buildJobDetailsPatch, missingJobTexts, MIN_TEXT_LENGTH } from '../../lib/employer-job-details';
import { VALID_CITY_SLUGS, toCitySlug } from '../../lib/constants/cities';
import { areaFieldsLatin, resolveAreaInput, touchesArea } from '../../lib/constants/areas';

const EDITABLE_FIELDS = [
  'first_name',
  'last_name',
  'phone',
  'city',
  'area',
  'looking_for',
  'needed_skills',
  'schedule_days',
  'schedule_time',
  'duration',
  'child_age_groups',
  'arrangement_preference',
  'start_timing',
  'preferred_age_range',
  'job_description',
  'preferred_language',
  'notify_on_message',
  'search_status',
];

// Employer hiring status — see scripts/supabase-employer-search-status.sql.
const SEARCH_STATUS_VALUES = ['searching', 'paused', 'hidden'];

// Fields that may arrive as either an array (from chip toggles) or a CSV
// string. We normalise both into a comma-separated string for storage so
// reads always look the same.
const ARRAY_OR_CSV_FIELDS = ['looking_for', 'needed_skills', 'schedule_days', 'schedule_time', 'child_age_groups'];

const ARRANGEMENT_VALUES = ['live_in', 'live_out', 'either'];

// See scripts/supabase-employer-start-timing.sql.
const START_TIMING_VALUES = ['immediate', 'within_2_weeks', 'within_1_month', 'flexible'];

export default async function handler(req, res) {
  const session = await getEmployerSession(req);
  if (!session) return res.status(401).json({ error: 'Not authenticated' });

  const supabase = getServiceSupabase();
  const { ref } = session;

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('employer_accounts')
      .select(
        'employer_ref, first_name, last_name, email, phone, city, area, area_slugs, ' +
        'looking_for, needed_skills, schedule_days, schedule_time, duration, ' +
        'child_age_groups, arrangement_preference, start_timing, preferred_age_range, ' +
        'job_description, job_details, preferred_language, photo_url, notify_on_message, ' +
        'search_status, ' +
        'access_until, access_tier, email_verified, created_at, last_login_at, ' +
        // Phone-verification fields (added 2026-06-09).
        'phone_number, phone_country_code, phone_verified_at, ' +
        'phone_verified_channel, line_linked_at'
      )
      .eq('employer_ref', ref)
      .single();

    if (error || !data) {
      console.error('Employer profile load error:', error);
      return res.status(404).json({ error: 'Employer not found' });
    }

    // `area` stays the finished line (clicked area + "Other" text): it is
    // what the shipped app shows and sends back. The web form edits the two
    // parts, area_slugs and area_other.
    const shown = areaFieldsLatin(data);
    return res.status(200).json({
      success: true,
      profile: { ...data, area_other: data.area || '', area: shown.area, area_th: shown.areaTh, area_slugs: shown.areaSlugs },
    });
  }

  if (req.method === 'PUT') {
    const body = req.body || {};

    // Only allow known fields to be updated
    const patch = {};
    for (const field of EDITABLE_FIELDS) {
      if (field in body) {
        const value = body[field];
        patch[field] =
          typeof value === 'string' ? value.trim() || null : value;
      }
    }

    // "Area" is shown publicly and unauthenticated on /employers-browse
    // cards — reject full street addresses (house number + moo/soi) rather
    // than storing them, since that's an exact-home-location leak, not a
    // neighbourhood name.
    // Keep employer_accounts.city on canonical slugs — see /api/employer-signup.
    if ('city' in patch) {
      const citySlug = toCitySlug(patch.city);
      if (!VALID_CITY_SLUGS.has(citySlug)) {
        return res.status(400).json({ error: 'Please choose a valid city in Thailand.' });
      }
      patch.city = citySlug;
    }

    if (looksLikeFullAddress(body.area_other ?? body.area)) {
      return res.status(400).json({ error: 'area_full_address' });
    }

    // Chips + "Other" from the web form, or one plain line from an older
    // client — both end up as area_slugs + area. A city change alone drops
    // the chips of the old city.
    if (touchesArea(body)) {
      const { data: current } = await supabase
        .from('employer_accounts')
        .select('city, area, area_slugs')
        .eq('employer_ref', ref)
        .single();
      const stored = resolveAreaInput(patch.city ?? current?.city, body, current || {});
      patch.area = stored.area;
      patch.area_slugs = stored.area_slugs;
    }

    // Whitelist arrangement preference (matches DB CHECK constraint)
    if ('arrangement_preference' in patch && patch.arrangement_preference) {
      if (!ARRANGEMENT_VALUES.includes(patch.arrangement_preference)) {
        patch.arrangement_preference = null;
      }
    }

    // Whitelist start timing (matches DB CHECK constraint)
    if ('start_timing' in patch && patch.start_timing) {
      if (!START_TIMING_VALUES.includes(patch.start_timing)) {
        patch.start_timing = null;
      }
    }

    // Whitelist search status (matches DB CHECK constraint). An invalid
    // value would otherwise hit the constraint and 500 the whole update,
    // so we reject it up front rather than silently nulling — null isn't
    // allowed by the NOT NULL column.
    if ('search_status' in patch) {
      if (!SEARCH_STATUS_VALUES.includes(patch.search_status)) {
        return res.status(400).json({ error: 'Invalid search_status' });
      }
    }

    // looking_for / needed_skills / schedule_* / child_age_groups can come
    // as either array or CSV string — normalise to CSV.
    for (const field of ARRAY_OR_CSV_FIELDS) {
      if (field in body && Array.isArray(body[field])) {
        patch[field] = body[field].join(', ') || null;
      }
    }

    // Sanitize job description, then refresh its English translation so the
    // English UI stays in sync when an employer edits their post. Null when
    // the (sanitized) text is already English or the field is cleared.
    if ('job_description' in patch) {
      if (patch.job_description) {
        patch.job_description = patch.job_description
          .replace(/(\+?\d[\d\s\-().]{7,}\d)/g, '[phone hidden]')
          .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[email hidden]');
        const result = await translateToEnglish(patch.job_description);
        if (result.status === 'translated') patch.job_description_en = result.text;
        else if (result.status === 'not_needed') patch.job_description_en = null;
        // failed: leave the existing translation in place rather than wiping it

        // Same again for Burmese, same rule on failure.
        const resultMy = await translateToBurmese(patch.job_description);
        if (resultMy.status === 'translated') patch.job_description_my = resultMy.text;
        else if (resultMy.status === 'not_needed') patch.job_description_my = null;
      } else {
        patch.job_description_en = null;
        patch.job_description_my = null;
      }
    }

    // Per-category job descriptions ({ nanny: "text", … }). Sanitised,
    // translated and flattened into the legacy job_description pair by
    // buildJobDetailsPatch — applied after the block above so job_details
    // wins if a client ever sends both.
    if ('job_details' in body) {
      const jobPatch = await buildJobDetailsPatch(body.job_details);
      if (jobPatch) Object.assign(patch, jobPatch);
    }

    patch.updated_at = new Date().toISOString();

    // Read previous city/looking_for so we can detect material changes after
    // the update and re-fire the match notifier (existing helpers in the
    // employer's new city / new categories should hear about them).
    let prev = null;
    const touchesJob = 'looking_for' in patch || 'job_details' in body || 'job_description' in patch;
    if ('city' in patch || 'looking_for' in patch || touchesJob) {
      const { data } = await supabase
        .from('employer_accounts')
        .select('city, looking_for, first_name, email_verified, job_details, job_description')
        .eq('employer_ref', ref)
        .single();
      prev = data || null;
    }

    // A job post has to say what the job is. Ticked chips ("nanny",
    // "weekdays") never tell a helper how many children there are and how
    // old, which hours, how big the dogs — so she applies blind or skips it.
    //
    // Registration has required one text per selected category since
    // 2026-10-02 and it worked: of 105 family accounts opened since, 3 are
    // empty, and all three registered on the deploy day itself. The EDIT
    // route never checked, so the rule only ever reached new families.
    //
    // It fires ONLY when the request touches the categories or their text.
    // 63 live profiles predate the rule; a family pausing its search or
    // changing its phone number must not be made to retype a job post
    // first. Those are reached by the dashboard banner and by
    // scripts/send-job-description-reminders.js, not by a blocked save of
    // something unrelated.
    if (touchesJob) {
      const roles = String(patch.looking_for ?? prev?.looking_for ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const details = 'job_details' in body ? body.job_details : prev?.job_details;
      const missing = missingJobTexts(details, roles);

      // A flat job_description still counts as describing the job in two
      // cases, and the difference is what the CLIENT can express.
      //
      // 1. The mobile app (src/app/edit-profile.tsx) has one description
      //    field and sends { city, looking_for, job_description } — it has
      //    no way to write a per-category text at all. Judging it by boxes
      //    it cannot fill would mean a family who adds a category on their
      //    phone is refused, in English, with no field to fix it in. So a
      //    request that carries no job_details key is judged on its flat
      //    text alone.
      // 2. A legacy profile on the web, while it has no per-category texts
      //    at all. The web editor always sends job_details, so once one box
      //    is filled the strict rule applies — otherwise a family could add
      //    a second category and let the first box's text cover for it.
      const sendsPerCategory = 'job_details' in body;
      const bag = details && typeof details === 'object' && !Array.isArray(details) ? details : {};
      const anyDetail = Object.values(bag).some((v) => {
        const t = typeof v === 'string' ? v : v?.text;
        return String(t || '').trim().length > 0;
      });
      const flat = String(patch.job_description ?? prev?.job_description ?? '').trim();
      const flatCounts = (!sendsPerCategory || !anyDetail) && flat.length >= MIN_TEXT_LENGTH;

      if (missing.length && !flatCounts) {
        return res.status(400).json({
          error: 'Please describe the job for each role you are looking for.',
          missingJobTexts: missing,
        });
      }
    }

    const { error } = await supabase
      .from('employer_accounts')
      .update(patch)
      .eq('employer_ref', ref);

    if (error) {
      console.error('Employer profile update error:', error);
      return res.status(500).json({ error: 'Failed to update profile' });
    }

    // Re-trigger match notifications when the employer actually moved or
    // changed which categories they're looking for. Skip while unverified.
    //
    // This runs AFTER the response goes out. It emails every helper covering
    // the employer's city one at a time, which on 2026-11-02 meant 70 emails
    // and 28s of a family staring at a "Saving..." button for an edit that
    // had already been written to the database in the first second. Nothing
    // in here affects what we tell the client, so none of it belongs in
    // front of the response. On Vercel waitUntil keeps the function alive
    // until the fan-out finishes; locally the promise just runs on its own.
    if (prev?.email_verified) {
      const cityChanged    = 'city' in patch         && patch.city         !== prev.city;
      const lookingChanged = 'looking_for' in patch  && patch.looking_for  !== prev.looking_for;
      if (cityChanged || lookingChanged) {
        const notifyPromise = notifyHelpersOfNewEmployer({
          employer_ref: ref,
          first_name:  prev.first_name || '',
          city:        patch.city        ?? prev.city,
          looking_for: patch.looking_for ?? prev.looking_for,
        }).catch((err) => {
          console.error('Match re-trigger on employer profile update failed:', err.message);
        });

        try {
          // Only available on Vercel's runtime — guarantees the deferred work
          // completes after the response. Locally it runs best-effort.
          const { waitUntil } = require('@vercel/functions');
          waitUntil(notifyPromise);
        } catch {
          /* not on Vercel — fine */
        }
      }
    }

    return res.status(200).json({ success: true });
  }

  // DELETE — Permanently delete the employer account and all related data.
  // Required by App Store guideline 5.1.1(v); irreversible by design.
  if (req.method === 'DELETE') {
    try {
      const ref = session.ref;

      const { data: convs } = await supabase
        .from('conversations')
        .select('id')
        .eq('employer_id', ref);
      const convIds = (convs || []).map((c) => c.id);
      if (convIds.length > 0) {
        await supabase.from('messages').delete().in('conversation_id', convIds);
        await supabase.from('conversations').delete().in('id', convIds);
      }

      await supabase.from('helper_ratings').delete().eq('employer_ref', ref);
      await supabase.from('helper_favorites').delete().eq('employer_ref', ref);
      await supabase.from('push_subscriptions').delete()
        .eq('user_role', 'employer').eq('user_ref', ref);

      const { error } = await supabase
        .from('employer_accounts')
        .delete()
        .eq('employer_ref', ref);
      if (error) {
        console.error('Employer account deletion failed:', error.message);
        return res.status(500).json({ error: 'Failed to delete account' });
      }

      clearSessionCookie(res, 'employer');
      return res.status(200).json({ success: true });
    } catch (err) {
      console.error('Employer account deletion error:', err);
      return res.status(500).json({ error: 'Failed to delete account' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
