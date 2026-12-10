/**
 * How long an engagement runs — the one vocabulary both sides of the
 * marketplace use.
 *
 * A family has said since the job-details release how long the job runs
 * (`employer_profiles.duration`). A helper said nothing at all, so the two
 * halves of the same question could never meet: a family posting an 18-night
 * villa job in Phuket had no way to narrow the list to helpers who take short
 * jobs, and a helper who would happily take one was indistinguishable from the
 * 1100 who want a permanent position. That gap is what
 * `helper_profiles.accepted_durations` closes (scripts/supabase-helper-durations.sql).
 *
 * The VALUES are shared and must stay identical on both sides — a family's
 * `duration` is matched against a helper's `accepted_durations` by string, so
 * renaming a value here silently breaks the filter rather than failing loudly.
 * Only the LABELS differ, because the question differs: the family is asked
 * how long their job runs, the helper which lengths she accepts.
 *
 * Imported by lib/constants/employer.js (which re-exports DURATIONS so every
 * existing employer-side import keeps working), the helper registration form,
 * the helper dashboard and the /helpers browse filter.
 */

// The canonical values, shortest engagement first. Used for validation on
// both API routes — anything not in here is dropped rather than stored.
export const DURATION_VALUES = ['one_time', 'short_term', 'long_term', 'ongoing'];

// Family-facing: "how long does your job run?" Single choice.
export const DURATIONS = [
  { value: 'one_time',   en: 'One-time / event',     th: 'ครั้งเดียว / งานเดี่ยว',
  my: "တစ်ကြိမ်တည်း / ပွဲ", },
  { value: 'short_term', en: 'Short-term (< 1 mo.)', th: 'ระยะสั้น (น้อยกว่า 1 เดือน)',
  my: "ရေတို (< ၁ လ)", },
  { value: 'long_term',  en: 'Long-term (1–6 mo.)',  th: 'ระยะกลาง (1–6 เดือน)',
  my: "ရေရှည် (၁-၆ လ)", },
  { value: 'ongoing',    en: 'Ongoing / permanent',  th: 'ระยะยาว / ประจำ',
  my: "ဆက်လက်လုပ်ဆောင်နေသော / အမြဲတမ်း", },
];

// Helper-facing: "which lengths do you accept?" Multiple choice — most
// helpers take more than one, and a helper who only ticked "ongoing" is
// making a real statement we should respect rather than guess around.
//
// The Thai wording is deliberately the same as DURATIONS above, only phrased
// as work rather than as a job posting: both sides read the same four
// buckets, so a family and a helper mean the same thing by "short".
// Burmese, Khmer and Lao are carried here rather than left to fall back to
// English, unlike the older option lists: this field is read by the helper
// while deciding what to tick, Myanmar helpers are the fastest-growing group
// on the platform, and a mis-ticked box here makes her invisible to exactly
// the families she wants. Each string was round-tripped through
// scripts/check-thai-copy.mjs's back-translation check before landing.
export const HELPER_DURATIONS = [
  {
    value: 'one_time',
    en: 'One-off jobs / events',
    th: 'งานจ้างครั้งเดียว',
    my: 'တစ်ခါတည်း အလုပ်များ / ပွဲများ',
    km: 'ការងារ ឬព្រឹត្តិការណ៍តែមួយ',
    lo: 'ວຽກ ຫຼື ກິດຈະກຳດຽວ',
  },
  {
    value: 'short_term',
    en: 'Short jobs (under a month)',
    th: 'งานระยะสั้น (ไม่เกิน 1 เดือน)',
    my: 'အချိန်တိုအလုပ်များ (တစ်လအောက်)',
    km: 'ការងាររយៈពេលខ្លី (តិចជាងមួយខែ)',
    lo: 'ວຽກໄລຍະສັ້ນ (ຕໍ່າກວ່າໜຶ່ງເດືອນ)',
  },
  {
    value: 'long_term',
    en: 'A few months (1–6)',
    th: 'งานระยะกลาง (1–6 เดือน)',
    my: 'လအနည်းငယ် (၁-၆)',
    km: 'ពីរបីខែ (១-៦)',
    lo: 'ສອງສາມເດືອນ (1-6)',
  },
  {
    value: 'ongoing',
    en: 'Ongoing / permanent',
    th: 'งานประจำระยะยาว',
    my: 'ဆက်လက်လုပ်ဆောင်နေသော / အမြဲတမ်း',
    km: 'កំពុងដំណើរការ / អចិន្ត្រៃយ៍',
    lo: 'ດຳເນີນຢູ່ / ຖາວອນ',
  },
];

/**
 * Parse the stored CSV into an array of valid values.
 *
 * Stored as comma-separated TEXT like every other multi-select on
 * helper_profiles (skills, languages, additional_cities) rather than as an
 * array column, so the existing Postgres `ilike '%slug%'` queries and the
 * CSV helpers in the UI keep working unchanged.
 */
export function parseDurations(csv) {
  if (!csv) return [];
  return String(csv)
    .split(',')
    .map((s) => s.trim())
    .filter((s) => DURATION_VALUES.includes(s));
}

/** Serialise a selection back to the stored CSV form, or null when empty. */
export function serializeDurations(values) {
  if (!Array.isArray(values)) return null;
  const clean = values
    .map((v) => String(v || '').trim())
    .filter((v) => DURATION_VALUES.includes(v));
  // De-duplicate without reordering: the stored order follows what was sent.
  const seen = new Set();
  const out = clean.filter((v) => (seen.has(v) ? false : (seen.add(v), true)));
  return out.length ? out.join(', ') : null;
}

/** Does this helper accept the length a family's job runs for? */
export function acceptsDuration(acceptedCsv, wanted) {
  if (!wanted) return true;
  return parseDurations(acceptedCsv).includes(wanted);
}

/** Render a stored CSV as a readable, comma-joined label string. */
export function formatDurations(csv, lang = 'en') {
  return parseDurations(csv)
    .map((v) => {
      const opt = HELPER_DURATIONS.find((o) => o.value === v);
      return opt ? (opt[lang] || opt.en) : v;
    })
    .join(', ');
}
