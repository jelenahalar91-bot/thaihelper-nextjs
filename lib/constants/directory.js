/**
 * Expert directory option lists — listing types, specialties, tiers.
 * Used by /pages/directory and /pages/api/directory.
 */

export const DIRECTORY_TYPES = [
  { value: 'agency',          en: 'Staffing Agency',     th: 'บริษัทจัดหางาน',
  my: "ဝန်ထမ်းခန့်အပ်ရေးအေဂျင်စီ", },
  { value: 'service_company', en: 'Service Company',     th: 'บริษัทบริการ',
  my: "ဝန်ဆောင်မှုကုမ္ပဏီ", },
  { value: 'lawyer',          en: 'Immigration Lawyer',  th: 'ทนายความตรวจคนเข้าเมือง',
  my: "လူဝင်မှုကြီးကြပ်ရေး ရှေ့နေ", },
  { value: 'visa_agent',      en: 'Visa Agent',          th: 'ตัวแทนวีซ่า',
  my: "ဗီဇာအေးဂျင့်", },
  { value: 'mou_agency',      en: 'MOU Agency',          th: 'หน่วยงาน MOU',
  my: "နားလည်မှုစာချွန်လွှာအေဂျင်စီ", },
  { value: 'training',        en: 'Training',            th: 'ฝึกอบรม',
  my: "လေ့ကျင့်ရေး", },
  { value: 'partner',         en: 'Partner',             th: 'พันธมิตร',
  my: "မိတ်ဖက်", },
  { value: 'association',     en: 'Association',         th: 'สมาคม',
  my: "အသင်းအဖွဲ့", },
];

export const DIRECTORY_TYPE_VALUES = DIRECTORY_TYPES.map(o => o.value);

// Specialty groups. The directory started as a legal-expert list, so the only
// specialties were the six legal ones below — fine for 32 listings, useless
// once the household side arrives, because gardeners, pool companies and
// cleaners all share the single 'service_company' type and would be
// indistinguishable in the filter.
//
// Order matters: it is the order the filter and the chip groups render in,
// and 'household' goes first because that is what a family browsing the
// directory is looking for.
export const SPECIALTY_GROUPS = [
  { value: 'household', en: 'Household services', th: 'บริการในบ้าน',
  my: "အိမ်သုံးဝန်ဆောင်မှုများ", },
  { value: 'training',  en: 'Courses & training', th: 'คอร์สและการอบรม',
  my: "သင်တန်းများနှင့် လေ့ကျင့်မှုများ", },
  { value: 'legal',     en: 'Legal & paperwork',  th: 'กฎหมายและเอกสาร',
  my: "ဥပဒေနှင့်စာရွက်စာတမ်း", },
  { value: 'support',   en: 'Advice & support',   th: 'คำแนะนำและการช่วยเหลือ',
  my: "အကြံဉာဏ်နှင့် ပံ့ပိုးမှု", },
];

