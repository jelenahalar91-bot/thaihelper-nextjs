// GET /api/profile — Fetch helper profile from Supabase
// PUT /api/profile — Update helper profile in Supabase
// DELETE /api/profile — Permanently delete the helper account + data

import { getSession, clearSessionCookie } from '../../lib/auth';
import { inviteCodeFor } from '../../lib/invite-code';
import { getServiceSupabase } from '../../lib/supabase';
import { translateForeignText, translateToEnglish } from '../../lib/translate';
import { getDisplayAge, validateDob } from '../../lib/age';
import { WP_STATUS_VALUES } from '../../lib/constants/work-permit';
import { NATIONALITY_VALUES, deriveWpStatusFromNationality } from '../../lib/constants/nationalities';
import { GENDER_VALUES } from '../../lib/constants/gender';
import { serializeDurations, DURATION_VALUES } from '../../lib/constants/durations';
import { notifyEmployersOfNewHelper } from '../../lib/match-notifications';
import { looksLikeFullAddress } from '../../lib/address-guard';
import { areaFields, resolveAreaInput, touchesArea } from '../../lib/constants/areas';

// Strip phone numbers and email addresses from free-text fields. Mirrors the
// sanitizer used on registration (pages/api/register.js) so helpers can't
// bypass the mask by editing their profile after signup and dropping contact
// info into the bio — the whole point of on-platform messaging is that
// families contact helpers THROUGH ThaiHelper, not around it.
function sanitizeFreeText(text) {
  if (!text || typeof text !== 'string') return text;
  return text
    .replace(/(\+?\d[\d\s\-().]{7,}\d)/g, '[contact hidden]')
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[contact hidden]');
}

// Columns whose contents are shown publicly on /helpers and must be scrubbed.
const SANITIZED_FIELDS = new Set([
  'bio',
  'skills',
  'education',
  'certificates',
  'experience',
]);

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '1mb',
    },
  },
};

// Map Supabase snake_case → frontend camelCase
function toFrontend(row) {
  return {
    ref: row.helper_ref,
    inviteCode: inviteCodeFor(row.helper_ref),
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    age: getDisplayAge(row),
    dateOfBirth: row.date_of_birth || '',
    category: row.category || '',
    skills: row.skills || '',
    city: row.city || '',
    // `area` / `areaEn` are the finished line (clicked areas + the "Other"
    // text) — what the shipped app and every card show. The form edits the
    // two parts separately: areaSlugs + areaOther.
    ...areaFields(row),
    areaOther: row.area || '',
    availabilityStatus: row.availability_status || 'available',
    additionalCities: row.additional_cities || '',
    experience: row.experience || '',
    languages: row.languages || '',
    rate: row.rate || '',
    acceptedDurations: row.accepted_durations || '',
    education: row.education || '',
    educationEn: row.education_en || '',
    certificates: row.certificates || '',
    bio: row.bio || '',
    bioEn: row.bio_en || '',
    whatsapp: row.whatsapp || '',
    hasWhatsApp: row.has_whatsapp ? 'Yes' : 'No',
    photo: row.photo_url || '',
    source: row.source || '',
    timestamp: row.created_at || '',
    status: row.status || 'active',
    emailVerified: row.email_verified === true,
    // Phone-verification fields (added 2026-06-09). Only the booleans
    // and timestamps are exposed to the client — never the number
    // itself except to the owner, and never the OTP hash.
    phoneNumber: row.phone_number || '',
    phoneCountryCode: row.phone_country_code || '',
    phoneVerifiedAt: row.phone_verified_at || null,
    phoneVerifiedChannel: row.phone_verified_channel || null,
    lineLinkedAt: row.line_linked_at || null,
    // Treat NULL as opted-in (the default) so the toggle shows on in the UI
    // until the user explicitly opts out.
    notifyOnMessage: row.notify_on_message !== false,
    wpStatus: row.work_permit_status || null,
    nationality: row.nationality || null,
    gender: row.gender || null,
  };
}

