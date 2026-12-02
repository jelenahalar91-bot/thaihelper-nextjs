#!/usr/bin/env node
/**
 * One-off: shrink existing profile photos in Supabase Storage.
 *
 * Older uploads were stored at full camera resolution (up to a few MB) even
 * though they're displayed at a few hundred px. New uploads are shrunk at
 * upload time (lib/image-resize.js); this backfills the existing ones so they
 * stop dominating page weight + Supabase egress.
 *
 * For each helper/employer photo hosted on Supabase: download, and if it's
 * larger than the display cap, resize (longest edge 640px, same format) and
 * re-upload to the SAME storage path (so the public URL is unchanged).
 * Idempotent: photos already <=640px are skipped, so re-running is safe.
 *
 *   node scripts/backfill-shrink-photos.js          # dry run
 *   node scripts/backfill-shrink-photos.js --write   # actually re-upload
 */

const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { createClient } = require('@supabase/supabase-js');

const ROOT = path.join(__dirname, '..');
try {
  fs.readFileSync(path.join(ROOT, '.env.local'), 'utf8').split('\n').forEach((line) => {
    const m = line.match(/^([A-Z_][A-Z0-9_]*)\s*=\s*(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  });
} catch {}

const WRITE = process.argv.includes('--write');
const MAX_DIM = 640;
// A 640px JPEG off this pipeline lands around 55 KB. Anything already under
// this is not worth a round trip; anything above it gets re-encoded and kept
// only if that actually wins.
const SMALL_ENOUGH = 120 * 1024;
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY,
  { auth: { persistSession: false } }
);

function mimeFromPath(p) {
  const ext = p.split('.').pop().toLowerCase();
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  return 'image/jpeg';
}

/**
 * Re-encode, and for PNG also re-FORMAT.
 *
 * The first version of this kept a PNG a PNG. That is what left 92 profile
 * photos averaging 520 KB in the bucket — 8% of the files holding 46% of the
 * bytes — while the 1019 JPEGs average 55 KB. PNG is lossless and a
 * photograph has no large flat areas to exploit, so "compressionLevel: 9" on
 * a camera picture saves almost nothing. The live upload path never had this
 * problem: lib/image-resize.js has always sent anything that is not WebP
 * through .jpeg(). The backfill simply disagreed with it.
 *
 * A PNG with transparency goes to WebP rather than JPEG: JPEG has no alpha
 * channel, and flattening it would paint whatever was see-through solid
 * black. WebP keeps the alpha and is still small.
 *
 * Returns the buffer AND the type it is now, because the two can differ from
 * what the file extension says and the upload has to declare the truth.
 */
async function shrink(buffer, mimeType) {
  const pipeline = sharp(buffer).rotate().resize({ width: MAX_DIM, height: MAX_DIM, fit: 'inside', withoutEnlargement: true });
  if (mimeType === 'image/webp') {
    return { buf: await pipeline.webp({ quality: 78 }).toBuffer(), type: 'image/webp' };
  }
  if (mimeType === 'image/png') {
    const { channels, hasAlpha } = await sharp(buffer).metadata();
    if (hasAlpha || channels === 4) {
      return { buf: await pipeline.webp({ quality: 78 }).toBuffer(), type: 'image/webp' };
    }
    return { buf: await pipeline.jpeg({ quality: 78 }).toBuffer(), type: 'image/jpeg' };
  }
  return { buf: await pipeline.jpeg({ quality: 78 }).toBuffer(), type: 'image/jpeg' };
}

// Parse a Supabase public URL into { bucket, path }.
function parseStorageUrl(url) {
  const m = url.match(/\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/);
  if (!m) return null;
  return { bucket: m[1], path: decodeURIComponent(m[2].split('?')[0]) };
}

async function collect() {
  const rows = [];
  const { data: helpers } = await supabase.from('helper_profiles').select('helper_ref, photo_url').not('photo_url', 'is', null);
  for (const h of helpers || []) rows.push({ who: h.helper_ref, url: h.photo_url });
  const { data: emps } = await supabase.from('employer_accounts').select('employer_ref, photo_url').not('photo_url', 'is', null);
  for (const e of emps || []) rows.push({ who: e.employer_ref, url: e.photo_url });
  return rows;
}

async function main() {
  console.log(`backfill-shrink-photos — ${WRITE ? 'WRITE' : 'dry run'} (max ${MAX_DIM}px)\n`);
  const rows = (await collect()).filter((r) => /supabase\.co/.test(r.url));
  console.log(`${rows.length} Supabase-hosted photos to inspect.\n`);

  let shrunk = 0, skipped = 0, failed = 0, savedBytes = 0;
  for (const r of rows) {
    const loc = parseStorageUrl(r.url);
    if (!loc) { skipped++; continue; }
    try {
      const resp = await fetch(r.url.split('?')[0]);
      if (!resp.ok) { console.log(`  ✗ ${r.who}: download ${resp.status}`); failed++; continue; }
      const orig = Buffer.from(await resp.arrayBuffer());
      const meta = await sharp(orig).metadata();
      // Dimensions used to decide this on their own, which is why a 640px
      // PNG weighing 638 KB was waved through as "already small". Anything
      // inside the cap AND already under SMALL_ENOUGH is left alone; for the
      // rest, the no-gain check below is the real arbiter — it costs one
      // re-encode and cannot be fooled by the file's shape.
      const withinDims = (meta.width || 0) <= MAX_DIM && (meta.height || 0) <= MAX_DIM;
      if (withinDims && orig.length <= SMALL_ENOUGH) { skipped++; continue; }
      const mimeType = mimeFromPath(loc.path);
      const { buf: out, type: outType } = await shrink(orig, mimeType);
      if (out.length >= orig.length) { skipped++; continue; } // no gain
      savedBytes += orig.length - out.length;
      const reformat = outType !== mimeType ? ` ${mimeType.split('/')[1]}→${outType.split('/')[1]}` : '';
      console.log(`  ${WRITE ? '✓' : '·'} ${r.who}: ${meta.width}x${meta.height} ${Math.round(orig.length/1024)}KB → ${Math.round(out.length/1024)}KB${reformat}`);
      if (WRITE) {
        const { error } = await supabase.storage.from(loc.bucket).upload(loc.path, out, { contentType: outType, upsert: true });
        if (error) { console.log(`    upload err: ${error.message}`); failed++; continue; }
        await new Promise((res) => setTimeout(res, 60));
      }
      shrunk++;
    } catch (err) {
      console.log(`  ✗ ${r.who}: ${err.message}`);
      failed++;
    }
  }
  console.log(`\nDone. Shrunk: ${shrunk} · Skipped (already small): ${skipped} · Failed: ${failed}`);
  console.log(`Approx saved: ${Math.round(savedBytes / 1024 / 1024)} MB${WRITE ? '' : ' (dry run — nothing written)'}`);
}

main().catch((e) => { console.error('FATAL', e); process.exit(1); });