export const SPECIALTIES = [
  // Household — what a family hires a company for.
  { value: 'cleaning',             group: 'household', en: 'Cleaning & Housekeeping', th: 'ทำความสะอาดและงานแม่บ้าน',
  my: "သန့်ရှင်းရေးနှင့် အိမ်မှုကိစ္စများ", },
  { value: 'childcare',            group: 'household', en: 'Childcare & Nanny',       th: 'ดูแลเด็กและพี่เลี้ยงเด็ก',
  my: "ကလေးထိန်းနှင့် အိမ်အကူ", },
  { value: 'elder_care',           group: 'household', en: 'Elderly & Home Care',     th: 'ดูแลผู้สูงอายุและดูแลที่บ้าน',
  my: "သက်ကြီးရွယ်အိုများနှင့် အိမ်တွင်းစောင့်ရှောက်မှု", },
  { value: 'cooking',              group: 'household', en: 'Cooking & Chef',          th: 'ทำอาหารและเชฟ',
  my: "ချက်ပြုတ်ခြင်းနှင့် စားဖိုမှူး", },
  { value: 'driving',              group: 'household', en: 'Driver Services',         th: 'บริการคนขับรถ',
  my: "ယာဉ်မောင်းဝန်ဆောင်မှုများ", },
  { value: 'gardening',            group: 'household', en: 'Gardening & Landscaping', th: 'ทำสวนและจัดสวน',
  my: "ဥယျာဉ်ခြံလုပ်ငန်းနှင့် ရှုခင်းဒီဇိုင်း", },
  { value: 'pool',                 group: 'household', en: 'Pool Maintenance',        th: 'ดูแลสระว่ายน้ำ',
  my: "ရေကူးကန် ပြုပြင်ထိန်းသိမ်းခြင်း", },
  { value: 'tutoring',             group: 'household', en: 'Tutoring & Teaching',    th: 'สอนพิเศษและการสอน',
  my: "ကျူရှင်နှင့် သင်ကြားရေး", },
  { value: 'pet_care',             group: 'household', en: 'Pet Sitting & Care',      th: 'ดูแลสัตว์เลี้ยง',
  my: "အိမ်မွေးတိရစ္ဆာန်ထိန်းကျောင်းခြင်းနှင့် ပြုစုစောင့်ရှောက်ခြင်း", },
  { value: 'property_management',  group: 'household', en: 'Villa & Property Management', th: 'ดูแลวิลล่าและอสังหาริมทรัพย์',
  my: "ဗီလာနှင့် အိမ်ခြံမြေ စီမံခန့်ခွဲမှု", },

  // Training — what a helper takes to get better work. The directory had
  // exactly one entry in this whole area before.
  { value: 'first_aid',            group: 'training', en: 'First Aid & CPR',        th: 'ปฐมพยาบาลและการกู้ชีพ CPR',
  my: "အရေးပေါ်ကုသမှုနှင့် CPR", },
  { value: 'childcare_training',   group: 'training', en: 'Childcare Training',     th: 'อบรมการดูแลเด็ก',
  my: "ကလေးထိန်းသင်တန်း", },
  { value: 'caregiver_training',   group: 'training', en: 'Caregiver Training',     th: 'อบรมการดูแลผู้สูงอายุ',
  my: "စောင့်ရှောက်သူသင်တန်း", },
  { value: 'housekeeping_training',group: 'training', en: 'Housekeeping Training',  th: 'อบรมงานแม่บ้าน',
  my: "အိမ်မှုကိစ္စထိန်းသိမ်းမှုသင်တန်း", },
  { value: 'language_training',    group: 'training', en: 'Language Courses',       th: 'คอร์สเรียนภาษา',
  my: "ဘာသာစကားသင်တန်းများ", },
  { value: 'cooking_school',       group: 'training', en: 'Cooking Courses',        th: 'คอร์สเรียนทำอาหาร',
  my: "ချက်ပြုတ်နည်းသင်တန်းများ", },

  // Legal — the original six. Slugs are unchanged: they are stored in
  // directory_listings.specialties on live rows.
  { value: 'work_permit',          group: 'legal', en: 'Work Permits',         th: 'ใบอนุญาตทำงาน',
  my: "အလုပ်လုပ်ခွင့်ပါမစ်များ", },
  { value: 'visa',                 group: 'legal', en: 'Visa Services',        th: 'บริการวีซ่า',
  my: "ဗီဇာဝန်ဆောင်မှုများ", },
  { value: 'mou',                  group: 'legal', en: 'MOU Process',          th: 'กระบวนการ MOU',
  my: "နားလည်မှုစာချွန်လွှာလုပ်ငန်းစဉ်", },
  { value: 'company_registration', group: 'legal', en: 'Company Registration', th: 'จดทะเบียนบริษัท',
  my: "ကုမ္ပဏီမှတ်ပုံတင်ခြင်း", },
  { value: 'labor_law',            group: 'legal', en: 'Thai Labour Law',       th: 'กฎหมายแรงงานไทย',
  my: "ထိုင်းအလုပ်သမားဥပဒေ", },
  { value: 'social_security',      group: 'legal', en: 'Social Security',      th: 'ประกันสังคม',
  my: "လူမှုဖူလုံရေး", },

  // Support — associations and migrant-worker organisations, for the helper
  // who needs somewhere to turn that is not an employer.
  { value: 'worker_rights',        group: 'support', en: 'Worker Rights & Support', th: 'สิทธิแรงงานและการช่วยเหลือ',
  my: "အလုပ်သမားအခွင့်အရေးများနှင့် ပံ့ပိုးမှု", },
];

