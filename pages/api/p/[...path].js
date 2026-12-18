// GET /p/<bucket path> — the only address a profile photo is served from.
//
// Reached through a rewrite in next.config.js, so the public address stays
// short: /p/ABCD1234/profile-photo.jpg. What this route adds over Supabase's
// own public URL is one header, X-Robots-Tag: noindex — per Google's own
// documentation the only way to keep an image out of image search no matter
// which page embeds it, and something we can only send from our own domain.
// See lib/photo-url.js for how the site got here.
//
// It reads with the service role, so it keeps working if the bucket is ever
// switched from public to private. That switch is the step that would make
// the already-indexed Supabase addresses stop resolving; nothing here has to
// change for it.

import { getServiceSupabase } from '../../../lib/supabase';

const BUCKET = 'profile-photos';

// Paths in this bucket look like `<ref>/profile-photo.jpg` for a helper and
// `employer/<ref>/profile-photo.jpg` for a family. Rather than hard-code
// those two shapes, accept any shallow path of safe segments ending in an
// image extension: no dots in a directory segment, so '..' cannot appear,
// and no slashes smuggled in through encoding (Next has already decoded the
// catch-all by the time we see it).
const SEGMENT = /^[A-Za-z0-9_-]+$/;
const FILENAME = /^[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$/;
const MAX_SEGMENTS = 4;

const CONTENT_TYPES = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const segments = Array.isArray(req.query.path)
    ? req.query.path
    : [req.query.path].filter(Boolean);

  const filename = segments[segments.length - 1];
  const valid =
    segments.length >= 2 &&
    segments.length <= MAX_SEGMENTS &&
    segments.slice(0, -1).every((s) => SEGMENT.test(s)) &&
    FILENAME.test(filename || '');

  if (!valid) {
    return res.status(404).json({ error: 'Not found' });
  }

  const storagePath = segments.join('/');
  const ext = filename.split('.').pop().toLowerCase();

  // noindex goes on every answer this route gives, including the misses —
  // a 404 body is not something we want indexed either.
  res.setHeader('X-Robots-Tag', 'noindex');

  const supabase = getServiceSupabase();
  const { data, error } = await supabase.storage.from(BUCKET).download(storagePath);

  if (error || !data) {
    // Short cache on a miss so a deleted photo being hotlinked from an old
    // page doesn't turn into a function call per visitor, but a photo that
    // reappears is picked up within the minute.
    res.setHeader('Cache-Control', 'public, max-age=60');
    return res.status(404).json({ error: 'Not found' });
  }

  const buffer = Buffer.from(await data.arrayBuffer());

  // Content-Type from the extension, not from the stored object's metadata:
  // the upload route already checked the bytes against the declared type
  // (lib/file-magic.js), and deriving it here means a wrong value in storage
  // can't turn a photo into something the browser treats as a document.
  res.setHeader('Content-Type', CONTENT_TYPES[ext]);
  res.setHeader('Content-Length', buffer.length);
  // The photo at a given path is replaced in place when a helper uploads a
  // new one, so this cannot be immutable. s-maxage lets Vercel's CDN answer
  // almost every request without waking this function; the short browser
  // max-age keeps a changed photo from sticking on the helper's own screen.
  res.setHeader(
    'Cache-Control',
    'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800'
  );

  if (req.method === 'HEAD') return res.status(200).end();
  return res.status(200).send(buffer);
}
