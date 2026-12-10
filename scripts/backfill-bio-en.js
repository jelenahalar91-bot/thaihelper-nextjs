#!/usr/bin/env node
/**
 * Repair missing English translations of long free text: helper bios and
 * employer job descriptions.
 *
 * Two different holes feed this script, and it closes both:
 *
 *   1. Latin-script languages were never translated at all. The old
 *      translateForeignText() decided by alphabet, so a bio written in
 *      German, Vietnamese or Tagalog was stored as-is and shown as-is to
 *      every reader. lib/translate.js now decides by detected language;
 *      this backfills the rows written before that.
 *
 *   2. Translate outages stored null silently. When Google's quota runs
 *      out it answers 403 for every call, the API routes logged and moved
 *      on, and the profile saved with bio_en null. Nothing marked those
 *      rows, so this script simply re-checks every row that lacks a
 *      translation — a row that genuinely needs none is cheap to confirm
 *      and is left alone.
 *
 * Because it is language-based, it re-examines rows the script-based
 * backfills (backfill-area-en, backfill-thai-name-romanization) skipped.
 *
 * Usage:
 *   node scripts/backfill-bio-en.js            # dry run
 *   node scripts/backfill-bio-en.js --write    # apply
 *   node scripts/backfill-bio-en.js --helpers  # helper bios only
 *   node scripts/backfill-bio-en.js --employers
 *
 * Prereqs in .env.local: NEXT_PUBLIC_SUPABASE_URL,
 * SUPABASE_SERVICE_ROLE_KEY, GOOGLE_TRANSLATE_API_KEY.
 */

const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

