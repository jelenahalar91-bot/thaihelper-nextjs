/**
 * Google Cloud Translation API v2 wrapper.
 * Translates text between languages, primarily for message translation.
 */

const TRANSLATE_URL = 'https://translation.googleapis.com/language/translate/v2';

// Google's Translate v2 quota ("queries per 100 seconds per user") returns a
// 403 userRateLimitExceeded under normal registration bursts — a handful of
// signups within a few seconds is enough to trip it. That's transient, so we
// retry with backoff instead of permanently storing untranslated text (which
// is what happened silently for ~40% of Thai-named helpers before this fix).
const RATE_LIMIT_RETRIES = 3;
const RATE_LIMIT_BACKOFF_MS = [500, 1500, 3000];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function isRateLimitStatus(status, bodyText) {
  if (status === 429) return true;
  if (status === 403) return /rateLimitExceeded/i.test(bodyText || '');
  return false;
}

export async function translateText(text, targetLang, sourceLang = null) {
  const apiKey = process.env.GOOGLE_TRANSLATE_API_KEY;

  if (!apiKey) {
    console.warn('GOOGLE_TRANSLATE_API_KEY not set, skipping translation');
    return null;
  }

  if (!text?.trim()) return null;

  // Short-circuit if source equals target
  if (sourceLang && sourceLang === targetLang) return text;

  const body = {
    q: text,
    target: targetLang,
    format: 'text',
  };
  // Google's DETECT endpoint can answer with a romanised-script code —
  // hi-Latn for Hindi typed in Latin letters, and in the thirty days to
  // 2026-11-24 also bn-Latn, zh-Latn, ta-Latn, ar-Latn, ru-Latn and el-Latn.
  // Its TRANSLATE endpoint refuses every one of them: 400, "Bad language
  // pair: hi-Latn|en". Thirteen messages went through untranslated because
  // of it.
  //
  // Dropping the source rather than the translation, because unlike "und"
  // (see detectLanguage) this is real text in a real language — somebody
  // writing their own language in our alphabet. Google detects it again on
  // its own during the translate call and usually copes. The detected code
  // is still stored on the message, so source_language stays truthful.
  if (sourceLang && !/-Latn$/i.test(sourceLang)) body.source = sourceLang;

  for (let attempt = 0; attempt <= RATE_LIMIT_RETRIES; attempt++) {
    try {
      const response = await fetch(`${TRANSLATE_URL}?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const bodyText = await response.text();
        if (isRateLimitStatus(response.status, bodyText) && attempt < RATE_LIMIT_RETRIES) {
          console.warn(`Translation rate limited, retrying in ${RATE_LIMIT_BACKOFF_MS[attempt]}ms`);
          await sleep(RATE_LIMIT_BACKOFF_MS[attempt]);
          continue;
        }
        console.error('Translation API error:', response.status, bodyText);
        return null;
      }

      const result = await response.json();
      const translation = result.data?.translations?.[0];

      return {
        translatedText: translation?.translatedText || null,
        detectedSourceLanguage: translation?.detectedSourceLanguage || sourceLang,
      };
    } catch (err) {
      console.error('Translation failed:', err.message);
      return null;
    }
  }

  return null;
}

// Thai Unicode block — used to detect Thai-script names at registration.
// Name romanization uses a Thai-specific prefix trick (see romanizeThaiName)
// so we keep this narrow detector even though `hasForeignScript` is broader.
const THAI_SCRIPT_RE = /[\u0E00-\u0E7F]/;

export function hasThaiScript(text) {
  return THAI_SCRIPT_RE.test(text || '');
}

// Scripts beyond Latin that we want to auto-translate for English-reading
// employers. Covers SEA (Thai, Burmese, Khmer, Lao), CJK, Korean, Indic
// (Devanagari/Bengali/Tamil), Arabic and Cyrillic — basically anything an
// English speaker can't read. Latin-with-diacritics (Vietnamese, Tagalog,
// Spanish, etc.) is intentionally NOT included; English readers can usually
// puzzle through those.
const FOREIGN_SCRIPT_RE = /[\u0400-\u04FF\u0600-\u06FF\u0900-\u097F\u0980-\u09FF\u0B80-\u0BFF\u0E00-\u0E7F\u0E80-\u0EFF\u1000-\u109F\u1780-\u17FF\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/;

export function hasForeignScript(text) {
  return FOREIGN_SCRIPT_RE.test(text || '');
}

/**
 * If `text` contains Thai script, romanize it and return "Romanized (ไทย)".
 * Otherwise return the input unchanged. Lets English-reading employers see a
 * readable name while preserving the original for Thai speakers. Falls back
 * to the original input if the Translate API is unavailable.
 *
 * Why: Google Translate translates Thai words by meaning ("ประคอง" → "support"),
 * not phonetics. Wrapping the name in "ชื่อของฉันคือ {name}" ("My name is …")
 * forces Google to treat it as a proper noun and transliterate instead.
 */
export async function romanizeThaiName(text) {
  const trimmed = (text || '').trim();
  if (!trimmed || !hasThaiScript(trimmed)) return trimmed;

  const result = await translateText(`ชื่อของฉันคือ ${trimmed}`, 'en', 'th');
  const raw = result?.translatedText?.trim();
  if (!raw) return trimmed;

  // Strip the "My name is " prefix and any trailing period.
  const romanized = raw.replace(/^my name is\s*/i, '').replace(/[.!?]+$/, '').trim();
  if (!romanized || romanized === trimmed) return trimmed;

  return `${romanized} (${trimmed})`;
}

/**
 * If `text` contains a non-English script (Thai, Burmese, Khmer, Lao, CJK,
 * Korean, Indic, Arabic, Cyrillic, ...) translate it to English and return
 * the translation. Otherwise return null (caller should fall back to
 * original). Source language is auto-detected by Google so this works for
 * any of the supported scripts without us having to know which one upfront.
 */
export async function translateForeignText(text) {
  const trimmed = (text || '').trim();
  if (!trimmed || !hasForeignScript(trimmed)) return null;

  const result = await translateText(trimmed, 'en'); // auto-detect source
  const translated = result?.translatedText?.trim();
  if (!translated || translated === trimmed) return null;
  return translated;
}

// Back-compat alias — older imports may still reference this name.
export const translateThaiText = translateForeignText;

/**
 * How alike two strings are, 0 to 1, by edit distance over their letters and
 * digits alone. Capped at 300 characters because that is plenty to tell a
 * translation from a rewrite, and the comparison is quadratic.
 */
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
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)
      );
    }
    [prev, cur] = [cur, prev];
  }
  return 1 - prev[y.length] / Math.max(x.length, y.length);
}

/**
 * Translate a long free-text field (bio, job description) to English,
 * whichever language it was written in.
 *
 * Why this exists next to translateForeignText(): that one decides by SCRIPT,
 * so it only ever fires for Thai, Burmese, Khmer, CJK and friends. A bio
 * written in German, Vietnamese or Tagalog is Latin script, so it was stored
 * untranslated and shown as-is to every reader — "Ich bin Theresa, 29 Jahre
 * alt, ausgebildete Altenpflegehelferin" sat on an English-language card for
 * weeks. Language, not alphabet, is the thing we actually care about, and
 * Google reports the detected language in the same response that carries the
 * translation, so this costs one call rather than two.
 *
 * Only for long free text. Short fields (area, education, names) stay on the
 * script test: Google happily "translates" a Latin-script place name into
 * something else entirely, and mangling "Siam / Pathum Wan" is worse than
 * leaving it alone.
 *
 * Returns a tagged result instead of a bare string so callers can tell the
 * two null-ish outcomes apart:
 *   translated  — use `text`
 *   not_needed  — the original is already English; store null
 *   failed      — the API said no; DO NOT write null over a good translation
 *
 * That last case is not hypothetical: while the Translate quota was out, any
 * profile edit ran this, got null, and wiped the English version of a bio
 * that had been translated fine months earlier.
 */
export async function translateToEnglish(text) {
  const trimmed = (text || '').trim();
  if (!trimmed) return { status: 'not_needed' };

  const result = await translateText(trimmed, 'en'); // auto-detect source
  if (!result) return { status: 'failed' };

  const translated = result.translatedText?.trim();
  if (!translated) return { status: 'failed' };

  // Google echoes English input back unchanged; either signal is enough.
  if (result.detectedSourceLanguage === 'en') return { status: 'not_needed' };
  if (translated === trimmed) return { status: 'not_needed' };

  // Google will name a language for text that is really just noise. A job
  // post reading "Gggghhhhhhhhhhhh" came back as Tagalog and was "translated"
  // into the same thing a few h longer, which then displaced the original on
  // the card. If Latin-script text comes back nearly unchanged, there was
  // nothing to translate. Foreign-script text is exempt: a real Thai-to-
  // English translation never resembles its source, so the test can only
  // cost us there.
  if (!hasForeignScript(trimmed) && similarity(trimmed, translated) >= 0.85) {
    return { status: 'not_needed' };
  }

  return { status: 'translated', text: translated };
}

const MYANMAR_SCRIPT_RE = /[\u1000-\u109F]/;

export function hasMyanmarScript(text) {
  return MYANMAR_SCRIPT_RE.test(text || '');
}

/**
 * Translate free text INTO Burmese, for readers browsing the site in Burmese.
 *
 * The mirror of translateToEnglish(), and the direction is the whole point.
 * That one exists so an English-reading employer can read a Thai bio, so it
 * stops as soon as the source is already English. Here the reader is the
 * migrant worker and the source nearly always IS English — 314 of the 331
 * job texts on the site. So English input is translated, not skipped.
 *
 * Same result shape as translateToEnglish, so callers treat both alike.
 */
export async function translateToBurmese(text) {
  const trimmed = (text || '').trim();
  if (!trimmed) return { status: 'not_needed' };
  if (hasMyanmarScript(trimmed)) return { status: 'not_needed' };

  const result = await translateText(trimmed, 'my'); // auto-detect source
  if (!result) return { status: 'failed' };

  const translated = result.translatedText?.trim();
  if (!translated || translated === trimmed) return { status: 'failed' };

  // The same noise guard as translateToEnglish, in the form this direction
  // allows: real Burmese output is in Burmese script. Text that comes back
  // still in Latin letters was never translated — "Gggghhhhhhhh" and the
  // like — and storing it would displace the original on the card.
  if (!hasMyanmarScript(translated)) return { status: 'not_needed' };

  return { status: 'translated', text: translated };
}

/**
 * Detect the language of a text string.
 */
export async function detectLanguage(text) {
  const apiKey = process.env.GOOGLE_TRANSLATE_API_KEY;
  if (!apiKey || !text?.trim()) return null;

  try {
    const response = await fetch(
      `https://translation.googleapis.com/language/translate/v2/detect?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ q: text }),
      }
    );

    if (!response.ok) return null;

    const result = await response.json();
    const detected = result.data?.detections?.[0]?.[0]?.language || null;

    // "und" is Google's code for "I could not tell" — it is an answer, not a
    // language, and passing it back as a source makes the translate endpoint
    // reject the call with 400 "Source language: und". That was 51 messages
    // in the 30 days to 2026-11-18, every one of them a phone number or a
    // single emoji: not a single letter between them, so there was never
    // anything to translate. The message always went out in full; what it
    // produced was a failed-translation flag on the client and a stack of
    // errors in the log that made real failures harder to see.
    //
    // Reporting it as "not detected" lets the caller skip translation, which
    // is the correct outcome for "0812345678".
    return detected === 'und' ? null : detected;
  } catch {
    return null;
  }
}
