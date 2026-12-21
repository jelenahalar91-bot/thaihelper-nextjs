-- Archiving a conversation: out of the inbox, still there under "Archived".
--
-- Per side, like deletion (scripts/supabase-conversation-soft-delete.sql).
-- NULL = in the inbox. A new message in the thread clears both markers, so an
-- archived chat can never swallow a reply.
--
-- Applied to production 2026-12-21.

ALTER TABLE conversations
  ADD COLUMN IF NOT EXISTS archived_by_helper_at   TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS archived_by_employer_at TIMESTAMPTZ;