// Map frontend camelCase → Supabase snake_case
const fieldMap = {
  firstName: 'first_name',
  lastName: 'last_name',
  age: 'age',
  dateOfBirth: 'date_of_birth',
  category: 'category',
  skills: 'skills',
  city: 'city',
  area: 'area',
  availabilityStatus: 'availability_status',
  additionalCities: 'additional_cities',
  experience: 'experience',
  languages: 'languages',
  rate: 'rate',
  acceptedDurations: 'accepted_durations',
  education: 'education',
  educationEn: 'education_en',
  certificates: 'certificates',
  bio: 'bio',
  whatsapp: 'whatsapp',
  hasWhatsApp: 'has_whatsapp',
  photo: 'photo_url',
  notifyOnMessage: 'notify_on_message',
  wpStatus: 'work_permit_status',
  nationality: 'nationality',
  gender: 'gender',
};

export default async function handler(req, res) {
  const session = await getSession(req);
  if (!session) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  const supabase = getServiceSupabase();

  // GET — Fetch profile
  if (req.method === 'GET') {
    try {
      const { data, error } = await supabase
        .from('helper_profiles')
        .select('*')
        .eq('helper_ref', session.ref)
        .eq('email', session.email)
        .single();

      if (error || !data) {
        return res.status(404).json({ error: 'Profile not found' });
      }

      return res.status(200).json({ success: true, profile: toFrontend(data) });
    } catch (err) {
      console.error('Profile fetch error:', err);
      return res.status(500).json({ error: 'Failed to fetch profile' });
    }
  }

  // PUT — Update profile
  if (req.method === 'PUT') {
    try {
      const incoming = req.body || {};

      // Reject unknown work_permit_status values rather than letting the
      // DB CHECK constraint fail with a 500. Empty string is treated as
      // "clear the field".
      if (
        incoming.wpStatus !== undefined
        && incoming.wpStatus !== null
        && incoming.wpStatus !== ''
        && !WP_STATUS_VALUES.includes(incoming.wpStatus)
      ) {
        return res.status(400).json({ error: 'Invalid work permit status' });
      }

      // Same shape for availability_status.
      const AVAILABILITY_VALUES = ['available', 'open_to_offers', 'working', 'hidden'];
      if (
        incoming.availabilityStatus !== undefined
        && incoming.availabilityStatus !== null
        && !AVAILABILITY_VALUES.includes(incoming.availabilityStatus)
      ) {
        return res.status(400).json({ error: 'Invalid availability status' });
      }

      // Same shape for nationality.
      if (
        incoming.nationality !== undefined
        && incoming.nationality !== null
        && incoming.nationality !== ''
        && !NATIONALITY_VALUES.includes(incoming.nationality)
      ) {
        return res.status(400).json({ error: 'Invalid nationality' });
      }

      // Gender, same whitelist shape. Required at registration, but an
      // edit may legitimately leave it untouched (undefined) — what it must
      // never do is set it to a value outside the CHECK constraint. The
      // 1074 pre-column helpers reach this route with it still null and
      // fill it in from the /profile prompt.
      if (
        incoming.gender !== undefined
        && incoming.gender !== null
        && incoming.gender !== ''
        && !GENDER_VALUES.includes(incoming.gender)
      ) {
        return res.status(400).json({ error: 'Invalid gender' });
      }

      // Accepted engagement lengths — a CSV of shared values, so it is
      // validated by whitelist like the single-value fields above rather
      // than trusted. Clearing every box is legitimate ("I'd rather not
      // say"), so an empty selection is allowed and stores NULL.
      if (incoming.acceptedDurations !== undefined && incoming.acceptedDurations !== null) {
        const wanted = String(incoming.acceptedDurations)
          .split(',')
          .map((d) => d.trim())
          .filter(Boolean);
        if (wanted.some((d) => !DURATION_VALUES.includes(d))) {
          return res.status(400).json({ error: 'Invalid job length' });
        }
        incoming.acceptedDurations = serializeDurations(wanted);
      }

      // Age gate — same rule as registration. Editing the DOB must not be a
      // way around the 18+ requirement (the form check is browser-side only).
      if (incoming.dateOfBirth !== undefined && incoming.dateOfBirth !== '') {
        const dobCheck = validateDob(incoming.dateOfBirth);
        if (!dobCheck.ok) {
          return res.status(400).json({
            error: dobCheck.reason === 'too_young'
              ? 'You must be at least 18 years old.'
              : 'Please enter a valid date of birth.',
          });
        }
      }

      // If the helper switched to "thai" and didn't already have a WP
      // status, auto-derive it. We don't overwrite a manually-set value.
      if (
        incoming.nationality === 'thai'
        && (incoming.wpStatus === undefined || incoming.wpStatus === '' || incoming.wpStatus === null)
      ) {
        const derived = deriveWpStatusFromNationality('thai');
        if (derived) incoming.wpStatus = derived;
      }

      // Build update object with snake_case keys
      const updates = {};
      for (const [frontKey, value] of Object.entries(incoming)) {
        const dbKey = fieldMap[frontKey];
        if (dbKey) {
          // Special handling for hasWhatsApp boolean
          if (frontKey === 'hasWhatsApp') {
            updates[dbKey] = value === 'Yes' || value === true;
          } else if (SANITIZED_FIELDS.has(dbKey) && typeof value === 'string') {
            // Strip phone/email from publicly-visible free-text fields so
            // helpers can't route families around on-platform messaging by
            // editing their profile after signup.
            updates[dbKey] = sanitizeFreeText(value);
          } else if (frontKey === 'wpStatus' || frontKey === 'nationality' || frontKey === 'gender' || frontKey === 'acceptedDurations') {
            // Empty string would violate the CHECK constraint — store as null.
            updates[dbKey] = value || null;
          } else {
            updates[dbKey] = value;
          }
        }
      }

      // "Area" is shown publicly and unauthenticated on /helpers cards —
      // reject full street addresses (house number + moo/soi) rather than
      // storing them, since that's an exact-home-location leak, not a
      // neighbourhood name.
      if (looksLikeFullAddress(incoming.areaOther ?? incoming.area)) {
        return res.status(400).json({ error: 'area_full_address' });
      }

      // Areas depend on the city, and an old client sends one plain line
      // where a new one sends chips + "Other" — resolveAreaInput() sorts both
      // into the same two columns. A city change alone drops the chips that
      // belonged to the old city.
      if (touchesArea(incoming)) {
        const { data: current } = await supabase
          .from('helper_profiles')
          .select('city, area, area_slugs')
          .eq('helper_ref', session.ref)
          .eq('email', session.email)
          .single();
        const stored = resolveAreaInput(updates.city ?? current?.city, incoming, current || {});
        const changedText = (stored.area || '') !== (current?.area || '');
        updates.area_slugs = stored.area_slugs;
        if (changedText) updates.area = stored.area; else delete updates.area;
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ error: 'No valid fields to update' });
      }

      // Any profile edit is a strong "still active" signal — bump
      // last_login_at so the public card stays fresh even between logins.
      updates.last_login_at = new Date().toISOString();

      // If bio changed, re-translate, whatever language it is written in —
      // German bios are Latin script and used to slip through untranslated.
      // Clear bio_en when the new bio is already English, so a stale
      // translation of the old one can't linger. On a Translate outage we
      // leave bio_en untouched rather than wiping a good translation: the
      // backfill script repairs the gap once the API answers again.
      if ('bio' in updates) {
        const result = await translateToEnglish(updates.bio);
        if (result.status === 'translated') updates.bio_en = result.text;
        else if (result.status === 'not_needed') updates.bio_en = null;
        else console.error(`[profile] bio translation unavailable for ${session.ref} — bio_en left as is`);
      }

      // Same for area — translate to English when the helper updates it
      // so families viewing in EN see a Latin-script district name.
      if ('area' in updates) {
        updates.area_en = await translateForeignText(updates.area);
      }

      // If date_of_birth was set, clear the legacy age range so display logic
      // (getDisplayAge) prefers the DOB-based exact age and doesn't fall back
      // to a stale "35–39" string.
      if (updates.date_of_birth) {
        updates.age = null;
      }

      // Read previous city/category so we can detect material changes after
      // the update and re-fire the match notifier (existing employers in the
      // helper's new city / new category should hear about them).
      let prev = null;
      if ('city' in updates || 'category' in updates) {
        const { data } = await supabase
          .from('helper_profiles')
          .select('city, category, first_name, email_verified, availability_status')
          .eq('helper_ref', session.ref)
          .eq('email', session.email)
          .single();
        prev = data || null;
      }

      const { error } = await supabase
        .from('helper_profiles')
        .update(updates)
        .eq('helper_ref', session.ref)
        .eq('email', session.email);

      if (error) {
        console.error('Profile update error:', error);
        return res.status(500).json({ error: 'Failed to update profile' });
      }

      // Re-trigger match notifications when the helper actually moved or
      // switched category. Only verified helpers ever produce matches, so
      // skip the call entirely while the account is still unverified.
      if (prev?.email_verified) {
        const cityChanged     = 'city' in updates     && updates.city     !== prev.city;
        const categoryChanged = 'category' in updates && updates.category !== prev.category;
        if (cityChanged || categoryChanged) {
          try {
            await notifyEmployersOfNewHelper({
              helper_ref: session.ref,
              first_name: prev.first_name || '',
              city:     updates.city     ?? prev.city,
              category: updates.category ?? prev.category,
              availability_status: updates.availability_status ?? prev.availability_status,
            });
          } catch (err) {
            console.error('Match re-trigger on helper profile update failed:', err.message);
          }
        }
      }

      return res.status(200).json({ success: true });
    } catch (err) {
      console.error('Profile update error:', err);
      return res.status(500).json({ error: 'Failed to update profile' });
    }
  }

  // DELETE — Permanently delete the helper's account and all related data.
  // Required by App Store guideline 5.1.1(v); irreversible by design. The
  // native app double-confirms before calling this.
  if (req.method === 'DELETE') {
    try {
      const ref = session.ref;

      // Messages hang off conversations, so collect those ids first.
      const { data: convs } = await supabase
        .from('conversations')
        .select('id')
        .eq('helper_ref', ref);
      const convIds = (convs || []).map((c) => c.id);
      if (convIds.length > 0) {
        await supabase.from('messages').delete().in('conversation_id', convIds);
        await supabase.from('conversations').delete().in('id', convIds);
      }

      await supabase.from('helper_ratings').delete().eq('helper_ref', ref);
      await supabase.from('helper_favorites').delete().eq('helper_ref', ref);
      await supabase.from('push_subscriptions').delete()
        .eq('user_role', 'helper').eq('user_ref', ref);
      await supabase.from('documents').delete().eq('helper_ref', ref);
      await supabase.from('helper_references').delete().eq('helper_ref', ref);
      await supabase.from('user_preferences').delete().eq('helper_ref', ref);

      const { error } = await supabase
        .from('helper_profiles')
        .delete()
        .eq('helper_ref', ref);
      if (error) {
        console.error('Account deletion failed:', error.message);
        return res.status(500).json({ error: 'Failed to delete account' });
      }

      clearSessionCookie(res);
      return res.status(200).json({ success: true });
    } catch (err) {
      console.error('Account deletion error:', err);
      return res.status(500).json({ error: 'Failed to delete account' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
