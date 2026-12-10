/**
 * Employer-specific option lists used by the employer registration and
 * profile forms (and surfaced on /employers-browse cards).
 *
 * Category-specific tasks (nanny duties, housekeeper duties, chef
 * cuisines, driver shifts) are NOT defined here — they reuse the helper
 * `SKILLS_BY_CATEGORY` map from lib/constants/categories.js so a job
 * posting and a helper profile speak the same language and matching is
 * straightforward later.
 */

// Extension on purpose: scripts/ run under plain Node, where an
// extensionless ESM import does not resolve. Next resolves both, so the
// only thing this costs is the character — and without it any admin script
// that needs a constant from here dies on require().
import { CATEGORIES, CAT_EMOJI } from './categories.js';

// When during the week
export const SCHEDULE_DAYS = [
  { value: 'weekdays', en: 'Weekdays',         th: 'วันธรรมดา',
  my: "ရက်သတ္တပတ်များ", },
  { value: 'weekends', en: 'Weekends',         th: 'วันหยุดสุดสัปดาห์',
  my: "အားလပ်ရက်များ", },
  { value: 'flexible', en: 'Flexible',         th: 'ยืดหยุ่น',
  my: "ပြောင်းလွယ်ပြင်လွယ်ရှိခြင်း", },
];

// Time of day
export const SCHEDULE_TIMES = [
  { value: 'morning',   en: 'Morning',          th: 'ช่วงเช้า',
  my: "မနက်ခင်း", },
  { value: 'afternoon', en: 'Afternoon',        th: 'ช่วงบ่าย',
  my: "နေ့လည်ခင်း", },
  { value: 'evening',   en: 'Evening',          th: 'ช่วงเย็น',
  my: "ညနေခင်း", },
  { value: 'night',     en: 'Overnight',        th: 'กลางคืน',
  my: "တစ်ညလုံး", },
  { value: 'fulltime',  en: 'Full day',         th: 'เต็มวัน',
  my: "တစ်နေကုန်", },
];

// How long the job runs.
//
// Moved to lib/constants/durations.js when helpers gained the matching
// `accepted_durations` field: the four values are now a shared vocabulary,
// and a vocabulary two sides have to agree on belongs in neither side's file.
// Re-exported here so every existing employer-side import keeps working.
export { DURATIONS } from './durations';

// Children's age groups — shown only when the job involves childcare
// (nanny / babysitter / tutor)
export const CHILD_AGE_GROUPS = [
  { value: 'baby',       en: 'Baby (0–1)',           th: 'ทารก (0–1 ปี)',
  my: "ကလေးငယ် (၀–၁)", },
  { value: 'toddler',    en: 'Toddler (2–4)',        th: 'เด็กเล็ก (2–4 ปี)',
  my: "လမ်းလျှောက်တတ်စကလေးငယ် (၂–၄)", },
  { value: 'school_age', en: 'School age (5–12)',    th: 'เด็กวัยเรียน (5–12 ปี)',
  my: "ကျောင်းနေအရွယ် (၅-၁၂)", },
  { value: 'teen',       en: 'Teen (13+)',           th: 'วัยรุ่น (13+)',
  my: "ဆယ်ကျော်သက် (၁၃+)", },
];

