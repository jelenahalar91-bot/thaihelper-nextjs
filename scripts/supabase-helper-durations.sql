-- Which engagement lengths a helper accepts.
--
-- The family side has asked "how long does your job run?" since the
-- job-details release (employer_profiles.duration: one_time / short_term /
-- long_term / ongoing). The helper side was never asked the mirror question,
-- so the two never met: a family posting a two-week villa job in Phuket could
-- not narrow the list to helpers who take short jobs, and a helper willing to
-- take one looked exactly like the ones who only want a permanent position.
--
-- Comma-separated TEXT, not an array or an enum, for the same reason as
-- skills / languages / additional_cities: every multi-select on this table is
-- stored that way, the `ilike '%slug%'` queries in lib/match-notifications.js
-- expect it, and a fifth storage shape on one table buys nothing.
--
-- NULL means "not answered yet" and is where all ~1150 helpers who registered
-- before this column start. The browse filter hides itself entirely until at
-- least one helper has answered (same rule as the rating filter), because a
-- filter that returns nothing reads as broken rather than as empty. Once it
-- appears, NULL matches no specific length — deliberately, like gender: a
-- family that needs three weeks of cover does not want "we don't know" mixed
-- into the results. The /profile prompt is what fills the existing rows in.
ALTER TABLE helper_profiles
  ADD COLUMN IF NOT EXISTS accepted_durations TEXT;

-- No index on purpose. The column is filtered in JS on the already-loaded
-- browse list (like skills and additional_cities), never in a WHERE clause
-- hot enough to need one; a CSV column cannot use a plain btree for the
-- substring match anyway.
