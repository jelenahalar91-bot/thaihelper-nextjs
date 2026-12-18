#!/usr/bin/env node
/**
 * One-off: move stored photo addresses off the Supabase hostname.
 *
 * The bytes do not move. Only the string in the database changes, from
 *
 *   https://<project>.supabase.co/storage/v1/object/public/profile-photos/<path>
 * to
 *   https://thaihelper.app/p/<path>
 *
 * which is the same object served through pages/api/p/[...path].js, with an
 * X-Robots-Tag: noindex header on it. Every page, every API response and the
 * native app read photo_url, so changing it here is what actually takes the
 * faces off a domain we don't control — the new upload routes only cover
 * photos uploaded from now on.
 *
 * Idempotent: a row already pointing at /p/ is left alone, as is anything
 * that isn't one of our profile-photos URLs (the Unsplash demo photos in
 * lib/recent-helpers-display.js never reach the database, but a stray value
 * would be skipped rather than mangled).
 *
 * Reversible: storagePathFromPhotoUrl() reads both forms, so the same script
 * with SUPABASE_FORM = true would put them back.
 *
 *   node scripts/backfill-photo-addresses.js           # dry run
 *   node scripts/backfill-photo-addresses.js --write   # actually update
 */

const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const ROOT = path.join(__dirname, '..');
try {
  fs.readFileSync(path.join(ROOT, '.env.local'), 'utf8').split('\n').forEach((line) => {
    const m = line.match(/^([A-Z_][A-Z0-9_]*)\s*=\s*(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  });
} catch {}

const WRITE = process.argv.includes('--write');
const ORIGIN = 'https://thaihelper.app';
const PAGE = 1000;

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY,
  { auth: { persistSession: false } }
);

// Kept in step with lib/photo-url.js by hand — this script is CommonJS and
// run from the shell, the app module is ESM and bundled. Two lines of regex
// are cheaper than a build step for a one-off.
function storagePath(url) {
  if (typeof url !== 'string' || !url) return null;
  const supa = url.match(/\/storage\/v1\/object\/public\/profile-photos\/(.+)$/);
  if (supa) return decodeURIComponent(supa[1].split('?')[0]);
  return null;
}

// table, the column holding the address, and the column identifying the row
const TARGETS = [
  { table: 'helper_profiles', column: 'photo_url', key: 'helper_ref' },
  { table: 'employer_accounts', column: 'photo_url', key: 'employer_ref' },
  { table: 'directory_listings', column: 'logo_url', key: 'id' },
];

async function run() {
  console.log(`backfill-photo-addresses — ${WRITE ? 'WRITE' : 'dry run'}\n`);
  let total = 0;
  let changed = 0;

  for (const { table, column, key } of TARGETS) {
    // Paged with .range(), not .limit(): PostgREST caps a response at 1000
    // rows whatever the limit says, and there are more helpers than that.
    const data = [];
    let error = null;
    for (let from = 0; ; from += PAGE) {
      const res = await supabase
        .from(table)
        .select(`${key}, ${column}`)
        .not(column, 'is', null)
        .order(key, { ascending: true })
        .range(from, from + PAGE - 1);
      if (res.error) {
        error = res.error;
        break;
      }
      data.push(...res.data);
      if (res.data.length < PAGE) break;
    }

    if (error) {
      console.error(`${table}: ${error.message}`);
      process.exitCode = 1;
      continue;
    }

    let tableChanged = 0;
    let skipped = 0;

    for (const row of data) {
      total += 1;
      const p = storagePath(row[column]);
      if (!p) {
        skipped += 1;
        continue;
      }
      const next = `${ORIGIN}/p/${p}`;
      if (next === row[column]) {
        skipped += 1;
        continue;
      }
      tableChanged += 1;
      if (WRITE) {
        const { error: upErr } = await supabase
          .from(table)
          .update({ [column]: next })
          .eq(key, row[key]);
        if (upErr) {
          console.error(`  ${row[key]}: ${upErr.message}`);
          process.exitCode = 1;
        }
      }
    }

    changed += tableChanged;
    console.log(
      `${table}.${column}: ${data.length} with a value, ${tableChanged} to rewrite, ${skipped} left alone`
    );
  }

  console.log(
    `\n${changed} of ${total} addresses ${WRITE ? 'rewritten' : 'would be rewritten (dry run — nothing written)'}`
  );
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
