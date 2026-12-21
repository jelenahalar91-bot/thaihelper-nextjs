// GET /api/helper-references?ref=TH-XXXX
// Employer-only endpoint: returns references for a specific helper.
// Used by employer dashboard to show recommendations in the profile modal.
// Returns name + relationship + text, plus the uploaded letter when the
// helper attached a file instead of typing one — never contact_info (private).
//
// Helpers manage their own references via /api/references (which scopes
// to the session.ref). They MUST NOT be able to read other helpers'
// references through this endpoint — that would let any signed-up
// helper account scrape the entire reference corpus.

import { getAnySession } from '../../lib/auth';
import { getServiceSupabase } from '../../lib/supabase';
import { checkRateLimit } from '../../lib/rate-limit';
import {
  HELPER_FILE_COLUMNS,
  findReferenceFile,
  hasContactedHelper,
  toLinkedFile,
  uploadedFileName,
} from '../../lib/helper-files';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const session = await getAnySession(req);
  if (!session) return res.status(401).json({ error: 'Not authenticated' });
  if (session.role !== 'employer') {
    return res.status(403).json({ error: 'Forbidden — employer access only' });
  }

  // Same cap as /api/helper-documents, for the same reason: the letters
  // carry personal data and must not be harvestable in bulk.
  const ratedOk = await checkRateLimit({
    bucket: 'helper-refs',
    key: session.ref,
    max: 60,
    windowMs: 60 * 60 * 1000,
  });
  if (!ratedOk) {
    return res.status(429).json({ error: 'Too many requests. Please slow down.' });
  }

  const { ref } = req.query;
  if (!ref) return res.status(400).json({ error: 'ref is required' });

  const supabase = getServiceSupabase();

  const { data, error } = await supabase
    .from('helper_references')
    .select('id, reference_name, relationship, reference_text, created_at')
    .eq('helper_ref', ref)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Helper references fetch error:', error);
    return res.status(500).json({ error: 'Failed to load references' });
  }

  const references = data || [];

  // An uploaded letter used to arrive as the text "[Uploaded: IMG_7524.png]"
  // and nothing else: the family could see a letter existed, not read it.
  let docs = [];
  let hasContacted = false;
  if (references.some((r) => uploadedFileName(r.reference_text))) {
    const [{ data: files, error: filesError }, contacted] = await Promise.all([
      supabase
        .from('documents')
        .select(HELPER_FILE_COLUMNS)
        .eq('helper_ref', ref)
        .eq('file_type', 'reference'),
      hasContactedHelper(supabase, ref, session.ref),
    ]);
    if (filesError) console.error('Reference files fetch error:', filesError);
    docs = files || [];
    hasContacted = contacted;
  }

  const withFiles = await Promise.all(
    references.map(async (r) => {
      const uploadedAs = uploadedFileName(r.reference_text);
      const doc = findReferenceFile(r, docs);
      return {
        ...r,
        // The marker is bookkeeping, not something anybody wrote.
        reference_text: uploadedAs ? null : r.reference_text,
        // The marker's name, not the stored one: Thai names are garbled there.
        file: doc
          ? { ...(await toLinkedFile(supabase, doc, hasContacted)), fileName: uploadedAs }
          : null,
      };
    })
  );

  return res.status(200).json({ references: withFiles });
}
