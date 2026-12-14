#!/usr/bin/env node
/**
 * Backfill the Burmese version of existing family job texts.
 *
 * This is the mirror image of backfill-job-description-en.js, and the
 * difference matters. That one translates OUT of a foreign script so an
 * English-reading employer can read a Thai post, and skips anything already
 * Latin. This one translates INTO Burmese so a Burmese-reading helper can
 * read the post — and almost every post on the site is plain English, so
 * there is no script filter: everything that is not already Burmese is
 * translated.
 *
 * Fills both shapes:
 *   • job_description      → job_description_my      (legacy single text)
 *   • job_details[cat].text → job_details[cat].text_my (multi-job JSONB)
 *
 * Usage:
 *   node scripts/backfill-job-description-my.js          # dry run
 *   node scripts/backfill-job-description-my.js --write  # apply to DB
 *   node scripts/backfill-job-description-my.js --limit=5 --write
 *
 * Prereqs (must be in .env.local or env):
 *   NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SERVICE_KEY)
 *   GOOGLE_TRANSLATE_API_KEY
 *
 * Re-run safe: skips rows that already carry a Burmese version, and skips
 * individual categories inside job_details that already have text_my.
 *
 * Run scripts/supabase-job-description-my.sql first (adds the column).
 */

const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

// ── env loader ────────────────────────────────────────────────────────
try {
  const envPath = path.join(__dirname, '..', '.env.local');
  if (fs.existsSync(envPath)) {
    fs.readFileSync(envPath, 'utf8').split('\n').forEach(line => {
      const m = line.match(/^([A-Z_][A-Z0-9_]*)\s*=\s*(.*)$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    });
  }
} catch {}

const WRITE = process.argv.includes('--write');
const LIMIT = (() => {
  const a = process.argv.find(x => x.startsWith('--limit='));
  return a ? parseInt(a.split('=')[1], 10) : Infinity;
})();

const SUPABASE_URL  = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY   = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
const TRANSLATE_KEY = process.env.GOOGLE_TRANSLATE_API_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in env.');
  process.exit(1);
}
if (!TRANSLATE_KEY) {
  console.error('Missing GOOGLE_TRANSLATE_API_KEY in env.');
  process.exit(1);
}

const MYANMAR_SCRIPT_RE = /[က-႟]/;

/**
 * Read the category labels straight out of lib/constants/categories.js.
 *
 * The file is ESM and this script is CommonJS, so it is parsed rather than
 * imported. Worth the trouble: the flattened text is built as
 * "<category>: <text>", and letting Google translate that English heading
 * gave "Nanny & Babysitter" -> the Burmese for "maid/babysitter", which is
 * the wrong job and collides with Housekeeper. The stored labels are the
 * checked ones, so use those and translate only the body.
 */
function loadCategoryLabels() {
  const parser = require('@babel/parser');
  const traverse = require('@babel/traverse').default;
  const src = fs.readFileSync(path.join(__dirname, '..', 'lib', 'constants', 'categories.js'), 'utf8');
  const order = [];
  const label = {};
  traverse(parser.parse(src, { sourceType: 'module' }), {
    ObjectExpression(p) {
      const props = p.node.properties.filter(x => x.type === 'ObjectProperty');
      const get = n => props.find(x => (x.key.name || x.key.value) === n);
      const v = get('value'), en = get('en'), my = get('my');
      if (!v || !en || v.value.type !== 'StringLiteral') return;
      const slug = v.value.value;
      if (label[slug]) return;            // first list wins (CATEGORIES)
      order.push(slug);
      label[slug] = {
        en: en.value.value,
        my: my && my.value.type === 'StringLiteral' ? my.value.value : null,
      };
    },
  });
  return { order, label };
}

const CATS = loadCategoryLabels();

