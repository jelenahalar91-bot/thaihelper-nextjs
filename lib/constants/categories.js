/**
 * Service category constants for ThaiHelper.
 *
 * CATEGORIES — array of { value, en, th } used by existing pages (helpers, register, etc.)
 * CATEGORIES_DATA — rich objects for SEO/GEO landing pages (/hire/)
 * CAT_EMOJI — emoji map for UI display
 */

// Used by existing pages — matches the format helpers.js etc. expect
export const CATEGORIES = [
  { value: 'nanny', en: 'Nanny & Babysitter', th: 'พี่เลี้ยงเด็ก',
  my: "ကလေးထိန်း", },
  { value: 'housekeeper', en: 'Housekeeper & Cleaner', th: 'แม่บ้านและพนักงานทำความสะอาด',
  my: "အိမ်အကူနှင့် သန့်ရှင်းရေးဝန်ထမ်း", },
  { value: 'chef', en: 'Private Chef & Cook', th: 'พ่อครัว / แม่ครัวส่วนตัว',
  my: "ကိုယ်ပိုင်စားဖိုမှူးနှင့်ချက်ပြုတ်သူ", },
  { value: 'driver', en: 'Driver & Chauffeur', th: 'คนขับรถ',
  my: "ကိုယ်ပိုင်ယာဉ်မောင်း", },
  { value: 'gardener', en: 'Gardener & Pool Care', th: 'คนสวนและดูแลสระว่ายน้ำ',
  my: "ဥယျာဉ်မှူးနှင့် ရေကူးကန် စောင့်ရှောက်မှု", },
  { value: 'elder_care', en: 'Elder Care & Caregiver', th: 'ผู้ดูแลผู้สูงอายุ',
  my: "သက်ကြီးရွယ်အို စောင့်ရှောက်ရေးနှင့် ပြုစုစောင့်ရှောက်သူ", },
  { value: 'tutor', en: 'Tutor & Teacher', th: 'ติวเตอร์ / ครูสอนพิเศษ',
  my: "ကျူရှင်ဆရာနှင့် ဆရာ/မ", },
  { value: 'petsitter', en: 'Pet Sitter & Dog Walker', th: 'ดูแลสัตว์เลี้ยง / พาสุนัขเดินเล่น',
  my: "အိမ်မွေးတိရစ္ဆာန်ထိန်းနှင့် ခွေးလမ်းလျှောက်သူ", },
  // Legacy single-bucket category — no longer offered at registration. Kept
  // here so existing helper records that still have category="multiple"
  // render gracefully until they update their profile.
  { value: 'multiple', en: 'Multiple Services', th: 'หลายบริการ',
  my: "ဝန်ဆောင်မှုများစွာ", legacy: true },
];

export const CAT_EMOJI = {
  'Nanny & Babysitter': '👶',
  'Housekeeper & Cleaner': '🏠',
  'Private Chef & Cook': '👨‍🍳',
  'Driver & Chauffeur': '🚗',
  'Gardener & Pool Care': '🌿',
  'Elder Care & Caregiver': '❤️',
  'Tutor & Teacher': '📚',
  'Pet Sitter & Dog Walker': '🐾',
  'Multiple Services': '✨',
};