export const SPECIALTY_VALUES = SPECIALTIES.map(o => o.value);

/**
 * SPECIALTIES split into its groups, in SPECIALTY_GROUPS order, with empty
 * groups dropped. Drives the <optgroup> filter and the grouped chip picker —
 * a flat list of 22 was readable as 6 and is not.
 */
export function groupedSpecialties() {
  return SPECIALTY_GROUPS
    .map(g => ({ ...g, options: SPECIALTIES.filter(o => o.group === g.value) }))
    .filter(g => g.options.length > 0);
}

// Languages directory experts may speak. Kept short on purpose — extend
// when seed data requires it.
export const DIRECTORY_LANGUAGES = [
  { value: 'english',  en: 'English',  th: 'อังกฤษ',
  my: "အင်္ဂလိပ်", },
  { value: 'thai',     en: 'Thai',     th: 'ไทย',
  my: "ထိုင်း", },
  { value: 'german',   en: 'German',   th: 'เยอรมัน',
  my: "ဂျာမန်", },
  { value: 'chinese',  en: 'Chinese',  th: 'จีน',
  my: "တရုတ်", },
  { value: 'japanese', en: 'Japanese', th: 'ญี่ปุ่น',
  my: "ဂျပန်", },
  { value: 'russian',  en: 'Russian',  th: 'รัสเซีย',
  my: "ရုရှား", },
];

export const NATIONALITIES_PLACED = [
  { value: 'thai',       en: 'Thai',       th: 'ไทย',
  my: "ထိုင်း",         flag: '🇹🇭' },
  { value: 'filipino',   en: 'Filipino',   th: 'ฟิลิปปินส์',
  my: "ဖိလစ်ပိုင်",  flag: '🇵🇭' },
  { value: 'indonesian', en: 'Indonesian', th: 'อินโดนีเซีย',
  my: "အင်ဒိုနီးရှား",  flag: '🇮🇩' },
  { value: 'myanmar',    en: 'Myanmar',    th: 'เมียนมาร์',
  my: "မြန်မာ",   flag: '🇲🇲' },
  { value: 'cambodian',  en: 'Cambodian',  th: 'กัมพูชา',
  my: "ကမ္ဘောဒီးယား",    flag: '🇰🇭' },
  { value: 'vietnamese', en: 'Vietnamese', th: 'เวียดนาม',
  my: "ဗီယက်နမ်လူမျိုး",   flag: '🇻🇳' },
  { value: 'indian',     en: 'Indian',     th: 'อินเดีย',
  my: "အိန္ဒိယလူမျိုး",    flag: '🇮🇳' },
  { value: 'sri_lankan', en: 'Sri Lankan', th: 'ศรีลังกา',
  my: "သီရိလင်္ကာ",   flag: '🇱🇰' },
];

export const LISTING_TIERS = ['free', 'premium', 'featured'];

export const LISTING_STATUSES = ['active', 'inactive', 'pending'];

export function formatDirectoryType(value, lang = 'en') {
  const opt = DIRECTORY_TYPES.find(o => o.value === value);
  return opt ? (opt[lang] || opt.en) : '';
}

export function formatSpecialty(value, lang = 'en') {
  const opt = SPECIALTIES.find(o => o.value === value);
  return opt ? (opt[lang] || opt.en) : value;
}

export function formatLanguage(value, lang = 'en') {
  const opt = DIRECTORY_LANGUAGES.find(o => o.value === value);
  return opt ? (opt[lang] || opt.en) : value;
}

// Render a CSV slug list ("work_permit,visa,mou") as a comma-joined
// human-readable label string in the requested language.
export function formatCsvList(csv, options, lang = 'en') {
  if (!csv) return '';
  return String(csv)
    .split(/[,]+/)
    .map(s => s.trim())
    .filter(Boolean)
    .map(slug => {
      const opt = options.find(o => o.value === slug);
      return opt ? (opt[lang] || opt.en) : slug;
    })
    .join(', ');
}