async function translate(text) {
  const url = `https://translation.googleapis.com/language/translate/v2?key=${TRANSLATE_KEY}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ q: text, target: 'my', format: 'text' }),
  });
  if (!res.ok) {
    console.error(`  Translate API error ${res.status}: ${await res.text()}`);
    return null;
  }
  const json = await res.json();
  const out = json.data?.translations?.[0]?.translatedText?.trim() || null;
  return out && out !== text.trim() ? out : null;
}

async function main() {
  console.log(`backfill-job-description-my — ${WRITE ? 'WRITE' : 'dry run'}`);
  console.log('');

  const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: rows, error } = await supabase
    .from('employer_accounts')
    .select('employer_ref, first_name, job_description, job_description_my, job_details')
    .not('job_description', 'is', null);

  if (error) {
    console.error('Query failed:', error);
    process.exit(1);
  }

  // Already Burmese, or already backfilled — nothing to do.
  const pending = rows.filter(r => {
    if (r.job_description_my) return false;
    return !MYANMAR_SCRIPT_RE.test(r.job_description || '');
  });
  // --limit is a test harness, not a filter: count the real work first, or
  // the "already done" line reports the limit as progress.
  const todo = pending.slice(0, LIMIT);

  console.log(`${rows.length} job post(s) in total.`);
  console.log(`  • ${pending.length} need a Burmese version`);
  console.log(`  • ${rows.length - pending.length} already have one, or are already Burmese`);
  if (todo.length < pending.length) {
    console.log(`  • --limit=${LIMIT}: only the first ${todo.length} will be touched this run`);
  }
  console.log('');

  let done = 0, failed = 0, details = 0;
  for (const row of todo) {
    const my = await translate(row.job_description);
    if (!my) {
      console.log(`  ✗ ${row.employer_ref} (${row.first_name}): translation failed/no-op`);
      failed += 1;
      continue;
    }

    // The multi-job JSONB carries its own per-category texts; a family that
    // uses it has several, and the flat column is only their concatenation.
    let patchedDetails = null;
    if (row.job_details && typeof row.job_details === 'object') {
      const next = { ...row.job_details };
      let touched = false;
      for (const [cat, entry] of Object.entries(next)) {
        const text = typeof entry?.text === 'string' ? entry.text.trim() : '';
        if (!text || entry.text_my || MYANMAR_SCRIPT_RE.test(text)) continue;
        const catMy = await translate(text);
        if (!catMy) continue;
        next[cat] = { ...entry, text_my: catMy };
        touched = true;
        details += 1;
        await new Promise(r => setTimeout(r, 100));
      }
      if (touched) patchedDetails = next;
    }

    // When the family uses the multi-job boxes, rebuild the flattened text
    // from those pieces with the stored Burmese headings, instead of keeping
    // Google's rendering of the English ones. Mirrors buildJobDetailsPatch().
    let flatMy = my;
    if (patchedDetails) {
      const parts = [];
      for (const slug of CATS.order) {
        const entry = patchedDetails[slug];
        const text = typeof entry?.text === 'string' ? entry.text.trim() : '';
        if (!text) continue;
        const head = CATS.label[slug]?.my || CATS.label[slug]?.en || slug;
        parts.push(`${head}: ${entry.text_my || text}`);
      }
      if (parts.length) flatMy = parts.join('\n\n');
    }

    const preview = row.job_description.slice(0, 40).replace(/\n/g, ' ');
    console.log(`  ✓ ${row.employer_ref} (${row.first_name}): "${preview}…" → "${flatMy.slice(0, 40)}…"`);

    if (WRITE) {
      const patch = { job_description_my: flatMy };
      if (patchedDetails) patch.job_details = patchedDetails;
      const { error: updateError } = await supabase
        .from('employer_accounts')
        .update(patch)
        .eq('employer_ref', row.employer_ref);
      if (updateError) {
        console.error(`    DB update failed:`, updateError.message);
        failed += 1;
        continue;
      }
    }
    done += 1;
    await new Promise(r => setTimeout(r, 100));
  }

  console.log('');
  console.log(`Done. Posts: ${done}. Single job boxes inside them: ${details}. Failed: ${failed}.`);
  if (!WRITE) {
    console.log('Dry run — no DB changes. Re-run with --write to apply.');
  }
}

main().catch(err => {
  console.error('Backfill failed:', err);
  process.exit(1);
});
