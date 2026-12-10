-- Add job_description_my for the Burmese version of a family's job text.
-- Run in Supabase SQL editor.
--
-- Mirrors the existing job_description / job_description_en pair, but for the
-- opposite direction of travel. job_description_en exists so an English-reading
-- employer can read a Thai text; job_description_my exists so a Burmese helper
-- can read an English one. That is the common case here: of the 331 families
-- with a job text, 314 wrote it in English.
--
-- The multi-job JSONB (`job_details`) needs no migration — it gains a `text_my`
-- key alongside the existing `text` / `text_en` per category. See
-- lib/employer-job-details.js.

ALTER TABLE employer_accounts
  ADD COLUMN IF NOT EXISTS job_description_my TEXT;

-- After running this, run scripts/backfill-job-description-my.js to translate
-- the existing rows. New and edited texts are translated on save in
-- pages/api/employer-profile.js and pages/api/employer-signup.js.