// Rich category data — used by /hire/ landing pages and SEO schemas
export const CATEGORIES_DATA = [
  {
    slug: 'nanny',
    name: 'Nanny & Babysitter',
    name_th: 'พี่เลี้ยงเด็ก',
    icon: '👶',
    salary_range: { min: 12000, max: 25000 },
    description: 'Find trusted nannies and babysitters in Thailand. Full-time, part-time or live-in childcare for your family.',
    keywords: 'nanny Thailand, babysitter Thailand, childcare Thailand, find nanny Bangkok',
  },
  {
    slug: 'housekeeper',
    name: 'Housekeeper & Cleaner',
    name_th: 'แม่บ้านและพนักงานทำความสะอาด',
    icon: '🏠',
    salary_range: { min: 10000, max: 18000 },
    description: 'Hire verified housekeepers and cleaners in Thailand. Daily, weekly or full-time house cleaning services.',
    keywords: 'maid Thailand, housekeeper Thailand, cleaner Thailand, house cleaning Bangkok',
  },
  {
    slug: 'chef',
    name: 'Private Chef & Cook',
    name_th: 'พ่อครัว / แม่ครัวส่วนตัว',
    icon: '👨‍🍳',
    salary_range: { min: 15000, max: 35000 },
    description: 'Hire a private chef or cook in Thailand. Thai, Western and international cuisine for your household.',
    keywords: 'private chef Thailand, personal cook Thailand, hire chef Bangkok, household cook',
  },
  {
    slug: 'driver',
    name: 'Driver & Chauffeur',
    name_th: 'คนขับรถ',
    icon: '🚗',
    salary_range: { min: 15000, max: 25000 },
    description: 'Find reliable personal drivers and chauffeurs in Thailand. School runs, errands, airport transfers.',
    keywords: 'personal driver Thailand, chauffeur Thailand, hire driver Bangkok, private driver',
  },
  {
    slug: 'gardener',
    name: 'Gardener & Pool Care',
    name_th: 'คนสวนและดูแลสระว่ายน้ำ',
    icon: '🌿',
    salary_range: { min: 8000, max: 18000 },
    description: 'Hire gardeners and pool maintenance staff in Thailand. Garden upkeep, landscaping and pool cleaning.',
    keywords: 'gardener Thailand, pool cleaner Thailand, garden maintenance Bangkok, pool care Phuket',
  },
  {
    slug: 'caregiver',
    name: 'Elder Care & Caregiver',
    name_th: 'ผู้ดูแลผู้สูงอายุ',
    icon: '❤️',
    salary_range: { min: 13000, max: 22000 },
    description: 'Find compassionate elder caregivers in Thailand. Companionship, daily assistance and medical support.',
    keywords: 'elder care Thailand, caregiver Thailand, senior care Bangkok, home nurse Thailand',
  },
  {
    slug: 'tutor',
    name: 'Tutor & Teacher',
    name_th: 'ติวเตอร์ / ครูสอนพิเศษ',
    icon: '📚',
    salary_range: { min: 10000, max: 30000 },
    description: 'Find private tutors and teachers in Thailand. English, Thai, math, music and academic subjects.',
    keywords: 'private tutor Thailand, English teacher Thailand, tutor Bangkok, home school teacher',
  },
  {
    slug: 'petsitter',
    name: 'Pet Sitter & Dog Walker',
    name_th: 'ดูแลสัตว์เลี้ยง / พาสุนัขเดินเล่น',
    icon: '🐾',
    salary_range: { min: 8000, max: 20000 },
    description: 'Hire trusted pet sitters and dog walkers in Thailand. House visits, overnight stays, dog walking, cat care and pet boarding.',
    keywords: 'pet sitter Thailand, dog walker Bangkok, cat sitter Thailand, overnight pet sitting Phuket, pet boarding Thailand',
  },
];