// Example texts shown as textarea placeholders for the per-category job
// descriptions, so families see what kind of detail helps helpers decide
// (who, how often, which tasks). Never stored — placeholder only.
export const JOB_DESCRIPTION_EXAMPLES = {
  nanny: {
    en: 'e.g. We need a nanny for our two children (3 and 6 years old), weekday afternoons: school pick-up, playtime and dinner. Basic English is a plus.',
    th: 'เช่น ต้องการพี่เลี้ยงดูแลลูก 2 คน (อายุ 3 และ 6 ขวบ) ช่วงบ่ายวันจันทร์–ศุกร์ รับจากโรงเรียน เล่นกับเด็ก และดูแลมื้อเย็น',
    my: "ဥပမာ- ကျွန်မတို့ရဲ့ ကလေးနှစ်ယောက် (၃ နှစ်နဲ့ ၆ နှစ်အရွယ်) အတွက် အိမ်အကူတစ်ယောက် လိုအပ်ပါတယ်၊ အလုပ်ဖွင့်ရက်တွေမှာ နေ့လယ်ပိုင်းတွေ- ကျောင်းကြို၊ ကစားချိန်နဲ့ ညစာစားချိန်တွေပါ။ အခြေခံအင်္ဂလိပ်စာတတ်ရင် ကောင်းပါတယ်။",
  },
  housekeeper: {
    en: 'e.g. Cleaning, laundry and ironing for a 3-bedroom house, 3 mornings per week. Days are flexible.',
    th: 'เช่น ทำความสะอาด ซักรีด และรีดผ้า สำหรับบ้าน 3 ห้องนอน สัปดาห์ละ 3 เช้า วันทำงานยืดหยุ่นได้',
    my: "ဥပမာ- အိပ်ခန်း ၃ ခန်းပါအိမ်အတွက် သန့်ရှင်းရေး၊ အဝတ်လျှော်ခြင်းနှင့် အဝတ်တိုက်ခြင်းတို့ကို တစ်ပတ်လျှင် ၃ ရက် မနက်ပိုင်းပြုလုပ်ရမည်။ နေ့ရက်များသည် ပြောင်းလွယ်ပြင်လွယ်ရှိသည်။",
  },
  chef: {
    en: 'e.g. Cook dinner for a family of 4, five evenings a week — Thai and Western dishes, healthy cooking. Grocery shopping included.',
    th: 'เช่น ทำอาหารเย็นสำหรับครอบครัว 4 คน สัปดาห์ละ 5 วัน อาหารไทยและตะวันตก เน้นสุขภาพ รวมช่วยซื้อของเข้าบ้าน',
    my: "ဥပမာ- မိသားစု ၄ ယောက်အတွက် တစ်ပတ်လျှင် ညနေ ၅ နာရီအတွက် ညစာချက်ပြုတ်ပါ - ထိုင်းနှင့် အနောက်တိုင်းဟင်းလျာများ၊ ကျန်းမာရေးနှင့်ညီညွတ်သော ချက်ပြုတ်မှုများ။ ကုန်စုံဆိုင်ဝယ်ယူခြင်း ပါဝင်သည်။",
  },
  driver: {
    en: 'e.g. School runs on weekdays (7:00 and 15:00) plus occasional errands and airport trips. We provide the car.',
    th: 'เช่น ขับรถรับส่งลูกไปโรงเรียนวันธรรมดา (7:00 และ 15:00) และไปธุระหรือสนามบินเป็นครั้งคราว มีรถให้',
    my: "ဥပမာ- ကျောင်းသည် အပတ်စဉ် (၇:၀၀ နှင့် ၁၅:၀၀) တွင် ဖွင့်လှစ်ပြီး ရံဖန်ရံခါ ကိစ္စရပ်များနှင့် လေဆိပ်ခရီးစဉ်များ ရှိပါသည်။ ကျွန်ုပ်တို့က ကားစီစဉ်ပေးပါသည်။",
  },
  gardener: {
    en: 'e.g. Weekly garden and pool care: lawn, plants and pool cleaning for a house with a small garden.',
    th: 'เช่น ดูแลสวนและสระว่ายน้ำสัปดาห์ละครั้ง ตัดหญ้า รดน้ำต้นไม้ และทำความสะอาดสระ',
    my: "ဥပမာ- အပတ်စဉ် ဥယျာဉ်နှင့် ရေကူးကန် စောင့်ရှောက်မှု- ဥယျာဉ်ငယ်ပါသော အိမ်အတွက် မြက်ခင်း၊ အပင်များနှင့် ရေကူးကန် သန့်ရှင်းရေး။",
  },
  elder_care: {
    en: 'e.g. Daytime care for my 78-year-old mother: meals, medication reminders, light housework and short walks.',
    th: 'เช่น ดูแลคุณแม่อายุ 78 ปีช่วงกลางวัน เตรียมอาหาร เตือนทานยา ทำงานบ้านเบา ๆ และพาเดินเล่น',
    my: "ဥပမာ- အသက် ၇၈ နှစ်အရွယ် မိခင်အတွက် နေ့ခင်းဘက် စောင့်ရှောက်မှု- အစားအစာများ၊ ဆေးဝါးသတိပေးချက်များ၊ အိမ်မှုကိစ္စအသေးအဖွဲများနှင့် လမ်းလျှောက်ခြင်း။",
  },
  tutor: {
    en: 'e.g. English and maths tutoring for our 9-year-old, two afternoons per week at our home.',
    th: 'เช่น สอนภาษาอังกฤษและคณิตศาสตร์ให้ลูกอายุ 9 ขวบ สัปดาห์ละ 2 ช่วงบ่าย ที่บ้านเรา',
    my: "ဥပမာ- ကျွန်တော်တို့ရဲ့ ၉ နှစ်အရွယ်ကလေးအတွက် အင်္ဂလိပ်စာနဲ့ သင်္ချာကျူရှင်၊ တစ်ပတ်ကို နှစ်ကြိမ် ကျွန်တော်တို့အိမ်မှာ။",
  },
  petsitter: {
    en: 'e.g. Walk our two dogs on weekday mornings; occasional overnight pet-sitting when we travel.',
    th: 'เช่น พาสุนัข 2 ตัวเดินเล่นช่วงเช้าวันธรรมดา และช่วยดูแลค้างคืนเป็นครั้งคราวเวลาเราไม่อยู่',
    my: "ဥပမာ- ကျွန်တော်တို့ရဲ့ ခွေးနှစ်ကောင်ကို အပတ်စဉ် မနက်ခင်းတွေမှာ လမ်းလျှောက်ထွက်ခိုင်းပြီး၊ ခရီးသွားတဲ့အခါ ရံဖန်ရံခါ ညဘက် အိမ်မွေးတိရစ္ဆာန်တွေကို ထိန်းကျောင်းပေးရပါတယ်။",
  },
};

