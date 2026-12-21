/**
 * Certificate groups for the browse filter (web and app).
 *
 * `helper_profiles.certificates` is free text in four languages with every
 * spelling there is ("Frist Aid", "TEFL 120hr", "ปฐมพยาบาล"), so it cannot be
 * filtered on as it stands. These patterns were written against all 537
 * filled-in fields on 2026-12-21.
 *
 * No 'massage' group on purpose: massage is what the solicitation alarm in
 * lib/spam-signals.js exists for, and a filter would hand those accounts a list.
 *
 * Self-declared: a match means the helper WROTE it, not that we saw it. Only
 * 'uploaded' says a file exists.
 *
 * The public card carries the matching slugs (certificateTypes), so the app
 * needs the labels but not the patterns.
 */

export const CERTIFICATE_TYPES = [
  {
    value: 'first_aid', en: 'First aid / CPR', th: 'ปฐมพยาบาล / CPR', my: 'ရှေးဦးသူနာပြု / CPR',
    re: /f(?:i|ri)r?st\s*aid|\bcpr\b|\baed\b|\befr\b|basic life support|first responder|red cross|ปฐมพยาบาล|กู้ชีพ|ฟื้นคืนชีพ/i,
  },
  {
    value: 'childcare', en: 'Childcare', th: 'การดูแลเด็ก', my: 'ကလေးထိန်း',
    re: /child(?:ren)?s?['’]?\s*care|child caregiver|infant care|early child|\becd\b|new\s?born training|professional nanny|montessori|playschool|kid and elderly|child and elderly|ดูแลเด็ก|ดูและเด็ก|ดุแลเด็ก|ผู้อายุและเด็ก|ကလေး\s*ထိန်း|က ေလးထိန်း/i,
  },
  {
    value: 'elder_care', en: 'Elderly care / caregiver', th: 'การดูแลผู้สูงอายุ', my: 'သက်ကြီးရွယ်အို စောင့်ရှောက်မှု',
    ignore: /child caregiver/gi,
    re: /elder(?:ly)?\s*care|care\s?giv(?:er|ing)|\bcg\b|altenpflege|ผู้สูงอายุ|ผู้อายุ|บริบาล/i,
  },
  {
    value: 'nursing', en: 'Nurse / nurse aide (NA, PN)', th: 'พยาบาล / ผู้ช่วยพยาบาล', my: 'သူနာပြု / သူနာပြုအကူ',
    // "first aid" and "hospital" both contain the Thai word for nursing.
    ignore: /ปฐมพยาบาล|โรงพยาบาล|faculty of nursing|nursing home/gi,
    re: /\bnurs(?:e|es|ing)\b|\bna\b(?!\/)|\bna\d|หลักสูตรna|\bpn\b|health\s?care assistant|\bhca\b|พยาบาล|ช่วยเหลือคนไข้|သူနာပြု/i,
  },
  {
    value: 'tefl', en: 'TEFL / TESOL', th: 'TEFL / TESOL', my: 'TEFL / TESOL',
    re: /\btefl\b|\btesol\b|\bcelta\b|\btesl\b|teaching english|english language teaching/i,
  },
  {
    value: 'english_test', en: 'English test (TOEIC, IELTS)', th: 'ผลสอบภาษาอังกฤษ (TOEIC, IELTS)', my: 'အင်္ဂလိပ်စာ စာမေးပွဲ (TOEIC, IELTS)',
    re: /\btoeic\b|\bielts\b|\btoefl\b|\bcefr\b|\befset\b|\baptis\b|english proficiency/i,
  },
  {
    value: 'teaching', en: 'Teaching licence', th: 'ใบประกอบวิชาชีพครู', my: 'ဆရာအတတ်ပညာ လက်မှတ်',
    re: /licensed? professional teacher|teaching (?:cert|qualif|prof|licen)|certificate in teaching|professional teacher|diploma (?:for|in) teach|วิชาชีพครู/i,
  },
  {
    value: 'food_hygiene', en: 'Food safety / hygiene', th: 'สุขอนามัยอาหาร', my: 'အစားအသောက် သန့်ရှင်းရေး',
    re: /food (?:and |& )?(?:safety|hyg[ie]+n)|food\s?hand|hygi?(?:e)?ne? (?:safety|level)|ผู้สัมผัสอาหาร|อบรมอาหาร/i,
  },
  {
    value: 'cooking', en: 'Cooking', th: 'การทำอาหาร', my: 'ချက်ပြုတ်ရေး',
    re: /\bcook(?:ing|ery)\b|culinary|bread and pastry|cake and pastry|food production|thai cuisine|ทำอาหาร|ประกอบอาหาร/i,
  },
  {
    value: 'housekeeping', en: 'Housekeeping', th: 'งานแม่บ้าน', my: 'အိမ်သန့်ရှင်းရေး',
    re: /house\s?keeping|domestic works?|household services|basic cleaning/i,
  },
  {
    value: 'driving', en: 'Driving licence', th: 'ใบขับขี่', my: 'ယာဉ်မောင်းလိုင်စင်',
    re: /driv(?:e|er|ers|er['’]s|ing)\s*licen[cs]e|ใบขับขี่|อนุญาต\s?ิ?ขับ|อนุญาติขับ/i,
  },
  {
    // Matched on the documents table, never on the text.
    value: 'uploaded', en: 'Certificate uploaded', th: 'อัปโหลดใบรับรองแล้ว', my: 'လက်မှတ် တင်ထားပြီး',
  },
];

// "No certificate but experience in childcare" must not count as childcare.
const NONE = /^\s*(?:no\b|not\b|non[e.\s]|none\b|i\s+(?:do\s?n['’]?t|no)\s+hav|don['’]?t have|ไม่มี|ยังไม่มี|မရှိ|n\/a)/i;

/** Slugs of every group this helper's certificates fall into. */
export function certificateTypesOf(certificates, hasUpload = false) {
  const text = String(certificates || '');
  const types = NONE.test(text)
    ? []
    : CERTIFICATE_TYPES
      .filter((c) => c.re?.test(c.ignore ? text.replace(c.ignore, ' ') : text))
      .map((c) => c.value);
  if (hasUpload) types.push('uploaded');
  return types;
}
