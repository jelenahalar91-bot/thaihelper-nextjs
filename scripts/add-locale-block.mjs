#!/usr/bin/env node
/**
 * Add a locale block to every per-page `T` object that has `en` and `th`
 * but not the target locale yet.
 *
 * Why a script and not hand-editing: the site carries ~1,900 UI strings
 * spread over 48 files, in three different shapes
 *   { en: { k: 'text' }, th: { k: '...' } }          — the common one
 *   { label: { en: 'text', th: '...' } }             — per-entry pairs
 *   { en: { '0': 'text' }, th: { '0': '...' } }      — quoted keys
 * and the rule "wherever an `en` sibling sits next to a `th` sibling, add
 * a `<locale>` sibling" covers all three. We find those siblings with a
 * real JS parse rather than a regex, copy the `en` value's SOURCE text,
 * and swap only the string literals inside it for their translations. The
 * structure — nested objects, arrow functions, JSX, template placeholders
 * — is therefore preserved byte for byte, which a regex cannot promise.
 *
 *   node scripts/add-locale-block.mjs --lang=my --dry-run
 *   node scripts/add-locale-block.mjs --lang=my
 *   node scripts/add-locale-block.mjs --lang=my pages/index.js
 *
 * Translations are cached in .locale-cache/<lang>.json so a re-run after a
 * crash costs nothing. Delete the cache to re-translate from scratch.
 *
 * AFTER a successful run, the locale is translated but not yet offered:
 *   1. add it to SITE_LOCALES in lib/constants/locales.js  — this is what
 *      turns on the switcher entry, the canonical and the hreflang tags;
 *   2. add it to SITE_LOCALES in next-sitemap.config.js too (CommonJS, so
 *      it cannot import the list);
 *   3. spot-check the result by back-translating, the same way Thai copy is
 *      checked: node scripts/check-thai-copy.mjs reads Thai specifically,
 *      so pass --lang to this script's sibling check or eyeball a sample.
 * Doing 1 before the strings exist is the one thing to avoid: the switcher
 * would offer a language and the page would answer in English, and Google
 * would be told a duplicate of the whole site is a translation.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';
import { parse } from '@babel/parser';
import _traverse from '@babel/traverse';

const traverse = _traverse.default || _traverse;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');

// ── env ────────────────────────────────────────────────────────────────────
const envPath = path.join(ROOT, '.env.local');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const m = line.match(/^([A-Z_][A-Z0-9_]*)\s*=\s*(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}

const args = process.argv.slice(2);
const LANG = (args.find((a) => a.startsWith('--lang=')) || '--lang=my').split('=')[1];
const DRY = args.includes('--dry-run');
const LIST = args.includes('--list');
const explicitFiles = args.filter((a) => !a.startsWith('--'));

const KEY = process.env.GOOGLE_TRANSLATE_API_KEY;
if (!KEY && !LIST) {
  console.error('GOOGLE_TRANSLATE_API_KEY missing in .env.local');
  process.exit(1);
}

// ── translation cache ──────────────────────────────────────────────────────
const cacheDir = path.join(ROOT, '.locale-cache');
const cachePath = path.join(cacheDir, `${LANG}.json`);
fs.mkdirSync(cacheDir, { recursive: true });
const cache = fs.existsSync(cachePath) ? JSON.parse(fs.readFileSync(cachePath, 'utf8')) : {};
const saveCache = () => fs.writeFileSync(cachePath, JSON.stringify(cache, null, 2));

// ── what not to translate ──────────────────────────────────────────────────
// Keys whose values are machine-facing, not prose.
const SKIP_KEYS = new Set([
  'href', 'url', 'src', 'slug', 'path', 'locale', 'lang', 'code', 'id', 'key',
  'icon', 'img', 'image', 'color', 'colour', 'bg', 'className', 'class', 'style',
  'flag', 'emoji', 'tag', 'name_en', 'value', 'email', 'phone',
]);

function skipString(text, keyName) {
  const s = (text || '').trim();
  if (!s) return true;
  if (!/[A-Za-z]/.test(s)) return true;              // digits/punctuation/emoji only
  if (/^https?:\/\//i.test(s)) return true;          // URLs
  if (/^\/[\w\-/[\]().]*$/.test(s)) return true;     // route paths
  if (/^#[0-9a-f]{3,8}$/i.test(s)) return true;      // hex colours
  if (/^[\w.+-]+@[\w.-]+\.\w+$/.test(s)) return true; // emails
  if (/^[a-z]+(-[a-z0-9]+)+$/.test(s) && s.length < 24) return true; // slug-like
  if (keyName && SKIP_KEYS.has(keyName)) return true;
  return false;
}

// ── Google Translate (batched) ─────────────────────────────────────────────
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function translateBatch(texts) {
  const url = `https://translation.googleapis.com/language/translate/v2?key=${KEY}`;
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ q: texts, source: 'en', target: LANG, format: 'text' }),
    });
    if (res.ok) {
      const json = await res.json();
      return json.data.translations.map((t) => decodeEntities(t.translatedText));
    }
    const body = await res.text();
    if ((res.status === 429 || res.status === 403) && attempt < 4) {
      await sleep([600, 1500, 3000, 6000][attempt]);
      continue;
    }
    throw new Error(`Translate API ${res.status}: ${body.slice(0, 300)}`);
  }
  throw new Error('Translate API: retries exhausted');
}

// Google returns HTML entities even with format:'text' for quotes/ampersands.
function decodeEntities(s) {
  return String(s)
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&apos;/g, "'")
    .replace(/&gt;/g, '>').replace(/&lt;/g, '<')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
}

async function translateAll(texts) {
  const todo = [...new Set(texts.filter((t) => !(t in cache)))];
  if (!todo.length) return;
  const BATCH = 64;
  for (let i = 0; i < todo.length; i += BATCH) {
    const slice = todo.slice(i, i + BATCH);
    const out = await translateBatch(slice);
    slice.forEach((src, j) => { cache[src] = out[j]; });
    saveCache();
    process.stderr.write(`    translated ${Math.min(i + BATCH, todo.length)}/${todo.length}\r`);
  }
  process.stderr.write('\n');
}

// ── placeholder round-trip for template literals ───────────────────────────
// `Hi ${name}, you have ${n} messages` becomes
// `Hi [[0]], you have [[1]] messages`, which Google keeps intact and can
// reorder — important, because Burmese word order differs from English.
const TOKEN = (i) => `[[${i}]]`;
const TOKEN_RE = /\[\[(\d+)\]\]/g;

// {name}, {n}, {date} … in einfachen Strings. Google lässt sie meist in Ruhe,
// aber eben nur meist — der Vergleich vorher/nachher ist die Absicherung.
const BRACE_RE = /\{[A-Za-z_][A-Za-z0-9_]*\}/g;
export const bracePlaceholders = (s) => ((s || '').match(BRACE_RE) || []).sort().join('\u0000');

export function templateToText(node, src) {
  let out = '';
  node.quasis.forEach((q, i) => {
    out += q.value.cooked ?? q.value.raw;
    if (i < node.expressions.length) out += TOKEN(i);
  });
  return out;
}

function textToTemplate(text, node, src) {
  const exprSrc = node.expressions.map((e) => src.slice(e.start, e.end));
  // Every placeholder must survive, or we keep the English.
  const found = [...text.matchAll(TOKEN_RE)].map((m) => Number(m[1]));
  const need = exprSrc.map((_, i) => i);
  if (need.some((i) => !found.includes(i))) return null;
  let out = text
    .replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${')
    .replace(TOKEN_RE, (_, i) => '${' + exprSrc[Number(i)] + '}');
  return '`' + out + '`';
}

// ── collect translatable literals inside a node ────────────────────────────
function collectLiterals(valueNode, fileAst, src) {
  const hits = [];
  traverse(fileAst, {
    noScope: true,
    enter(p) {
      const n = p.node;
      if (n.start < valueNode.start || n.end > valueNode.end) return;
      // never translate a property KEY
      if (p.parent && p.parent.type === 'ObjectProperty' && p.parent.key === n) return;
      // never translate member access or import sources
      if (p.parent && (p.parent.type === 'MemberExpression' || p.parent.type === 'ImportDeclaration')) return;

      const keyName = nearestKey(p);

      if (n.type === 'StringLiteral') {
        if (skipString(n.value, keyName)) return;
        hits.push({ start: n.start, end: n.end, kind: 'string', text: n.value });
      } else if (n.type === 'TemplateLiteral') {
        const text = templateToText(n, src);
        if (skipString(text.replace(TOKEN_RE, ' '), keyName)) return;
        hits.push({ start: n.start, end: n.end, kind: 'template', text, node: n });
      } else if (n.type === 'JSXText') {
        if (skipString(n.value, keyName)) return;
        hits.push({ start: n.start, end: n.end, kind: 'jsxtext', text: n.value });
      }
    },
  });
  // drop nested hits (a string inside a template we already took)
  hits.sort((a, b) => a.start - b.start || b.end - a.end);
  const top = [];
  for (const h of hits) {
    if (top.length && h.start >= top[top.length - 1].start && h.end <= top[top.length - 1].end) continue;
    top.push(h);
  }
  return top;
}

function nearestKey(p) {
  let cur = p;
  while (cur) {
    if (cur.parent && cur.parent.type === 'ObjectProperty' && cur.parent.value === cur.node) {
      const k = cur.parent.key;
      return k.type === 'Identifier' ? k.name : (k.type === 'StringLiteral' ? k.value : null);
    }
    cur = cur.parentPath;
  }
  return null;
}

// ── find en/th sibling pairs ───────────────────────────────────────────────
function findTargets(src, file) {
  const ast = parse(src, {
    sourceType: 'module',
    plugins: ['jsx', 'typescript', 'classProperties', 'objectRestSpread', 'optionalChaining', 'nullishCoalescingOperator'],
  });
  const targets = [];
  traverse(ast, {
    ObjectExpression(p) {
      const props = p.node.properties.filter((x) => x.type === 'ObjectProperty' && !x.computed);
      const byName = {};
      for (const x of props) {
        const n = x.key.type === 'Identifier' ? x.key.name : (x.key.type === 'StringLiteral' ? x.key.value : null);
        if (n) byName[n] = x;
      }
      if (!byName.en || !byName.th) return;
      if (byName[LANG]) return;
      targets.push({ en: byName.en, th: byName.th });
    },
  });
  // outermost first for reporting, but we patch innermost/last first
  return { ast, targets };
}

// ── main ───────────────────────────────────────────────────────────────────
const files = explicitFiles.length
  ? explicitFiles
  : execSync(`grep -rl "^\\s*th:" pages components lib content 2>/dev/null || true`, { cwd: ROOT, encoding: 'utf8' })
      .trim().split('\n').filter(Boolean)
      .concat(
        execSync(`grep -rl "th:\\s*'" pages components lib content 2>/dev/null || true`, { cwd: ROOT, encoding: 'utf8' })
          .trim().split('\n').filter(Boolean)
      );

const unique = [...new Set(files)].filter((f) => fs.existsSync(path.join(ROOT, f))).sort();

let grandTotal = 0;
const perFile = [];

for (const rel of unique) {
  const abs = path.join(ROOT, rel);
  const src = fs.readFileSync(abs, 'utf8');
  let found;
  try {
    found = findTargets(src, rel);
  } catch (e) {
    perFile.push({ rel, error: e.message.split('\n')[0] });
    continue;
  }
  if (!found.targets.length) continue;

  const all = [];
  for (const t of found.targets) {
    const lits = collectLiterals(t.en.value, found.ast, src);
    all.push({ ...t, lits });
    grandTotal += lits.length;
  }
  perFile.push({ rel, src, ast: found.ast, groups: all });
}

if (LIST) {
  for (const f of perFile) {
    if (f.error) { console.log(`!! ${f.rel}: ${f.error}`); continue; }
    const n = f.groups.reduce((a, g) => a + g.lits.length, 0);
    console.log(`${String(n).padStart(5)}  ${f.rel}`);
    if (process.env.VERBOSE) {
      for (const g of f.groups) for (const l of g.lits) console.log(`        [${l.kind}] ${JSON.stringify(l.text).slice(0, 160)}`);
    }
  }
  console.log('---');
  console.log('files:', perFile.filter((f) => !f.error).length, 'literals:', grandTotal);
  process.exit(0);
}

// translate everything up front so batching is efficient
const allTexts = [];
for (const f of perFile) if (!f.error) for (const g of f.groups) for (const l of g.lits) allTexts.push(l.text);
console.log(`Translating ${new Set(allTexts).size} unique strings -> ${LANG} ...`);
await translateAll(allTexts);

// ── patch files ────────────────────────────────────────────────────────────
let written = 0;
for (const f of perFile) {
  if (f.error) { console.log(`!! ${f.rel}: ${f.error}`); continue; }
  let src = f.src;

  // patch from the bottom of the file upward so offsets stay valid
  const groups = [...f.groups].sort((a, b) => b.th.end - a.th.end);

  for (const g of groups) {
    const enStart = g.en.value.start;
    const enEnd = g.en.value.end;
    let body = f.src.slice(enStart, enEnd);

    // replace literals back-to-front within the copied en source
    const lits = [...g.lits].sort((a, b) => b.start - a.start);
    let failed = 0;
    let mangled = 0;
    for (const l of lits) {
      const tr = cache[l.text];
      if (!tr || tr === l.text) continue;
      // Google übersetzt gelegentlich das Wort INNERHALB eines {platzhalters}:
      // am 10.12.2026 kam "{date}" als "{ရက်စွဲ}" zurück, was keine
      // .replace()-Ersetzung je wieder trifft. Template-Literale sind über
      // [[0]]-Token dagegen geschützt, einfache Strings nicht — also hier
      // prüfen und im Zweifel beim Englischen bleiben.
      if (bracePlaceholders(l.text) !== bracePlaceholders(tr)) { mangled++; continue; }
      let replacement;
      if (l.kind === 'template') {
        replacement = textToTemplate(tr, l.node, f.src);
        if (!replacement) { failed++; continue; }
      } else if (l.kind === 'jsxtext') {
        replacement = tr;
      } else {
        replacement = JSON.stringify(tr);
      }
      body = body.slice(0, l.start - enStart) + replacement + body.slice(l.end - enStart);
    }
    if (failed) console.log(`   ~ ${f.rel}: ${failed} template(s) kept in English (placeholder lost)`);
    if (mangled) console.log(`   ~ ${f.rel}: ${mangled} string(s) kept in English ({placeholder} was translated)`);

    // insert after the th property, matching its indentation and comma style
    const thEnd = g.th.end;
    const lineStart = f.src.lastIndexOf('\n', g.th.start) + 1;
    const indent = f.src.slice(lineStart, g.th.start).match(/^\s*/)[0];
    const afterTh = f.src.slice(thEnd, thEnd + 1);
    const comma = afterTh === ',' ? '' : ',';
    const insertAt = afterTh === ',' ? thEnd + 1 : thEnd;
    const insertion = `${comma}\n${indent}${LANG}: ${body},`;
    src = src.slice(0, insertAt) + insertion + src.slice(insertAt);
  }

  if (DRY) {
    console.log(`-- ${f.rel}: would add ${f.groups.length} ${LANG} block(s), ${f.groups.reduce((a, g) => a + g.lits.length, 0)} strings`);
  } else {
    fs.writeFileSync(abs(f.rel), src);
    console.log(`++ ${f.rel}: +${f.groups.length} ${LANG} block(s)`);
    written++;
  }
}
function abs(rel) { return path.join(ROOT, rel); }
console.log(DRY ? 'dry run, nothing written' : `wrote ${written} file(s)`);