// Normalise a job_details JSONB object ({ nanny: { text, text_en }, … })
// into an ordered display list. Follows CATEGORIES order so every surface
// (browse card, modal, dashboard) lists the jobs identically. English
// viewers get the stored translation (falls back to the original when it's
// already English); Thai viewers always see the original — same rule as
// the legacy job_description / job_description_en pair.
export function jobDetailEntries(jobDetails, lang = 'en') {
  if (!jobDetails || typeof jobDetails !== 'object') return [];
  const out = [];
  for (const cat of CATEGORIES) {
    const entry = jobDetails[cat.value];
    const original = typeof entry?.text === 'string' ? entry.text.trim() : '';
    if (!original) continue;
    // Burmese runs the other way round: text_en exists so an English-reading
    // employer can read a Thai post, text_my so a Burmese-reading helper can
    // read an English one — which is nearly all of them.
    const text = lang === 'my' ? (entry.text_my || entry.text_en || original)
      : lang === 'th' ? original
      : (entry.text_en || original);
    out.push({
      category: cat.value,
      label: cat[lang] || cat.en,
      emoji: CAT_EMOJI[cat.en] || '💼',
      text,
    });
  }
  return out;
}

// Render a CSV slug list as a human-readable, comma-joined label string.
export function formatSlugList(csv, options, lang = 'en') {
  if (!csv) return '';
  const slugs = String(csv).split(/[,]+/).map(s => s.trim()).filter(Boolean);
  return slugs
    .map(slug => {
      const opt = options.find(o => o.value === slug);
      return opt ? (opt[lang] || opt.en || opt.label) : slug;
    })
    .join(', ');
}

// Shortest job text per category that counts as describing the job. Lives here
// rather than in lib/employer-job-details.js because the registration form has
// to apply the same number, and that module pulls in the Translate client —
// which has no business in a browser bundle.
//
// Calibrated on every job text real families have written: the shortest is 21
// characters and the 5th percentile is 26, so 20 sits below all of them. It
// rejects "." and "asdf" and nothing anybody meant. See missingJobTexts().
export const JOB_TEXT_MIN_LENGTH = 20;
