// GET /api/helper-documents?ref=TH-XXXX
// Employer-only endpoint: returns certificate documents for a specific
// helper (signed URLs). Used by employer dashboard profile modal to
// display uploaded certificates. Only returns documents of type
// 'certificate' — not IDs or other private docs.
//
// Helpers manage their own documents via /api/documents (scoped to
// session.ref). They MUST NOT be able to read other helpers' documents
// here — that would let any signed-up helper account harvest signed
// URLs for every certificate in the system.

import { getAnySession } from '../../lib/auth';
import { getServiceSupabase } from '../../lib/supabase';
import { checkRateLimit } from '../../lib/rate-limit';
import {
  HELPER_FILE_COLUMNS,
  hasContactedHelper,
  toLinkedFile,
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

  // Helper refs are public (they appear in /api/helpers), and certificate
  // images can contain PII. Certificates are intentionally visible to any
  // verified employer, but rate-limit per account so this endpoint can't be
  // scripted to harvest every helper's certificates in bulk — normal use
  // (viewing a handful of profiles) stays well under the cap.
  const ratedOk = await checkRateLimit({
    bucket: 'helper-docs',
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

  // Decides whether PDFs get a link — see toLinkedFile().
  const hasContacted = await hasContactedHelper(supabase, ref, session.ref);

  // Only fetch certificate-type documents (not IDs or other private docs)
  const { data: docs, error } = await supabase
    .from('documents')
    .select(HELPER_FILE_COLUMNS)
    .eq('helper_ref', ref)
    .eq('file_type', 'certificate')
    .order('uploaded_at', { ascending: false });

  if (error) {
    console.error('Helper documents fetch error:', error);
    return res.status(500).json({ error: 'Failed to load documents' });
  }

  if (!docs || docs.length === 0) {
    return res.status(200).json({ documents: [], hasContacted });
  }

  const withUrls = await Promise.all(
    docs.map((doc) => toLinkedFile(supabase, doc, hasContacted))
  );

  return res.status(200).json({ documents: withUrls, hasContacted });
}