try {
  const envPath = path.join(__dirname, '..', '.env.local');
  if (fs.existsSync(envPath)) {
    fs.readFileSync(envPath, 'utf8').split('\n').forEach((line) => {
      const m = line.match(/^([A-Z_][A-Z0-9_]*)\s*=\s*(.*)$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    });
  }
} catch {}

const WRITE = process.argv.includes('--write');
const ONLY_HELPERS = process.argv.includes('--helpers');
const ONLY_EMPLOYERS = process.argv.includes('--employers');

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
const TRANSLATE_KEY = process.env.GOOGLE_TRANSLATE_API_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in env.');
  process.exit(1);
}
if (!TRANSLATE_KEY) {
  console.error('Missing GOOGLE_TRANSLATE_API_KEY in env.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Supabase returns at most 1000 rows per request whatever the filter says,
// so page explicitly rather than trusting a single select.
const PAGE = 500;
async function selectAll(table, columns, build) {
  const out = [];
  for (let from = 0; ; from += PAGE) {
    let q = supabase.from(table).select(columns).range(from, from + PAGE - 1);
    if (build) q = build(q);
    const { data, error } = await q;
    if (error) throw new Error(`${table}: ${error.message}`);
    out.push(...data);
    if (data.length < PAGE) return out;
  }
}

/**
 * Returns { status, text } exactly like lib/translate.js translateToEnglish,
 * so the script and the live API routes agree on what "needs no translation"
 * means. Kept as its own copy because this is CommonJS and that module is ESM.
 *
 * A quota failure must never be mistaken for "already English" here: that
 * would have the script skip the row on every future run.
 */
// Same test as lib/translate.js similarity(); see the comment there.
function similarity(a, b) {
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 300);
  const x = norm(a);
  const y = norm(b);
  if (!x || !y) return x === y ? 1 : 0;
  if (x === y) return 1;

  let prev = Array.from({ length: y.length + 1 }, (_, j) => j);
  let cur = new Array(y.length + 1);
  for (let i = 1; i <= x.length; i++) {
    cur[0] = i;
    for (let j = 1; j <= y.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
    }
    [prev, cur] = [cur, prev];
  }
  return 1 - prev[y.length] / Math.max(x.length, y.length);
}

const FOREIGN_SCRIPT_RE = /[\u0400-\u04FF\u0600-\u06FF\u0900-\u097F\u0980-\u09FF\u0B80-\u0BFF\u0E00-\u0E7F\u0E80-\u0EFF\u1000-\u109F\u1780-\u17FF\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/;

let quotaOut = false;
async function translateToEnglish(text) {
  const trimmed = (text || '').trim();
  if (!trimmed) return { status: 'not_needed' };

  const url = `https://translation.googleapis.com/language/translate/v2?key=${TRANSLATE_KEY}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ q: trimmed, target: 'en', format: 'text' }),
  });

  if (!res.ok) {
    const body = await res.text();
    if (res.status === 403 && /rateLimitExceeded|quota/i.test(body)) quotaOut = true;
    return { status: 'failed', error: `${res.status} ${body.slice(0, 160)}` };
  }

  const json = await res.json();
  const t = json.data?.translations?.[0];
  const translated = t?.translatedText?.trim();
  if (!translated) return { status: 'failed', error: 'empty response' };
  if (t.detectedSourceLanguage === 'en') return { status: 'not_needed' };
  if (translated === trimmed) return { status: 'not_needed' };
  // Latin-script text that comes back nearly unchanged was never in another
  // language — Google just named one for noise. See lib/translate.js.
  if (!FOREIGN_SCRIPT_RE.test(trimmed) && similarity(trimmed, translated) >= 0.85) {
    return { status: 'not_needed' };
  }
  return { status: 'translated', text: translated, from: t.detectedSourceLanguage };
}

async function run(label, rows, { idField, textField, enField, table }) {
  console.log(`\n── ${label} — ${rows.length} row(s) without a translation`);
  let translated = 0;
  let alreadyEnglish = 0;
  let failed = 0;

  for (const row of rows) {
    if (quotaOut) {
      failed += 1;
      continue;
    }
    const result = await translateToEnglish(row[textField]);

    if (result.status === 'not_needed') {
      alreadyEnglish += 1;
      continue;
    }
    if (result.status === 'failed') {
      failed += 1;
      console.log(`  ✗ ${row[idField]}: ${result.error}`);
      continue;
    }

    const preview = row[textField].replace(/\s+/g, ' ').slice(0, 60);
    console.log(`  ✓ ${row[idField]} [${result.from}] "${preview}…"`);
    console.log(`      → "${result.text.replace(/\s+/g, ' ').slice(0, 60)}…"`);

    if (WRITE) {
      const { error } = await supabase
        .from(table)
        .update({ [enField]: result.text })
        .eq(idField, row[idField]);
      if (error) {
        console.error(`      DB update failed: ${error.message}`);
        failed += 1;
        continue;
      }
    }
    translated += 1;
    await new Promise((r) => setTimeout(r, 120));
  }

  console.log(`  translated ${translated} · already English ${alreadyEnglish} · failed ${failed}`);
  return { translated, alreadyEnglish, failed };
}

async function main() {
  console.log(`backfill-bio-en — ${WRITE ? 'WRITE' : 'dry run'}`);

  const totals = { translated: 0, alreadyEnglish: 0, failed: 0 };
  const add = (r) => {
    totals.translated += r.translated;
    totals.alreadyEnglish += r.alreadyEnglish;
    totals.failed += r.failed;
  };

  if (!ONLY_EMPLOYERS) {
    const helpers = await selectAll('helper_profiles', 'helper_ref, bio, bio_en', (q) =>
      q.not('bio', 'is', null).is('bio_en', null)
    );
    add(await run('helper bios', helpers.filter((h) => (h.bio || '').trim()), {
      idField: 'helper_ref',
      textField: 'bio',
      enField: 'bio_en',
      table: 'helper_profiles',
    }));
  }

  if (!ONLY_HELPERS) {
    const employers = await selectAll(
      'employer_accounts',
      'email, job_description, job_description_en',
      (q) => q.not('job_description', 'is', null).is('job_description_en', null)
    );
    add(await run('employer job descriptions', employers.filter((e) => (e.job_description || '').trim()), {
      idField: 'email',
      textField: 'job_description',
      enField: 'job_description_en',
      table: 'employer_accounts',
    }));
  }

  console.log(
    `\nDone. translated ${totals.translated} · already English ${totals.alreadyEnglish} · failed ${totals.failed}`
  );
  if (quotaOut) {
    console.log(
      '\n⚠ Google Translate refused with a quota/rate-limit 403 and the run stopped early.\n' +
        '  Check the Translate API quota and billing in Google Cloud, then re-run.'
    );
  }
  if (!WRITE) console.log('Dry run — no DB changes. Re-run with --write to apply.');
}

main().catch((err) => {
  console.error('Backfill failed:', err);
  process.exit(1);
});
