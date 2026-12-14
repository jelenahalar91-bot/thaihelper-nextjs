#!/usr/bin/env node
/**
 * Dritte Sprache in fest verdrahtete `lang === 'th' ? … : …`-Weichen einziehen.
 *
 * Der Schwesterskript `add-locale-block.mjs` fasst nur `{ en: …, th: … }`-
 * Objekte an. Daneben steht im Code eine zweite Schicht: Ternäre, die direkt
 * zwischen Thai und Englisch entscheiden. Für jede weitere Sprache fällt dort
 * stillschweigend Englisch heraus — was niemandem auffällt, weil nichts
 * kaputtgeht.
 *
 * Umbau, rein additiv:
 *     lang === 'th' ? THAI : ENGLISCH
 *   → lang === 'th' ? THAI : lang === 'my' ? BURMESISCH : ENGLISCH
 *
 * Es wird NUR eingefügt, nie bestehender Code umgeschrieben: der englische
 * und der thailändische Zweig bleiben Zeichen für Zeichen stehen. Angefasst
 * werden ausschließlich Ternäre, deren beide Zweige String- oder
 * Template-Literale sind. Alles andere — `o.th : o.en`, `'lang-th' : ''`,
 * `'th-TH' : 'en-US'`, JSX — wird gemeldet und bleibt liegen, weil dort nicht
 * die Sprache, sondern ein Datenfeld oder eine Klasse gewählt wird.
 *
 *   node scripts/add-locale-ternary.mjs --lang=my [--dry-run] [datei …]
 *
 * VERBOSE=1 zeigt jede Übersetzung. Cache unter .locale-cache/.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { parse } from '@babel/parser';
import _traverse from '@babel/traverse';
const traverse = _traverse.default || _traverse;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');

const envPath = path.join(ROOT, '.env.local');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const m = line.match(/^([A-Z_][A-Z0-9_]*)\s*=\s*(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}
const KEY = process.env.GOOGLE_TRANSLATE_API_KEY;
if (!KEY) { console.error('GOOGLE_TRANSLATE_API_KEY fehlt in .env.local'); process.exit(1); }

const args = process.argv.slice(2);
const LANG = (args.find((a) => a.startsWith('--lang=')) || '--lang=my').split('=')[1];
const DRY = args.includes('--dry-run');
const VERBOSE = process.env.VERBOSE === '1';
const files = args.filter((a) => !a.startsWith('--'));
if (!files.length) { console.error('Keine Dateien angegeben.'); process.exit(1); }

const cacheDir = path.join(ROOT, '.locale-cache');
const cachePath = path.join(cacheDir, `${LANG}.json`);
fs.mkdirSync(cacheDir, { recursive: true });
const cache = fs.existsSync(cachePath) ? JSON.parse(fs.readFileSync(cachePath, 'utf8')) : {};
const saveCache = () => fs.writeFileSync(cachePath, JSON.stringify(cache, null, 2));

const TOKEN = (i) => `[[${i}]]`;
const TOKEN_RE = /\[\[(\d+)\]\]/g;
const BRACE_RE = /\{[A-Za-z_][A-Za-z0-9_]*\}/g;
const braces = (s) => ((s || '').match(BRACE_RE) || []).sort().join('\u0000');

const decode = (s) => s
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function translateBatch(texts) {
  for (let attempt = 0; ; attempt++) {
    const body = new URLSearchParams();
    body.set('source', 'en'); body.set('target', LANG); body.set('format', 'text');
    for (const t of texts) body.append('q', t);
    const res = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${KEY}`,
      { method: 'POST', body });
    const json = await res.json();
    if (json.data) return json.data.translations.map((t) => decode(t.translatedText));
    if (attempt >= 3) throw new Error(JSON.stringify(json).slice(0, 300));
    await sleep(1500 * (attempt + 1));
  }
}

async function fill(texts) {
  const todo = [...new Set(texts)].filter((t) => !(t in cache));
  for (let i = 0; i < todo.length; i += 20) {
    const slice = todo.slice(i, i + 20);
    const out = await translateBatch(slice);
    slice.forEach((t, n) => { cache[t] = out[n]; if (VERBOSE) console.log(`   ${JSON.stringify(t)}\n     → ${JSON.stringify(out[n])}`); });
    saveCache();
  }
}

function templateText(node) {
  let out = '';
  node.quasis.forEach((q, i) => {
    out += q.value.cooked ?? q.value.raw;
    if (i < node.expressions.length) out += TOKEN(i);
  });
  return out;
}

function textToTemplate(text, node, src) {
  const exprSrc = node.expressions.map((e) => src.slice(e.start, e.end));
  const found = [...text.matchAll(TOKEN_RE)].map((m) => Number(m[1]));
  if (exprSrc.some((_, i) => !found.includes(i))) return null;
  const out = text.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${')
    .replace(TOKEN_RE, (_, i) => '${' + exprSrc[Number(i)] + '}');
  return '`' + out + '`';
}

let totalDone = 0, totalSkipped = 0;
const skipped = [];

for (const rel of files) {
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) { console.log(`   ! ${rel}: nicht gefunden`); continue; }
  const src = fs.readFileSync(abs, 'utf8');
  let ast;
  try { ast = parse(src, { sourceType: 'module', plugins: ['jsx'] }); }
  catch (e) { console.log(`   ! ${rel}: parst nicht — ${e.message.split('\n')[0]}`); continue; }

  const hits = [];
  traverse(ast, {
    ConditionalExpression(p) {
      const n = p.node, t = n.test;
      if (t.type !== 'BinaryExpression' || t.operator !== '==='
        || t.left.type !== 'Identifier' || t.left.name !== 'lang'
        || t.right.type !== 'StringLiteral' || t.right.value !== 'th') return;
      // schon umgebaut? dann ist der Alternativzweig selbst so ein Ternär
      if (n.alternate.type === 'ConditionalExpression') return;
      const kind = n.alternate.type;
      if (kind === 'StringLiteral') hits.push({ node: n, kind: 'string', text: n.alternate.value });
      else if (kind === 'TemplateLiteral') hits.push({ node: n, kind: 'template', text: templateText(n.alternate) });
      else skipped.push(`${rel}:${n.loc.start.line}  ${kind} (${src.slice(n.start, n.start + 60).replace(/\s+/g, ' ')}…)`);
    },
  });

  if (!hits.length) { if (VERBOSE) console.log(`   = ${rel}: nichts umzubauen`); continue; }
  await fill(hits.map((h) => h.text));

  let out = src, done = 0;
  for (const h of [...hits].sort((a, b) => b.node.alternate.start - a.node.alternate.start)) {
    const tr = cache[h.text];
    if (!tr || tr === h.text) continue;
    if (braces(h.text) !== braces(tr)) { totalSkipped++; continue; }
    let lit;
    if (h.kind === 'template') { lit = textToTemplate(tr, h.node.alternate, src); if (!lit) { totalSkipped++; continue; } }
    else lit = JSON.stringify(tr);
    const at = h.node.alternate.start;
    out = out.slice(0, at) + `lang === '${LANG}' ? ${lit} : ` + out.slice(at);
    done++;
  }
  if (done && !DRY) fs.writeFileSync(abs, out);
  console.log(`   ${DRY ? '~' : '+'} ${rel}: ${done} Weiche(n)`);
  totalDone += done;
}

console.log(`\n${DRY ? 'Probelauf — ' : ''}umgebaut: ${totalDone}`);
if (totalSkipped) console.log(`beim Englischen belassen (Platzhalter verändert): ${totalSkipped}`);
if (skipped.length) {
  console.log(`\nNICHT angefasst — wählen ein Datenfeld oder eine Klasse, keine Sprache (${skipped.length}):`);
  for (const s of skipped) console.log('   ' + s);
}
