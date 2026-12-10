-- Hiding a review instead of deleting it (2026-12-10)
--
-- Until today moderation had exactly one move: DELETE the row. That is a
-- bad fit for the case it is actually used for.
--
-- On 2026-12-08 EMP-HTQ36M wrote three 1-star reviews in five minutes, all
-- about the same Saturday morning on which his own video-call links had
-- failed. Two of the three are contradicted by the conversations themselves,
-- the third has no trace in them at all — but the one thing nobody here can
-- see is what happened off the platform, which is where most of a hire
-- happens. So the reviews had to come off the profiles immediately, while
-- the family was asked for evidence, with a way back if the evidence lands.
--
-- DELETE cannot do that. It took a hand-written INSERT with the original
-- id, timestamps and dispute text parked in a scratch file to keep that door
-- open, and a scratch file is not a moderation tool.
--
-- hidden_at is the door. The row stays, with its id, its created_at and the
-- helper's dispute intact; it simply stops existing for every reader and for
-- the ★-average. Unhiding is one UPDATE and restores the exact review that
-- was written, not a retyped copy of it.
--
--   Hide:    UPDATE helper_ratings SET hidden_at = now(),
--              hidden_reason = 'why' WHERE id = '...';
--   Unhide:  UPDATE helper_ratings SET hidden_at = NULL,
--              hidden_reason = NULL WHERE id = '...';
--
-- Both fire trg_helper_ratings_aggregate, so helper_profiles.rating_avg and
-- rating_count follow on their own — no second statement to forget.
--
-- What hidden_at deliberately does NOT do: it is not the helper's switch.
-- A disputed review stays visible (see supabase-rating-disputes.sql, and the
-- reasoning in lib/rating-visibility.js) — hiding on the accused person's
-- say-so would just hand the same weapon to the other side. Only an admin
-- sets this column, and only from the SQL editor.
--
-- Run in the Supabase SQL editor.

ALTER TABLE helper_ratings
  ADD COLUMN IF NOT EXISTS hidden_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS hidden_reason TEXT;

-- Partial index: hidden rows are the rare case, and the common query is
-- "the visible reviews of one helper".
CREATE INDEX IF NOT EXISTS idx_helper_ratings_hidden
  ON helper_ratings(hidden_at DESC)
  WHERE hidden_at IS NOT NULL;

-- The cached aggregates must agree with what the site shows, or a helper
-- carries a ★1.0 badge in the browse list for a review nobody can open.
CREATE OR REPLACE FUNCTION update_helper_rating_aggregate()
RETURNS TRIGGER AS $$
DECLARE
  target_ref TEXT;
BEGIN
  target_ref := COALESCE(NEW.helper_ref, OLD.helper_ref);
  UPDATE helper_profiles
  SET
    rating_avg = (
      SELECT ROUND(AVG(stars)::numeric, 2)
      FROM helper_ratings
      WHERE helper_ref = target_ref
        AND hidden_at IS NULL
    ),
    rating_count = (
      SELECT COUNT(*)
      FROM helper_ratings
      WHERE helper_ref = target_ref
        AND hidden_at IS NULL
    )
  WHERE helper_ref = target_ref;
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Trigger definition itself is unchanged; recreated so this file can be run
-- on its own against a database that has never seen it.
DROP TRIGGER IF EXISTS trg_helper_ratings_aggregate ON helper_ratings;
CREATE TRIGGER trg_helper_ratings_aggregate
  AFTER INSERT OR UPDATE OR DELETE ON helper_ratings
  FOR EACH ROW EXECUTE FUNCTION update_helper_rating_aggregate();

-- One-off resync for every helper who has ever been rated, so the column
-- starts out true even if a row was hidden by hand before this ran.
UPDATE helper_profiles p
SET
  rating_avg = agg.avg_stars,
  rating_count = agg.n
FROM (
  SELECT
    h.helper_ref,
    ROUND(AVG(r.stars) FILTER (WHERE r.hidden_at IS NULL)::numeric, 2) AS avg_stars,
    COUNT(*) FILTER (WHERE r.hidden_at IS NULL) AS n
  FROM helper_profiles h
  JOIN helper_ratings r ON r.helper_ref = h.helper_ref
  GROUP BY h.helper_ref
) agg
WHERE p.helper_ref = agg.helper_ref;