// Render a category slug, or a comma-separated list of them, as readable
// labels in the given UI language: "nanny, housekeeper" →
// "Nanny & Babysitter · Housekeeper & Cleaner". Helpers and employers both
// store multi-service values as CSV, so every display path needs this.
export function formatCategoryList(slugOrCsv, lang = 'en') {
  if (!slugOrCsv) return '';
  return String(slugOrCsv)
    .split(/[,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((slug) => {
      const cat = CATEGORIES.find((c) => c.value === slug);
      return cat ? (cat[lang] || cat.en) : slug;
    })
    .join(' · ');
}

export function getCategoryBySlug(slug) {
  return CATEGORIES_DATA.find((c) => c.slug === slug) || null;
}

export function getAllCategorySlugs() {
  return CATEGORIES_DATA.map((c) => c.slug);
}

// ─── SKILLS PER CATEGORY ────────────────────────────────────────────────────
// Canonical source — must stay in sync with the inline copy in
// pages/register.js (duplicated there for the registration form only;
// all other consumers should import from here).
//
// Imported by components/messaging/HelperProfileModal.jsx to render
// readable skill labels in the employer's helper-profile modal.
export const SKILLS_BY_CATEGORY = {
  nanny: [
    { value: 'infant_care',   en: 'Infant care (0–2 years)',         th: 'ดูแลทารก (0–2 ปี)',
    my: "မွေးကင်းစကလေး စောင့်ရှောက်မှု (၀-၂ နှစ်)", },
    { value: 'child_care',    en: 'Child care (3–12 years)',         th: 'ดูแลเด็ก (3–12 ปี)',
    my: "ကလေးထိန်းစောင့်ရှောက်မှု (၃-၁၂ နှစ်)", },
    { value: 'school_run',    en: 'School pickup & dropoff',         th: 'รับ-ส่งโรงเรียน',
    my: "ကျောင်းကြိုပို့ခြင်း", },
    { value: 'homework',      en: 'Homework help',                   th: 'ช่วยการบ้าน',
    my: "အိမ်စာအကူအညီ", },
    { value: 'cooking_kids',  en: 'Cooking for children',            th: 'ทำอาหารเด็ก',
    my: "ကလေးများအတွက် ချက်ပြုတ်ခြင်း", },
    { value: 'overnight',     en: 'Overnight care',                  th: 'ดูแลกลางคืน',
    my: "ညတွင်းချင်း စောင့်ရှောက်မှု", },
    { value: 'live_in',       en: 'Live-in (accommodation needed)',  th: 'อยู่ประจำ (ต้องการที่พัก)',
    my: "နေထိုင်ရန် (နေထိုင်ရန် လိုအပ်သည်)", },
    { value: 'live_out',      en: 'Live-out (commuting daily)',      th: 'ไป-กลับ (เดินทางเอง)',
    my: "နေထိုင်သွားလာခြင်း (နေ့စဉ်သွားလာခြင်း)", },
    { value: 'pool_superv',   en: 'Pool supervision',                th: 'ดูแลบริเวณสระน้ำ',
    my: "ရေကူးကန်ကြီးကြပ်မှု", },
    { value: 'weekend',       en: 'Weekend & holiday care',          th: 'ดูแลวันหยุด',
    my: "အားလပ်ရက်နှင့် အားလပ်ရက် စောင့်ရှောက်မှု", },
  ],
  housekeeper: [
    { value: 'general_clean', en: 'General cleaning',                th: 'ทำความสะอาดทั่วไป',
    my: "အထွေထွေသန့်ရှင်းရေး", },
    { value: 'laundry',       en: 'Laundry & ironing',               th: 'ซักรีด',
    my: "အဝတ်လျှော်ခြင်းနှင့် အဝတ်လှန်းခြင်း", },
    { value: 'cooking',       en: 'Cooking & meal prep',             th: 'ทำอาหาร',
    my: "ချက်ပြုတ်ခြင်းနှင့် အစားအစာပြင်ဆင်ခြင်း", },
    { value: 'windows',       en: 'Window cleaning',                 th: 'เช็ดกระจก',
    my: "ပြတင်းပေါက်သန့်ရှင်းရေး", },
    { value: 'shopping',      en: 'Grocery shopping',                th: 'ซื้อของตลาด',
    my: "ကုန်စုံဆိုင်ဈေးဝယ်ခြင်း", },
    { value: 'organising',    en: 'Organising & tidying',            th: 'จัดระเบียบบ้าน',
    my: "စီစဉ်ခြင်းနှင့် သပ်ရပ်စေခြင်း", },
  ],
  chef: [
    { value: 'thai_cuisine',  en: 'Thai cuisine',                    th: 'อาหารไทย',
    my: "ထိုင်းအစားအစာ", },
    { value: 'western',       en: 'Western cuisine',                 th: 'อาหารตะวันตก',
    my: "အနောက်တိုင်းအစားအစာ", },
    { value: 'asian',         en: 'Other Asian cuisine',             th: 'อาหารเอเชียอื่นๆ',
    my: "အခြားအာရှအစားအစာများ", },
    { value: 'vegetarian',    en: 'Vegetarian / vegan',              th: 'มังสวิรัติ / วีแกน',
    my: "သက်သတ်လွတ် / သက်သတ်လွတ်", },
    { value: 'baking',        en: 'Baking & desserts',               th: 'ขนมอบ',
    my: "မုန့်ဖုတ်ခြင်းနှင့် အချိုပွဲများ", },
    { value: 'meal_prep',     en: 'Meal planning',                   th: 'วางแผนเมนู',
    my: "အစားအစာစီစဉ်ခြင်း", },
  ],
  driver: [
    { value: 'airport',       en: 'Airport transfers',               th: 'รับ-ส่งสนามบิน',
    my: "လေဆိပ်သယ်ယူပို့ဆောင်ရေး", },
    { value: 'school_run',    en: 'School runs',                     th: 'รับ-ส่งโรงเรียน',
    my: "ကျောင်းပြေးပွဲများ", },
    { value: 'shopping_trip', en: 'Shopping & errands',              th: 'พาช้อปปิ้ง / ทำธุระ',
    my: "ဈေးဝယ်ခြင်းနှင့် အလုပ်ကိစ္စများ", },
    { value: 'full_time',     en: 'Full-time / live-in driver',      th: 'คนขับประจำ',
    my: "အချိန်ပြည့်/တိုက်ရိုက်ယာဉ်မောင်း", },
    { value: 'night',         en: 'Night driving',                   th: 'ขับรถกลางคืน',
    my: "ညဘက်မောင်းနှင်ခြင်း", },
  ],
  gardener: [
    { value: 'garden_maint',  en: 'Garden maintenance',              th: 'ดูแลสวน',
    my: "ဥယျာဉ်ထိန်းသိမ်းမှု", },
    { value: 'pool_clean',    en: 'Pool cleaning',                   th: 'ทำความสะอาดสระ',
    my: "ရေကူးကန်သန့်ရှင်းရေး", },
    { value: 'pool_chem',     en: 'Pool chemical management',        th: 'จัดการสารเคมีสระน้ำ',
    my: "ရေကူးကန်ဓာတုဗေဒစီမံခန့်ခွဲမှု", },
    { value: 'lawn',          en: 'Lawn mowing',                     th: 'ตัดหญ้า',
    my: "မြက်ခင်းရိတ်ခြင်း", },
    { value: 'plants',        en: 'Plant care & watering',           th: 'รดน้ำต้นไม้',
    my: "အပင်ပြုစုခြင်းနှင့် ရေလောင်းခြင်း", },
  ],
  elder_care: [
    { value: 'hygiene',       en: 'Personal hygiene assistance',     th: 'ช่วยดูแลสุขอนามัย',
    my: "ကိုယ်ရေးကိုယ်တာ သန့်ရှင်းရေး အကူအညီ", },
    { value: 'medication',    en: 'Medication reminders',            th: 'เตือนทานยา',
    my: "ဆေးဝါးသတိပေးချက်များ", },
    { value: 'mobility',      en: 'Mobility assistance',             th: 'ช่วยเรื่องการเคลื่อนที่',
    my: "သွားလာရေး အကူအညီ", },
    { value: 'companion',     en: 'Companionship',                   th: 'คอยเป็นเพื่อน',
    my: "တစ်စုံတစ်ယောက်ကို အဖော်ပြုပေးခြင်း", },
    { value: 'appointments',  en: 'Medical appointments',            th: 'พาไปพบแพทย์',
    my: "ဆေးဘက်ဆိုင်ရာချိန်းဆိုမှုများ", },
  ],
  tutor: [
    { value: 'math',          en: 'Maths',                           th: 'คณิตศาสตร์',
    my: "သင်္ချာ", },
    { value: 'english_subj',  en: 'English (subject)',               th: 'ภาษาอังกฤษ (วิชา)',
    my: "အင်္ဂလိပ်စာ (ဘာသာရပ်)", },
    { value: 'science',       en: 'Science',                         th: 'วิทยาศาสตร์',
    my: "သိပ္ပံပညာ", },
    { value: 'thai_lang',     en: 'Thai language',                   th: 'ภาษาไทย',
    my: "ထိုင်းဘာသာစကား", },
    { value: 'russian_lang',  en: 'Russian language',                th: 'ภาษารัสเซีย',
    my: "ရုရှားဘာသာစကား", },
    { value: 'german_lang',   en: 'German language',                 th: 'ภาษาเยอรมัน',
    my: "ဂျာမန်ဘာသာစကား", },
    { value: 'chinese_lang',  en: 'Chinese / Mandarin',              th: 'ภาษาจีน / แมนดาริน',
    my: "တရုတ်/မန်ဒရင်း", },
    { value: 'japanese_lang', en: 'Japanese language',               th: 'ภาษาญี่ปุ่น',
    my: "ဂျပန်ဘာသာစကား", },
    { value: 'piano',         en: 'Piano',                           th: 'เปียโน',
    my: "စန္ဒယား", },
    { value: 'guitar',        en: 'Guitar',                           th: 'กีตาร์',
    my: "ဂစ်တာ", },
    { value: 'singing',       en: 'Singing / Voice',                 th: 'ร้องเพลง / เสียงร้อง',
    my: "သီချင်းဆိုခြင်း/အသံ", },
    { value: 'ballet',        en: 'Ballet & Dance',                  th: 'บัลเล่ต์ / เต้นรำ',
    my: "ဘဲလေးနှင့် အက", },
    { value: 'art',           en: 'Art & Drawing',                   th: 'ศิลปะ / วาดรูป',
    my: "အနုပညာနှင့် ပုံဆွဲခြင်း", },
    { value: 'swim_coach',    en: 'Swimming lessons',                th: 'สอนว่ายน้ำ',
    my: "ရေကူးသင်ခန်းစာများ", },
    { value: 'coding',        en: 'Coding for kids',                 th: 'โค้ดดิ้งสำหรับเด็ก',
    my: "ကလေးများအတွက် ကုဒ်ရေးခြင်း", },
  ],
  petsitter: [
    { value: 'dog_walking',    en: 'Dog walking',                     th: 'พาสุนัขเดินเล่น',
    my: "ခွေးလျှောက်ခြင်း", },
    { value: 'cat_care',       en: 'Cat care & feeding',              th: 'ดูแลและให้อาหารแมว',
    my: "ကြောင်စောင့်ရှောက်မှုနှင့် အစာကျွေးခြင်း", },
    { value: 'house_visits',   en: 'Drop-in visits (feed & play)',    th: 'แวะดูแลที่บ้าน (ให้อาหาร / เล่น)',
    my: "လာရောက်လည်ပတ်ခြင်း (ကျွေးမွေးခြင်းနှင့် ကစားခြင်း)", },
    { value: 'overnight_stay', en: 'Overnight stay at owner’s home', th: 'พักค้างคืนที่บ้านเจ้าของ',
    my: "အိမ်ရှင်အိမ်မှာ တစ်ညတာ တည်းခိုခွင့်", },
    { value: 'live_in_pet',    en: 'Live-in pet care (multi-day)',    th: 'อยู่ดูแลสัตว์เลี้ยงหลายวัน',
    my: "အိမ်မွေးတိရစ္ဆာန်စောင့်ရှောက်မှု (ရက်ရှည်)", },
    { value: 'pet_boarding',   en: 'Pet boarding at sitter’s home',  th: 'รับเลี้ยงที่บ้านผู้ดูแล',
    my: "အိမ်မွေးတိရစ္ဆာန်က ထိန်းကျောင်းသူရဲ့အိမ်မှာ နေပါတယ်", },
    { value: 'puppy_care',     en: 'Puppy care',                      th: 'ดูแลลูกสุนัข',
    my: "ခွေးပေါက်စ စောင့်ရှောက်မှု", },
    { value: 'senior_pets',    en: 'Senior or special-needs pets',    th: 'สัตว์เลี้ยงสูงวัย / ต้องดูแลพิเศษ',
    my: "သက်ကြီးရွယ်အို သို့မဟုတ် အထူးလိုအပ်ချက်ရှိသော အိမ်မွေးတိရစ္ဆာန်များ", },
    { value: 'medication_pet', en: 'Medication administration',       th: 'ให้ยาสัตว์เลี้ยง',
    my: "ဆေးဝါးများ ပေးဝေခြင်း", },
    { value: 'bathing_pet',    en: 'Bathing & basic grooming',        th: 'อาบน้ำ / ตัดแต่งขนพื้นฐาน',
    my: "ရေချိုးခြင်းနှင့် အခြေခံအလှပြင်ခြင်း", },
    { value: 'pet_taxi',       en: 'Pet taxi / vet transport',        th: 'รับ-ส่งสัตว์เลี้ยง / พาไปหาสัตวแพทย์',
    my: "အိမ်မွေးတိရစ္ဆာန်တက္ကစီ / တိရစ္ဆာန်ဆေးကုဆရာဝန်သယ်ယူပို့ဆောင်ရေး", },
    { value: 'multiple_pets',  en: 'Comfortable with multiple pets',  th: 'ดูแลสัตว์หลายตัวได้',
    my: "အိမ်မွေးတိရစ္ဆာန်များစွာနှင့်အတူ အဆင်ပြေစွာ", },
    { value: 'exotic_pets',    en: 'Exotic pets (birds, reptiles)',   th: 'สัตว์เลี้ยงพิเศษ (นก / สัตว์เลื้อยคลาน)',
    my: "ထူးခြားသော အိမ်မွေးတိရစ္ဆာန်များ (ငှက်များ၊ တွားသွားသတ္တဝါများ)", },
  ],
  multiple: [
    { value: 'nanny',         en: 'Nanny / childcare',               th: 'พี่เลี้ยงเด็ก',
    my: "ကလေးထိန်း", },
    { value: 'cleaning',      en: 'Cleaning',                        th: 'ทำความสะอาด',
    my: "သန့်ရှင်းရေး", },
    { value: 'cooking',       en: 'Cooking',                         th: 'ทำอาหาร',
    my: "ချက်ပြုတ်ခြင်း", },
    { value: 'driving',       en: 'Driving',                         th: 'ขับรถ',
    my: "မောင်းနှင်ခြင်း", },
    { value: 'garden',        en: 'Gardening',                       th: 'ดูแลสวน',
    my: "ဥယျာဉ်ခြံလုပ်ငန်း", },
    { value: 'elder',         en: 'Elder care',                      th: 'ดูแลผู้สูงอายุ',
    my: "သက်ကြီးရွယ်အို စောင့်ရှောက်မှု", },
    { value: 'tutoring',      en: 'Tutoring / teaching',             th: 'สอนพิเศษ',
    my: "ကျူရှင်/သင်ကြားခြင်း", },
  ],
};

// ─── HOURLY RATES ───────────────────────────────────────────────────────────
export const RATES = [
  { value: 'negotiable',   en: 'Negotiable',                   th: 'แล้วแต่ตกลง',
  my: "ညှိနှိုင်းနိုင်သည်", },
  { value: 'under_150',    en: 'Under 150 THB / hour',         th: 'ต่ำกว่า 150 บาท / ชั่วโมง',
  my: "တစ်နာရီလျှင် ဘတ် ၁၅၀ အောက်", },
  { value: '150_200',      en: '150–200 THB / hour',           th: '150–200 บาท / ชั่วโมง',
  my: "တစ်နာရီလျှင် ၁၅၀–၂၀၀ ဘတ်", },
  { value: '200_300',      en: '200–300 THB / hour',           th: '200–300 บาท / ชั่วโมง',
  my: "တစ်နာရီလျှင် ၂၀၀–၃၀၀ ဘတ်", },
  { value: '300_500',      en: '300–500 THB / hour',           th: '300–500 บาท / ชั่วโมง',
  my: "တစ်နာရီလျှင် ၃၀၀–၅၀၀ ဘတ်", },
  { value: '500_700',      en: '500–700 THB / hour',           th: '500–700 บาท / ชั่วโมง',
  my: "တစ်နာရီလျှင် ၅၀၀–၇၀၀ ဘတ်", },
  { value: '700_1000',     en: '700–1,000 THB / hour',         th: '700–1,000 บาท / ชั่วโมง',
  my: "တစ်နာရီလျှင် ဘတ် ၇၀၀–၁၀၀၀", },
  { value: 'over_1000',    en: '1,000+ THB / hour',            th: '1,000+ บาท / ชั่วโมง',
  my: "တစ်နာရီလျှင် ဘတ် ၁၀၀၀+", },
];

// ─── LANGUAGES ──────────────────────────────────────────────────────────────
export const LANGUAGES = [
  { value: 'english',    label: 'English' },
  { value: 'thai',       label: 'Thai' },
  { value: 'burmese',    label: 'Burmese' },
  { value: 'khmer',      label: 'Khmer' },
  { value: 'lao',        label: 'Lao' },
  { value: 'vietnamese', label: 'Vietnamese' },
  { value: 'tagalog',    label: 'Tagalog' },
  { value: 'chinese',    label: 'Chinese' },
  { value: 'japanese',   label: 'Japanese' },
  { value: 'russian',    label: 'Russian' },
  { value: 'german',     label: 'German' },
  { value: 'other',      label: 'Other' },
];

