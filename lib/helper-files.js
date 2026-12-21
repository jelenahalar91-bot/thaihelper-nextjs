// Files helpers upload for families to read: certificates and
// recommendation letters. Shared by /api/helper-documents and
// /api/helper-references so both follow the same access rule.

const BUCKET = 'helper-documents';
// Enough for reading a profile; a link copied out of it dies soon after.
const SIGNED_URL_EXPIRY = 30 * 60;

export const HELPER_FILE_COLUMNS =
  'id, file_name, file_type, storage_path, mime_type, uploaded_at';

// Has this employer sent this helper at least one message?
export async function hasContactedHelper(supabase, helperRef, employerId) {
  const { data: convo } = await supabase
    .from('conversations')
    .select('id, last_message_at')
    .eq('helper_ref', helperRef)
    .eq('employer_id', employerId)
    .maybeSingle();
  return !!(convo && convo.last_message_at);
}

// PDFs used to get `url: null` on purpose — "no preview" — and both the web
// modal and the app faithfully rendered that as a grey badge with a file
// name and nothing to click. Measured 2026-11-04: 110 of 427 uploaded
// certificates are PDFs, so a quarter of everything helpers took the
// trouble to upload could not be read by anyone, anywhere.
//
// A PDF link is handed out only AFTER contact; images are always linked.
export async function toLinkedFile(supabase, doc, hasContacted) {
  const isImage = !!doc.mime_type?.startsWith('image/');
  let url = null;
  if (isImage || hasContacted) {
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(doc.storage_path, SIGNED_URL_EXPIRY);
    url = error ? null : data.signedUrl;
  }
  return {
    id: doc.id,
    fileName: doc.file_name,
    mimeType: doc.mime_type,
    isImage,
    url,
    uploadedAt: doc.uploaded_at,
  };
}

// When a helper uploads a letter instead of typing one, the dashboard stores
// the file in `documents` and writes "[Uploaded: <file name>]" as the text.
// There is no foreign key, so that marker is the only link between the two.
const UPLOAD_MARKER = /^\s*\[Uploaded: ([\s\S]+)\]\s*$/;

export function uploadedFileName(referenceText) {
  return UPLOAD_MARKER.exec(referenceText || '')?.[1] ?? null;
}

// The upload parser read UTF-8 file names as latin1, so a Thai name is
// stored garbled in `documents` but intact in the marker.
function sameName(stored, wanted) {
  if (stored === wanted) return true;
  return Buffer.from(stored || '', 'latin1').toString('utf8') === wanted;
}

const SAVED_TOGETHER_MS = 60 * 1000;

/**
 * The uploaded letter behind a reference, or null.
 *
 * By name first; among equal names the one uploaded closest in time. If no
 * name fits, only a file saved in the same minute counts — showing somebody
 * else's letter under a name is worse than showing none.
 */
export function findReferenceFile(reference, docs) {
  const wanted = uploadedFileName(reference.reference_text);
  if (!wanted) return null;
  const savedAt = new Date(reference.created_at).getTime();
  const gap = (doc) => Math.abs(new Date(doc.uploaded_at).getTime() - savedAt);
  const nearest = (list) =>
    list.reduce((best, d) => (!best || gap(d) < gap(best) ? d : best), null);

  const byName = nearest(docs.filter((d) => sameName(d.file_name, wanted)));
  if (byName) return byName;
  const byTime = nearest(docs);
  return byTime && gap(byTime) <= SAVED_TOGETHER_MS ? byTime : null;
}
