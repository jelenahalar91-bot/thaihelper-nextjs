import { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/router';
import SEOHead, { getBreadcrumbSchema } from '@/components/SEOHead';
import Link from 'next/link';
import BrandWordmark from '@/components/BrandWordmark';
import AppBadges from '@/components/AppBadges';
import { useLang } from './_app';
import LangSwitcher from '@/components/LangSwitcher';
import { MobileMenu, ResourcesDropdown } from '@/components/MobileMenu';
import HelperCard from '@/components/HelperCard';
import HelperProfileModal from '@/components/messaging/HelperProfileModal';
import { fetchHelpers as fetchHelpersApi } from '@/lib/api/helpers';
import { CITIES, formatCity, parseAdditionalCities, toCitySlug } from '@/lib/constants/cities';
import { getAllHireSlugs } from '@/lib/seo/hire-pages';
import { CATEGORIES, CAT_EMOJI } from '@/lib/constants/categories';
import { WP_FILTER_OPTIONS } from '@/lib/constants/work-permit';
import { NATIONALITY_FILTER_OPTIONS } from '@/lib/constants/nationalities';
import { readableText } from '@/lib/recent-helpers-display';
import { helperShareUrl, SHARE_SITE_URL } from '@/lib/share-profile';
import { GENDER_FILTER_OPTIONS } from '@/lib/constants/gender';
import AreaFilter from '@/components/AreaFilter';
import { areaFilterMatches } from '@/lib/constants/areas';
import { CERTIFICATE_TYPES } from '@/lib/constants/certificates';
import { HELPER_DURATIONS, acceptsDuration } from '@/lib/constants/durations';

// How many helper cards to render at once. Used both for the server-rendered
// first page (keeps initial HTML small) and as the client-side "reveal" step
// for the windowed list, so the DOM never holds hundreds of cards at once.
const SSR_INITIAL_PAGE = 48;

// ─── TRANSLATIONS ──────────────────────────────────────────────────────────────
const T = {
  en: {
    nav_employers:  'For Families',
    nav_employers_q:'Looking to hire a helper?',
    nav_resources:  'Resources',
    nav_wizard:     'Work Permit Wizard',
    nav_directory:  'Expert Directory',
    nav_about:      'About',
    nav_faq:        'FAQ',
    nav_home:       'Home',
    nav_blog:       'Blog',
    nav_login:      'Login',
    nav_cta:        'Register Free',
    hero_badge:     '🇹🇭 Find Help in Thailand',
    hero_h1:        'Browse Trusted Helpers',
    hero_sub:       'Find nannies, housekeepers, chefs, drivers and more — directly, no middleman.',
    launch_banner:  '🎉 Always free for helpers — and free for families too. Message helpers directly, no fees, no commission.',
    filter_title:   'Filters',
    filter_show_filters: 'Filters',
    filter_show_results: 'Show {n} results',
    filter_city_label:  'City',
    filter_cat_label:   'Category',
    filter_area_label:  'Area',
    filter_age_label:   'Age',
    filter_exp_label:   'Experience (years)',
    filter_lang_label:  'Languages',
    filter_gender_label: 'Gender',
    filter_dur_label:   'Job length',
    filter_nat_label:   'Nationality',
    filter_wp_label:    'Work Permit',
    filter_cert_label:  'Certificates',
    filter_cert:        'Any certificate',
    filter_rating_label:'Rating',
    filter_rating_any:  'Any rating',
    filter_rating_rated:'Rated',
    filter_city:    'All Cities',
    filter_cat:     'All Categories',
    filter_area_ph: 'Search by area...',
    filter_reset:   'Reset filters',
    load_more:      'Show more helpers',
    sort_label:     'Sort by',
    sort_active:    'Recently active',
    sort_newest:    'Newest',
    sort_rating:    'Top rated',
    results:        'helpers found',
    no_results:     'No helpers found',
    no_results_sub: 'Try adjusting your filters or check back soon — new helpers register every day.',
    card_exp:       'yrs experience',
    // "Phone" alone reads as "has a phone number"; the claim is that an SMS
    // code actually reached it.
    card_phone_verified: 'Phone verified',
    // "connected", not "verified": adding a bot as a friend proves somebody
    // has a LINE account, which is free and unlimited. Calling both badges
    // "verified" would read as two equivalent checks — see HelperCard.
    card_line_connected: 'LINE connected',
    card_signin:    'Sign in to message',
    card_signin_btn:'Login / Register',
    fav_add:        'Save to favourites',
    fav_remove:     'Remove from favourites',
    fav_login:      'Login as employer to save favourites',
    cta_title:      'Are you a helper looking for work?',
    cta_sub:        'Create your free profile and let families find you.',
    cta_btn:        'Register Now — Free →',
    footer_desc: 'ThaiHelper connects families and expats in Thailand with trusted household staff.',
    footer_app: 'Get the free app',
    footer_product: 'Product', footer_find: 'Benefits', footer_hire: 'Categories', footer_pricing: 'Pricing', footer_employers: 'For Families',
    footer_company: 'Company', footer_contact: 'Contact', footer_line: 'LINE', footer_about: 'About', footer_press: 'Press', footer_faq: 'FAQ',
    footer_legal: 'Legal', footer_privacy: 'Privacy Policy', footer_terms: 'Terms of Service',
    footer_disclaimer: 'ThaiHelper.app is free to use. We are not a recruitment agency and do not provide placement services. Compliance with Thai labour and immigration laws is the sole responsibility of the users.',
  },
  th: {
    nav_employers:  'สำหรับครอบครัว',
    nav_employers_q:'กำลังหาผู้ช่วย?',
    nav_resources:  'แหล่งข้อมูล',
    nav_wizard:     'ตัวช่วยใบอนุญาตทำงาน',
    nav_directory:  'รายชื่อผู้เชี่ยวชาญ',
    nav_about:      'เกี่ยวกับเรา',
    nav_faq:        'คำถามที่พบบ่อย',
    nav_home:       'หน้าแรก',
    nav_blog:       'บล็อก',
    nav_login:      'เข้าสู่ระบบ',
    nav_cta:        'ลงทะเบียนฟรี',
    hero_badge:     '🇹🇭 หาผู้ช่วยในประเทศไทย',
    hero_h1:        'ค้นหาผู้ช่วยที่ไว้ใจได้',
    hero_sub:       'หาพี่เลี้ยง แม่บ้าน พ่อครัว คนขับรถ และอื่นๆ — โดยตรง ไม่มีคนกลาง',
    launch_banner:  '🎉 ฟรีตลอดไปสำหรับผู้ช่วย — และฟรีสำหรับครอบครัวด้วย ส่งข้อความถึงผู้ช่วยได้โดยตรง ไม่มีค่าธรรมเนียม',
    filter_title:   'ตัวกรอง',
    filter_show_filters: 'ตัวกรอง',
    filter_show_results: 'แสดง {n} รายการ',
    filter_city_label:  'จังหวัด',
    filter_cat_label:   'ประเภท',
    filter_area_label:  'ย่าน',
    filter_age_label:   'อายุ',
    filter_exp_label:   'ประสบการณ์ (ปี)',
    filter_lang_label:  'ภาษา',
    filter_gender_label: 'เพศ',
    filter_dur_label:   'ระยะเวลางาน',
    filter_nat_label:   'สัญชาติ',
    filter_wp_label:    'ใบอนุญาตทำงาน',
    filter_cert_label:  'ใบรับรอง',
    filter_cert:        'ใบรับรองทั้งหมด',
    filter_rating_label:'คะแนนรีวิว',
    filter_rating_any:  'ทุกคะแนน',
    filter_rating_rated:'มีรีวิว',
    filter_city:    'ทุกจังหวัด',
    filter_cat:     'ทุกประเภท',
    filter_area_ph: 'ค้นหาตามย่าน...',
    filter_reset:   'ล้างตัวกรอง',
    load_more:      'แสดงผู้ช่วยเพิ่มเติม',
    sort_label:     'เรียงตาม',
    sort_active:    'ใช้งานล่าสุด',
    sort_newest:    'ใหม่ล่าสุด',
    sort_rating:    'คะแนนสูงสุด',
    results:        'ผู้ช่วยที่พบ',
    no_results:     'ไม่พบผู้ช่วย',
    no_results_sub: 'ลองปรับตัวกรอง หรือกลับมาดูอีกครั้ง — มีผู้ช่วยใหม่ลงทะเบียนทุกวัน',
    card_exp:       'ปีประสบการณ์',
    card_phone_verified: 'เบอร์ยืนยันแล้ว',
    card_line_connected: 'เชื่อมต่อ LINE แล้ว',
    card_signin:    'เข้าสู่ระบบเพื่อส่งข้อความ',
    card_signin_btn:'เข้าสู่ระบบ / ลงทะเบียน',
    fav_add:        'บันทึกในรายการโปรด',
    fav_remove:     'ลบออกจากรายการโปรด',
    fav_login:      'เข้าสู่ระบบในฐานะนายจ้างเพื่อบันทึกรายการโปรด',
    cta_title:      'คุณเป็นผู้ช่วยที่กำลังหางานอยู่หรือเปล่า?',
    cta_sub:        'สร้างโปรไฟล์ฟรีเพื่อให้ครอบครัวค้นหาคุณ',
    cta_btn:        'ลงทะเบียนฟรี →',
    footer_desc: 'ThaiHelper เชื่อมโยงครอบครัวและชาวต่างชาติในประเทศไทยกับพนักงานในบ้านที่ไว้ใจได้',
    footer_app: 'รับแอปฟรี',
    footer_product: 'ผลิตภัณฑ์', footer_find: 'ประโยชน์', footer_hire: 'หมวดหมู่', footer_pricing: 'ราคา', footer_employers: 'สำหรับครอบครัว',
    footer_company: 'บริษัท', footer_contact: 'ติดต่อ', footer_line: 'LINE', footer_about: 'เกี่ยวกับเรา', footer_press: 'สำหรับสื่อมวลชน', footer_faq: 'คำถามที่พบบ่อย',
    footer_legal: 'กฎหมาย', footer_privacy: 'นโยบายความเป็นส่วนตัว', footer_terms: 'ข้อกำหนดการใช้งาน',
    footer_disclaimer: 'ThaiHelper.app ใช้งานฟรี เราไม่ใช่บริษัทจัดหางานและไม่ได้ให้บริการจัดหางาน การปฏิบัติตามกฎหมายแรงงานและกฎหมายตรวจคนเข้าเมืองของไทยเป็นความรับผิดชอบของผู้ใช้แต่เพียงผู้เดียว',
  },
  my: {
    nav_employers:  "မိသားစုများအတွက်",
    nav_employers_q:"အိမ်အကူငှားဖို့ ရှာနေလား။",
    nav_resources:  "အရင်းအမြစ်များ",
    nav_wizard:     "အလုပ်လုပ်ခွင့်ပါမစ် ဝီဇတ်",
    nav_directory:  "ကျွမ်းကျင်သူလမ်းညွှန်",
    nav_about:      "အကြောင်း",
    nav_faq:        "အမြဲမေးလေ့ရှိသောမေးခွန်းများ",
    nav_home:       "အိမ်",
    nav_blog:       "ဘလော့ဂ်",
    nav_login:      "လော့ဂ်အင်",
    nav_cta:        "အခမဲ့မှတ်ပုံတင်ပါ",
    hero_badge:     "🇹🇭 ထိုင်းနိုင်ငံတွင် အကူအညီရှာဖွေပါ",
    hero_h1:        "ယုံကြည်စိတ်ချရသော အကူအညီပေးသူများကို ကြည့်ရှုပါ",
    hero_sub:       "ကလေးထိန်းများ၊ အိမ်အကူများ၊ စားဖိုမှူးများ၊ ယာဉ်မောင်းများနှင့် အခြားအရာများကို တိုက်ရိုက်ရှာဖွေပါ၊ ကြားခံမရှိပါ။",
    launch_banner:  "🎉 အကူအညီပေးသူများအတွက် အမြဲတမ်း အခမဲ့ဖြစ်သည် — မိသားစုများအတွက်လည်း အခမဲ့ဖြစ်သည်။ အကူအညီပေးသူများထံ တိုက်ရိုက် မက်ဆေ့ချ်ပို့ပါ၊ အခကြေးငွေမရှိ၊ ကော်မရှင်မရှိပါ။",
    filter_title:   "စစ်ထုတ်ကိရိယာများ",
    filter_show_filters: "စစ်ထုတ်ကိရိယာများ",
    filter_show_results: "ရလဒ် {n} ခု ပြပါ",
    filter_city_label:  "မြို့",
    filter_cat_label:   "အမျိုးအစား",
    filter_area_label:  "ဧရိယာ",
    filter_age_label:   "အသက်အရွယ်",
    filter_exp_label:   "အတွေ့အကြုံ (နှစ်)",
    filter_lang_label:  "ဘာသာစကားများ",
    filter_gender_label: "ကျား၊မ",
    filter_dur_label:   "အလုပ်ကြာချိန်",
    filter_nat_label:   "နိုင်ငံသားဖြစ်မှု",
    filter_wp_label:    "အလုပ်လုပ်ခွင့်ပါမစ်",
    filter_cert_label:  "လက်မှတ်များ",
    filter_cert:        "လက်မှတ်အားလုံး",
    filter_rating_label:"အဆင့်သတ်မှတ်ချက်",
    filter_rating_any:  "မည်သည့်အဆင့်သတ်မှတ်ချက်မဆို",
    filter_rating_rated:"အဆင့်သတ်မှတ်ထားသည်",
    filter_city:    "မြို့အားလုံး",
    filter_cat:     "အမျိုးအစားအားလုံး",
    filter_area_ph: "ဧရိယာအလိုက် ရှာဖွေရန်...",
    filter_reset:   "စစ်ထုတ်မှုများကို ပြန်လည်သတ်မှတ်ပါ",
    load_more:      "အကူအညီပေးသူများကို ပိုမိုပြသပါ",
    sort_label:     "အလိုက်စဥ်သည်",
    sort_active:    "မကြာသေးမီက လှုပ်ရှားခဲ့သည်",
    sort_newest:    "အသစ်ဆုံး",
    sort_rating:    "အဆင့်သတ်မှတ်ချက် အမြင့်ဆုံး",
    results:        "ကူညီသူများတွေ့ရှိ",
    no_results:     "ကူညီသူများ မတွေ့ရ",
    no_results_sub: "သင့်စစ်ထုတ်မှုများကို ချိန်ညှိကြည့်ပါ သို့မဟုတ် မကြာမီ ပြန်လည်စစ်ဆေးပါ — အကူအညီပေးသူအသစ်များသည် နေ့စဉ် မှတ်ပုံတင်ကြသည်။",
    card_exp:       "အတွေ့အကြုံနှစ်",
    // "Phone" alone reads as "has a phone number"; the claim is that an SMS
    // code actually reached it.
    card_phone_verified: "ဖုန်းကို အတည်ပြုပြီးပါပြီ",
    // "connected", not "verified": adding a bot as a friend proves somebody
    // has a LINE account, which is free and unlimited. Calling both badges
    // "verified" would read as two equivalent checks — see HelperCard.
    card_line_connected: "LINE ချိတ်ဆက်ပြီးပါပြီ",
    card_signin:    "မက်ဆေ့ချ်သို့ ဝင်ရောက်ပါ",
    card_signin_btn:"ဝင်ရောက်ရန် / မှတ်ပုံတင်ရန်",
    fav_add:        "အကြိုက်ဆုံးများသို့ သိမ်းဆည်းပါ",
    fav_remove:     "အကြိုက်ဆုံးများမှ ဖယ်ရှားရန်",
    fav_login:      "အကြိုက်ဆုံးများကို သိမ်းဆည်းရန် အလုပ်ရှင်အဖြစ် ဝင်ရောက်ပါ",
    cta_title:      "သင်ဟာ အလုပ်ရှာနေတဲ့ အိမ်အကူတစ်ယောက်လား။",
    cta_sub:        "သင့်ရဲ့ အခမဲ့ပရိုဖိုင်ကို ဖန်တီးပြီး မိသားစုတွေက သင့်ကို ရှာဖွေနိုင်အောင် လုပ်ပေးပါ။",
    cta_btn:        "ယခုပဲ မှတ်ပုံတင်ပါ — အခမဲ့ →",
    footer_desc: "ThaiHelper သည် ထိုင်းနိုင်ငံရှိ မိသားစုများနှင့် နိုင်ငံခြားသားများကို ယုံကြည်စိတ်ချရသော အိမ်ထောင်စုဝန်ထမ်းများနှင့် ချိတ်ဆက်ပေးသည်။",
    footer_app: "အခမဲ့အက်ပ်ကို ရယူပါ",
    footer_product: "ထုတ်ကုန်", footer_find: "အကျိုးကျေးဇူးများ", footer_hire: "အမျိုးအစားများ", footer_pricing: "ဈေးနှုန်း", footer_employers: "မိသားစုများအတွက်",
    footer_company: "ကုမ္ပဏီ", footer_contact: "ဆက်သွယ်ရန်", footer_line: "လိုင်း", footer_about: "အကြောင်း", footer_press: "သတင်းစာ", footer_faq: "အမြဲမေးလေ့ရှိသောမေးခွန်းများ",
    footer_legal: "ဥပဒေရေးရာ", footer_privacy: "ကိုယ်ရေးအချက်အလက်မူဝါဒ", footer_terms: "ဝန်ဆောင်မှုစည်းကမ်းချက်များ",
    footer_disclaimer: "ThaiHelper.app ကို အခမဲ့အသုံးပြုနိုင်ပါသည်။ ကျွန်ုပ်တို့သည် အလုပ်ခန့်ထားရေးအေဂျင်စီမဟုတ်သလို အလုပ်နေရာချထားရေးဝန်ဆောင်မှုများကိုလည်း မပေးဆောင်ပါ။ ထိုင်းအလုပ်သမားနှင့် လူဝင်မှုကြီးကြပ်ရေးဥပဒေများကို လိုက်နာခြင်းသည် အသုံးပြုသူများ၏ တစ်ဦးတည်းသောတာဝန်ဖြစ်သည်။",
  },
};

// `categoryToSlug` accepts either a slug or a display name and returns the
// canonical slug, or null if unknown.
function categoryToSlug(cat) {
  if (!cat) return null;
  const raw = String(cat).trim().toLowerCase();
  if (!raw) return null;
  const bySlug = CATEGORIES.find(c => c.value.toLowerCase() === raw);
  if (bySlug) return bySlug.value;
  const stripped = raw.replace(/[^a-z&\s]/g, '').trim();
  const byName = CATEGORIES.find(c => {
    const en = c.en.toLowerCase().replace(/[^a-z&\s]/g, '').trim();
    return en === stripped || en.startsWith(stripped) || stripped.startsWith(en);
  });
  if (byName) return byName.value;
  const firstWord = stripped.split(/[\s&/,]+/)[0];
  const byFirst = CATEGORIES.find(c =>
    c.value.startsWith(firstWord) || c.en.toLowerCase().includes(firstWord)
  );
  return byFirst ? byFirst.value : null;
}

function categoryWithEmoji(cat) {
  if (!cat) return '';
  // New helpers store multiple categories as "nanny, housekeeper". Render
  // each one with its own emoji + label so cards show the full picture.
  const parts = String(cat).split(/[,]+/).map(p => p.trim()).filter(Boolean);
  if (parts.length > 1) {
    return parts.map(p => categoryWithEmoji(p)).join(' · ');
  }
  const slug = categoryToSlug(cat);
  if (slug) {
    const def = CATEGORIES.find(c => c.value === slug);
    if (def) {
      const emoji = CAT_EMOJI[def.en] || '';
      return emoji ? `${emoji} ${def.en}` : def.en;
    }
  }
  const found = Object.entries(CAT_EMOJI).find(([k]) =>
    String(cat).toLowerCase().includes(k.toLowerCase().split(' ')[0])
  );
  return found ? `${found[1]} ${cat}` : String(cat);
}

const LANGUAGE_OPTIONS = [
  { value: 'english',    label: 'English',     flag: '🇬🇧' },
  { value: 'thai',       label: 'ไทย',          flag: '🇹🇭' },
  { value: 'burmese',    label: 'မြန်မာ',         flag: '🇲🇲' },
  { value: 'khmer',      label: 'ខ្មែរ',         flag: '🇰🇭' },
  { value: 'lao',        label: 'ລາວ',          flag: '🇱🇦' },
  { value: 'vietnamese', label: 'Tiếng Việt',  flag: '🇻🇳' },
  { value: 'tagalog',    label: 'Tagalog',     flag: '🇵🇭' },
  { value: 'chinese',    label: '中文',         flag: '🇨🇳' },
  { value: 'japanese',   label: '日本語',       flag: '🇯🇵' },
  { value: 'german',     label: 'Deutsch',     flag: '🇩🇪' },
];

const AGE_OPTIONS = [
  { value: '18-25', label: '18–25' },
  { value: '25-35', label: '25–35' },
  { value: '35-45', label: '35–45' },
  { value: '45-55', label: '45–55' },
  { value: '55+',   label: '55+' },
];

const EXP_OPTIONS = [
  { value: '1',  label: '1+' },
  { value: '3',  label: '3+' },
  { value: '5',  label: '5+' },
  { value: '10', label: '10+' },
];

// Rating filter — 'rated' means "has at least one review" (useful while
// most helpers are still unrated); the numeric values are minimum averages.
const RATING_OPTIONS = [
  { value: 'rated', labelKey: 'filter_rating_rated' },
  { value: '3',     label: '3+' },
  { value: '4',     label: '4+' },
  { value: '4.5',   label: '4.5+' },
];

// ─── Server-side data fetch — fixes Soft 404 for Googlebot ──────────────────
export async function getServerSideProps({ req, query }) {
  // A shared /helper/<ref> link arrives here as ?helper=<ref> (rewritten in
  // next.config.js). Shape-check it before it reaches a query: a ref is
  // "TH-" + 6 upper-case base32-ish chars, and uppercasing covers the chat
  // apps that lower-case a pasted URL.
  const sharedRef =
    typeof query?.helper === 'string' && /^TH-[A-Za-z0-9]{4,12}$/i.test(query.helper.trim())
      ? query.helper.trim().toUpperCase()
      : null;

  // Detect whether the visitor is logged in (helper OR employer). The
  // launch banner only makes sense for anonymous visitors — they're
  // the ones we're trying to convert. Logged-in users already know
  // it's free and the banner becomes noise / vague pricing FUD.
  let isAnonymous = true;
  try {
    const { getAnySession } = await import('@/lib/auth');
    const session = await getAnySession(req);
    if (session) isAnonymous = false;
  } catch {}

  try {
    const { getServiceSupabase } = await import('@/lib/supabase');
    // Same card builder /api/helpers uses — one definition of what an
    // anonymous visitor is allowed to see. See lib/public-helper-card.js.
    const { PUBLIC_CARD_COLUMNS, toPublicCard, isPubliclyVisible } =
      await import('@/lib/public-helper-card');
    const supabase = getServiceSupabase();
    const { data, error } = await supabase
      .from('helper_profiles')
      .select(PUBLIC_CARD_COLUMNS)
      .or('status.eq.active,status.is.null')
      .eq('email_verified', true)
      .order('created_at', { ascending: false })
      // Only SSR the first page so the initial HTML stays small and TTFB
      // doesn't scale with the total helper count. The client fetches the
      // full list (for filtering) from /api/helpers right after mount, and
      // the render is windowed — see the component below.
      .limit(SSR_INITIAL_PAGE);

    if (error) throw error;

    // Presence-only quality signals (uploaded certificates + references),
    // scoped to just the SSR'd page. Non-fatal on failure — cards just lose
    // badges.
    const pageRefs = (data || []).map((r) => r.helper_ref);
    const certSet = new Set();
    const refCounts = new Map();
    try {
      const [{ data: certDocs }, { data: refs }] = await Promise.all([
        supabase.from('documents').select('helper_ref').eq('file_type', 'certificate').in('helper_ref', pageRefs),
        supabase.from('helper_references').select('helper_ref').in('helper_ref', pageRefs),
      ]);
      for (const d of certDocs || []) certSet.add(d.helper_ref);
      for (const r of refs || []) refCounts.set(r.helper_ref, (refCounts.get(r.helper_ref) || 0) + 1);
    } catch (trustErr) {
      console.warn('SSR helpers: trust-signal fetch failed:', trustErr.message);
    }

    const helpers = (data || [])
      .filter((row) => isPubliclyVisible(row))
      .map((row) => toPublicCard(row, {
        hasCertificates: certSet.has(row.helper_ref),
        referenceCount: refCounts.get(row.helper_ref) || 0,
      }));

    // The shared profile has to be rendered open on arrival — and it is only
    // in `helpers` above when it happens to be on the first page, which for
    // anyone but the newest 48 helpers it isn't. So fetch that one row when
    // it's missing: a share link must work for every helper, not the recent
    // ones. Same visibility rules as the list — a suspended or unverified
    // profile is not shareable, it just isn't there.
    let sharedHelper = null;
    if (sharedRef) {
      sharedHelper = helpers.find((h) => h.ref === sharedRef) || null;
      if (!sharedHelper) {
        try {
          const { data: row } = await supabase
            .from('helper_profiles')
            .select(PUBLIC_CARD_COLUMNS)
            .eq('helper_ref', sharedRef)
            .or('status.eq.active,status.is.null')
            .eq('email_verified', true)
            .maybeSingle();
          if (row && isPubliclyVisible(row)) {
            const [{ data: oneCerts }, { data: oneRefs }] = await Promise.all([
              supabase.from('documents').select('helper_ref').eq('file_type', 'certificate').eq('helper_ref', sharedRef),
              supabase.from('helper_references').select('helper_ref').eq('helper_ref', sharedRef),
            ]);
            sharedHelper = toPublicCard(row, {
              hasCertificates: (oneCerts || []).length > 0,
              referenceCount: (oneRefs || []).length,
            });
          }
        } catch (sharedErr) {
          // A broken share link must not take the browse page down with it —
          // the visitor still gets the list, just without the modal.
          console.warn('SSR helpers: shared profile fetch failed:', sharedErr.message);
        }
      }
    }

    return {
      props: {
        initialHelpers: helpers,
        isAnonymous,
        sharedHelper,
      },
    };
  } catch (err) {
    console.error('SSR helpers fetch failed:', err);
    return { props: { initialHelpers: [], isAnonymous, sharedHelper: null } };
  }
}

export default function Helpers({ initialHelpers = [], isAnonymous = true, sharedHelper = null }) {
  const { lang, setLang: changeLang } = useLang();
  const router = useRouter();
  const [helpers, setHelpers] = useState(initialHelpers);
  const [loading, setLoading] = useState(false);

  // Filters
  const [filterCity, setFilterCity] = useState('');
  const [filterCat, setFilterCat] = useState(''); // slug
  const [filterArea, setFilterArea] = useState('');
  const [filterAgeRange, setFilterAgeRange] = useState('');
  const [filterMinExp, setFilterMinExp] = useState('');
  const [filterLanguages, setFilterLanguages] = useState([]);
  const [filterWp, setFilterWp] = useState('');
  const [filterGender, setFilterGender] = useState('');
  const [filterCert, setFilterCert] = useState(''); // slug from CERTIFICATE_TYPES
  // Which engagement length the family needs — matched against the helper's
  // accepted_durations. Single choice: a family is hiring for one job.
  const [filterDuration, setFilterDuration] = useState('');
  const [filterNationality, setFilterNationality] = useState('');
  const [filterMinRating, setFilterMinRating] = useState(''); // '' | 'rated' | '3' | '4' | '4.5'
  // Default 'active' so helpers who log in regularly rank above ones who
  // registered once and never came back — inactive accounts sink instead
  // of camping at the top just because they signed up recently.
  const [sortBy, setSortBy] = useState('active'); // 'active' | 'newest'
  // Windowed rendering: only this many cards are in the DOM at once; the
  // "Show more" button reveals another page. Reset whenever the filter/sort
  // result set changes so a new filter always starts from the top.
  const [visibleCount, setVisibleCount] = useState(SSR_INITIAL_PAGE);
  useEffect(() => {
    setVisibleCount(SSR_INITIAL_PAGE);
  }, [filterCity, filterCat, filterArea, filterAgeRange, filterMinExp, filterLanguages, filterWp, filterNationality, filterGender, filterCert, filterDuration, filterMinRating, sortBy]);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // The server rendered only the first page (see SSR_INITIAL_PAGE) for a fast,
  // small first paint. Fetch the FULL list once on mount so client-side
  // filtering/sorting can work across every helper — silently replacing the
  // seed when we already have SSR data (no spinner, no flash).
  useEffect(() => {
    let cancelled = false;
    const hadInitial = initialHelpers.length > 0;
    (async () => {
      if (!hadInitial) setLoading(true);
      try {
        const data = await fetchHelpersApi();
        if (!cancelled && data?.helpers) setHelpers(data.helpers);
      } catch (err) {
        console.error('Failed to load helpers:', err);
        if (!cancelled && !hadInitial) setHelpers([]);
      }
      if (!cancelled && !hadInitial) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  // ─── Favorites (employer-only) ────────────────────────────────────────
  // `favorites` is a Set of helper_ref strings. `isEmployer` is null while
  // unknown, false when the /api/favorites call returns 401 (not logged in
  // as employer), and true when favorites were successfully loaded.
  const [favorites, setFavorites] = useState(new Set());
  const [isEmployer, setIsEmployer] = useState(null);
  // Seeded from the share link, so a /helper/<ref> visitor sees the profile
  // on the first paint instead of the list plus a pop-in.
  const [viewingHelper, setViewingHelper] = useState(sharedHelper);

  // Opening and closing a profile keeps the address bar honest: arriving on
  // /helper/<ref> and then browsing on must not leave the URL pointing at a
  // profile that is no longer open — it's the URL people forward.
  const clearShareUrl = useCallback(() => {
    const { helper, ref, ...rest } = router.query;
    if (!helper) return;
    // The rewrite delivers the ref twice: as `helper` (what this page reads)
    // and as `ref`, the source parameter Next passes through on its own.
    // Dropping only the first one leaves /helpers?ref=TH-… in the address
    // bar — a link that no longer opens anything.
    const keep = ref && ref !== helper ? { ...rest, ref } : rest;
    router.replace({ pathname: '/helpers', query: keep }, undefined, { shallow: true });
  }, [router]);

  const openProfile = useCallback((h) => {
    setViewingHelper(h);
    if (router.query.helper && router.query.helper !== h?.ref) clearShareUrl();
  }, [router.query.helper, clearShareUrl]);

  const closeProfile = useCallback(() => {
    setViewingHelper(null);
    clearShareUrl();
  }, [clearShareUrl]);

  // Pre-fill the WP filter from `?wp=` so the wizard's recommendation
  // CTAs (e.g. /helpers?wp=thai_national) land directly on a filtered
  // list. Only positive, public values are accepted — never a negative
  // filter via URL manipulation.
  useEffect(() => {
    if (!router.isReady) return;
    const raw = router.query.wp;
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (!value) return;
    if (WP_FILTER_OPTIONS.some(o => o.value && o.value === value)) {
      setFilterWp(value);
    }
  }, [router.isReady, router.query.wp]);

  // Same shape for the nationality filter — wizard CTA can deep-link to
  // /helpers?nationality=thai once the field is widely populated.
  useEffect(() => {
    if (!router.isReady) return;
    const raw = router.query.nationality;
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (!value) return;
    if (NATIONALITY_FILTER_OPTIONS.some(o => o.value && o.value === value)) {
      setFilterNationality(value);
    }
  }, [router.isReady, router.query.nationality]);

  // Same shape again for gender, so a /hire page, an ad or a Facebook post
  // can link straight to e.g. /helpers?gender=female&category=nanny — the
  // single most common thing families ask for in the groups.
  useEffect(() => {
    if (!router.isReady) return;
    const raw = router.query.gender;
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (!value) return;
    if (GENDER_FILTER_OPTIONS.some(o => o.value && o.value === value)) {
      setFilterGender(value);
    }
  }, [router.isReady, router.query.gender]);

  // The /hire/<city> landing pages send visitors here with ?city= and
  // ?category=. Both were being ignored, so every SEO page dropped its
  // visitor onto the full unfiltered list. Accept either spelling — the
  // links carry a city slug and an English category label — and store the
  // value the matching <select> uses, so the dropdown shows it as selected.
  useEffect(() => {
    if (!router.isReady) return;
    const raw = router.query.city;
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (!value) return;
    const slug = toCitySlug(value);
    const option = CITIES.find(c => toCitySlug(c) === slug);
    if (option) setFilterCity(option);
  }, [router.isReady, router.query.city]);

  useEffect(() => {
    if (!router.isReady) return;
    const raw = router.query.category;
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (!value) return;
    const slug = categoryToSlug(value);
    if (slug) setFilterCat(slug);
  }, [router.isReady, router.query.category]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await fetch('/api/favorites');
        if (cancelled) return;
        if (r.status === 401) {
          setIsEmployer(false);
          return;
        }
        const data = await r.json();
        if (cancelled) return;
        setIsEmployer(true);
        setFavorites(new Set(data.favorites || []));
      } catch {
        if (!cancelled) setIsEmployer(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const toggleFavorite = async (helperRef, nextValue) => {
    if (!isEmployer) {
      // Not logged in as employer — redirect to employer login with intent
      if (typeof window !== 'undefined') {
        window.location.href = '/employer-login?next=/helpers';
      }
      return;
    }
    // Optimistic update
    setFavorites(prev => {
      const next = new Set(prev);
      if (nextValue) next.add(helperRef); else next.delete(helperRef);
      return next;
    });
    try {
      if (nextValue) {
        await fetch('/api/favorites', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ helper_ref: helperRef }),
        });
      } else {
        await fetch(`/api/favorites?helper_ref=${encodeURIComponent(helperRef)}`, {
          method: 'DELETE',
        });
      }
    } catch (err) {
      console.error('Favorite toggle failed:', err);
      // Roll back on error
      setFavorites(prev => {
        const next = new Set(prev);
        if (nextValue) next.delete(helperRef); else next.add(helperRef);
        return next;
      });
    }
  };

  const t = T[lang] || T.en;

  const filtered = useMemo(() => helpers.filter(h => {
    if (filterCity) {
      // A helper matches if their primary city OR any of their additional
      // cities equals the selected filter — so an Andaman helper appears
      // under each island they listed.
      // Compare on slugs: the dropdown is built from CITIES (display names,
      // "Chiang Mai") while helper_profiles stores slugs ("chiang_mai"), so a
      // plain toLowerCase() silently emptied every multi-word city.
      const primary = toCitySlug(h.city);
      const extras = parseAdditionalCities(h.additionalCities).map(toCitySlug);
      const target = toCitySlug(filterCity);
      // Their areas belong to their primary city. Someone listed here only
      // because they ALSO cover this city has named no area in it, so they
      // pass any area filter. Everyone else goes through the shared rule —
      // "no area named" = anywhere in the city, and Hua Hin finds
      // "Prachuap Khiri Khan → Hua Hin" (lib/constants/areas.js).
      const onlyViaExtra = primary !== target && extras.includes(target);
      if (!onlyViaExtra && !areaFilterMatches(h, filterCity, filterArea)) return false;
    } else if (filterArea && !areaFilterMatches(h, '', filterArea)) {
      return false;
    }
    if (filterCat) {
      // A helper may store multiple categories ("nanny, housekeeper"); they
      // match the filter if ANY of their slugs equals the selected one.
      const helperSlugs = String(h.category || '')
        .split(/[,]+/)
        .map(s => categoryToSlug(s.trim()))
        .filter(Boolean);
      if (!helperSlugs.includes(filterCat)) return false;
    }

    if (filterAgeRange) {
      const age = parseInt(h.age, 10);
      if (Number.isNaN(age)) return false;
      const rangeOk = (
        (filterAgeRange === '18-25' && age >= 18 && age < 25) ||
        (filterAgeRange === '25-35' && age >= 25 && age < 35) ||
        (filterAgeRange === '35-45' && age >= 35 && age < 45) ||
        (filterAgeRange === '45-55' && age >= 45 && age < 55) ||
        (filterAgeRange === '55+'   && age >= 55)
      );
      if (!rangeOk) return false;
    }

    if (filterMinExp) {
      const min = parseInt(filterMinExp, 10);
      const match = (h.experience || '').match(/\d+/);
      const years = match ? parseInt(match[0], 10) : 0;
      if (years < min) return false;
    }

    if (filterLanguages.length > 0) {
      const langsLower = (h.languages || '').toLowerCase();
      for (const lng of filterLanguages) {
        if (!langsLower.includes(lng.toLowerCase())) return false;
      }
    }

    // Positive WP filter only — empty string means "All".
    if (filterWp && h.wpStatus !== filterWp) return false;

    // Nationality filter — match exactly. Helpers without nationality
    // set are excluded when a specific value is selected.
    if (filterNationality && h.nationality !== filterNationality) return false;

    // Gender — exact match, and deliberately exclusive: a family asking for
    // a female nanny does not want the ones we simply don't know about mixed
    // in. Profiles with gender still null therefore only show under "All",
    // which is what the /profile banner is there to fix.
    if (filterGender && h.gender !== filterGender) return false;

    if (filterCert && !(h.certificateTypes || []).includes(filterCert)) return false;

    // Job length — exclusive for the same reason as gender: a family that
    // needs three weeks of cover does not want the helpers who never said
    // mixed in. The control only appears once some helper has answered, so
    // this can never silently empty the list.
    if (filterDuration && !acceptsDuration(h.acceptedDurations, filterDuration)) return false;

    // Rating filter — unrated helpers are excluded as soon as any rating
    // filter is active ('rated' = has at least one review, numbers = min avg).
    if (filterMinRating) {
      if (!h.ratingCount || h.ratingAvg == null) return false;
      if (filterMinRating !== 'rated' && h.ratingAvg < parseFloat(filterMinRating)) return false;
    }

    return true;
  }), [helpers, filterCity, filterCat, filterArea, filterAgeRange, filterMinExp, filterLanguages, filterWp, filterNationality, filterGender, filterCert, filterDuration, filterMinRating]);

  // Sorted view — 'active' (default) ranks recent logins first and pushes
  // helpers who never come back to the bottom (missing lastActiveAt = the
  // oldest possible timestamp, not "just joined"). 'newest' sorts by
  // registration date instead, for anyone who specifically wants that.
  const sorted = useMemo(() => {
    const arr = [...filtered];
    if (sortBy === 'newest') {
      arr.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    } else if (sortBy === 'rating') {
      // Best average first; unrated helpers go last. Ties break on review
      // count (4.8 from 10 families beats 4.8 from one), then recency.
      arr.sort((a, b) => {
        const aAvg = a.ratingCount ? (a.ratingAvg ?? -1) : -1;
        const bAvg = b.ratingCount ? (b.ratingAvg ?? -1) : -1;
        if (bAvg !== aAvg) return bAvg - aAvg;
        if ((b.ratingCount || 0) !== (a.ratingCount || 0)) return (b.ratingCount || 0) - (a.ratingCount || 0);
        return new Date(b.lastActiveAt || 0).getTime() - new Date(a.lastActiveAt || 0).getTime();
      });
    } else {
      arr.sort((a, b) => new Date(b.lastActiveAt || 0).getTime() - new Date(a.lastActiveAt || 0).getTime());
    }
    return arr;
  }, [filtered, sortBy]);

  const resetFilters = () => {
    setFilterCity('');
    setFilterCat('');
    setFilterArea('');
    setFilterAgeRange('');
    setFilterMinExp('');
    setFilterLanguages([]);
    setFilterWp('');
    setFilterNationality('');
    setFilterGender('');
    setFilterCert('');
    setFilterDuration('');
    setFilterMinRating('');
  };

  const toggleLanguage = (lng) => {
    setFilterLanguages(prev =>
      prev.includes(lng) ? prev.filter(l => l !== lng) : [...prev, lng]
    );
  };

  // Ratings only become public once a helper has MIN_PUBLIC_REVIEWS of them
  // (lib/rating-visibility.js), so right now every card comes back with
  // ratingCount 0. A rating filter against that returns zero results for
  // every option, which reads as broken rather than as empty. The control
  // appears by itself the moment the first helper qualifies.
  const hasRatedHelpers = useMemo(
    () => helpers.some(h => (h.ratingCount || 0) > 0),
    [helpers]
  );

  // Same rule for the job-length filter: every helper who registered before
  // the field existed has it empty, and a filter where every option returns
  // zero results reads as broken rather than as empty. It appears by itself
  // once the first helper has answered.
  const hasDurationHelpers = useMemo(
    () => helpers.some(h => !!h.acceptedDurations),
    [helpers]
  );

  const activeFilterCount =
    (filterCity ? 1 : 0) + (filterCat ? 1 : 0) + (filterArea ? 1 : 0) +
    (filterAgeRange ? 1 : 0) + (filterMinExp ? 1 : 0) + filterLanguages.length +
    (filterWp ? 1 : 0) + (filterNationality ? 1 : 0) + (filterGender ? 1 : 0) +
    (filterCert ? 1 : 0) +
    (filterDuration ? 1 : 0) +
    (filterMinRating ? 1 : 0);

  // Point the canonical URL at the matching /hire/ landing page when the
  // user has filtered to a single city / category / city+category combo.
  // GSC was logging /helpers?city=Bangkok, /helpers?city=Chonburi etc. as
  // "Alternative page with proper canonical tag" — they were all pointing
  // at /helpers (the generic browse), so the link juice never reached the
  // dedicated /hire/<city> SEO landing pages. Now those filter URLs hand
  // their authority to the right /hire/* page when one exists.
  const canonicalPath = useMemo(() => {
    const fallback = '/helpers';
    // Normalise the city filter — query params arrive as "Bangkok", "phuket",
    // "udon-thani", "chiang_mai" etc. depending on entry point.
    const citySlug = filterCity
      ? String(filterCity).trim().toLowerCase().replace(/[_\s]+/g, '-')
      : '';
    const catSlug = filterCat ? String(filterCat).trim().toLowerCase() : '';
    if (!citySlug && !catSlug) return fallback;
    const hireSlugs = getAllHireSlugs();
    const candidate = catSlug && citySlug
      ? `${catSlug}-${citySlug}`
      : (catSlug || citySlug);
    return hireSlugs.includes(candidate) ? `/hire/${candidate}` : fallback;
  }, [filterCity, filterCat]);

  // Share preview for a /helper/<ref> link. Without it, a profile sent to a
  // partner previews as "Browse Helpers" with the generic site image —
  // three identical cards in a chat and nobody can tell which one was the
  // nanny they liked. The canonical stays /helpers (above), so these
  // previews don't turn into competing search results; only og:url points
  // back at the profile link, because that's where the tap has to land.
  const shareMeta = useMemo(() => {
    if (!sharedHelper) return null;
    const name = [sharedHelper.firstName, sharedHelper.lastName].filter(Boolean).join(' ').trim();
    if (!name) return null;
    const role = String(sharedHelper.category || '')
      .split(/[,]+/).map(s => s.trim()).filter(Boolean)
      .map((slug) => {
        const def = CATEGORIES.find(c => c.value === categoryToSlug(slug));
        return def ? (def[lang] || def.en) : slug;
      })
      .join(' · ');
    const city = formatCity(sharedHelper.city);
    const headline = [role, city].filter(Boolean).join(' · ');
    const bio = readableText(sharedHelper.bio, sharedHelper.bioEn, lang) || '';
    return {
      title: headline ? `${name} — ${headline}` : name,
      // The bio is what makes the preview worth opening; the fallback line
      // is for the profiles that don't have one yet.
      description: (bio.length > 160 ? `${bio.slice(0, 157).trimEnd()}…` : bio)
        || `${headline} — see experience, languages and references on ThaiHelper.`,
      // The helper's own photo, already public on the browse page.
      image: sharedHelper.photo || undefined,
      url: helperShareUrl(sharedHelper.ref, SHARE_SITE_URL),
    };
  }, [sharedHelper, lang]);

  return (
    <>
      <SEOHead
        title={shareMeta ? shareMeta.title : 'Browse Helpers – Find Nannies, Chefs, Drivers & More'}
        description={shareMeta ? shareMeta.description : 'Browse verified household staff profiles in Thailand. Find nannies, housekeepers, private chefs, drivers, gardeners, caregivers and tutors.'}
        path={canonicalPath}
        lang={lang}
        noImageIndex
        ogImage={shareMeta?.image}
        ogUrl={shareMeta?.url}
        jsonLd={getBreadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Browse Helpers', path: '/helpers' }])}
      />

      <div className={`min-h-screen bg-gray-50 ${lang === 'th' ? 'lang-th' : ''}`}>

        {/* ── UTILITY TOP BAR — audience switch to employer landing ── */}
        <div className="w-full bg-[#001b3d] text-white">
          <div className="max-w-7xl mx-auto px-4 md:px-6 py-2 md:py-2.5 flex justify-center md:justify-end items-center text-xs md:text-sm">
            <Link href="/employers" className="font-medium hover:text-gold transition-colors flex items-center gap-1.5 whitespace-nowrap">
              <span className="opacity-80 hidden sm:inline">{t.nav_employers_q}</span>
              <span className="font-bold">{t.nav_employers} →</span>
            </Link>
          </div>
        </div>

        {/* ── NAV ──────────────────────────────────────────────────────── */}
        <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 md:px-6 py-3 flex items-center justify-between w-full">
            <BrandWordmark />
            {(() => {
              const navItems = [
                { href: '/employers',           label: t.nav_employers },
                { href: '/work-permit-wizard',  label: t.nav_wizard },
                { href: '/directory',           label: t.nav_directory },
                { href: '/about',               label: t.nav_about },
                { href: '/faq',                 label: t.nav_faq },
                { href: '/blog',                label: t.nav_blog },
              ];
              return (
                <>
                  <div className="hidden lg:flex items-center gap-4">
                    <ResourcesDropdown label={t.nav_resources} items={navItems} />
                    <Link href="/login" className="text-sm font-semibold text-gray-700 hover:text-[#006a62] transition-colors">
                      {t.nav_login}
                    </Link>
                    <LangSwitcher />
                    <Link
                      href="/signup"
                      className="px-5 py-2.5 rounded-full bg-gradient-to-br from-[#006a62] to-[#004d47] text-white text-sm font-semibold hover:shadow-lg transition-all whitespace-nowrap"
                    >
                      {t.nav_cta}
                    </Link>
                  </div>
                  <div className="lg:hidden">
                    <MobileMenu
                      items={navItems}
                      secondaryCta={{ href: '/login', label: t.nav_login }}
                      primaryCta={{ href: '/signup', label: t.nav_cta }}
                    />
                  </div>
                </>
              );
            })()}
          </div>
        </header>

        {/* ── HERO ─────────────────────────────────────────────────────── */}
        <section className="bg-gradient-to-b from-white to-gray-50 border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 md:px-6 py-10 md:py-14 text-center">
            <div className="inline-block mb-4 px-4 py-1.5 rounded-full bg-[#e6f5f3] text-[#006a62] text-xs md:text-sm font-bold">
              {t.hero_badge}
            </div>
            <h1 className="text-3xl md:text-5xl font-extrabold text-gray-900 mb-3">
              {t.hero_h1}
            </h1>
            <p className="text-base md:text-lg text-gray-600 max-w-2xl mx-auto mb-5">
              {t.hero_sub}
            </p>
          </div>
        </section>

        {/* ── BROWSE (sidebar + results) ───────────────────────────────── */}
        <section className="max-w-7xl mx-auto px-4 md:px-6 py-8">
          <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
            {/* Desktop sidebar */}
            <aside
              className="browse-sidebar-desktop"
              style={{
                width: '280px', flexShrink: 0, position: 'sticky', top: '80px',
                maxHeight: 'calc(100vh - 100px)', overflowY: 'auto',
              }}
            >
              <FilterSidebar
                t={t}
                lang={lang}
                filterCity={filterCity} setFilterCity={setFilterCity}
                filterCat={filterCat} setFilterCat={setFilterCat}
                filterArea={filterArea} setFilterArea={setFilterArea}
                filterAgeRange={filterAgeRange} setFilterAgeRange={setFilterAgeRange}
                filterMinExp={filterMinExp} setFilterMinExp={setFilterMinExp}
                filterLanguages={filterLanguages} toggleLanguage={toggleLanguage}
                filterWp={filterWp} setFilterWp={setFilterWp}
                filterNationality={filterNationality} setFilterNationality={setFilterNationality}
                filterGender={filterGender} setFilterGender={setFilterGender}
                filterCert={filterCert} setFilterCert={setFilterCert}
                filterDuration={filterDuration} setFilterDuration={setFilterDuration}
                hasDurationHelpers={hasDurationHelpers}
                filterMinRating={filterMinRating} setFilterMinRating={setFilterMinRating}
                hasRatedHelpers={hasRatedHelpers}
                activeFilterCount={activeFilterCount}
                onResetFilters={resetFilters}
              />
            </aside>

            {/* Main results */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                gap: '12px', marginBottom: '14px', flexWrap: 'wrap',
              }}>
                <div style={{ fontSize: '14px', color: '#666' }}>
                  <strong style={{ color: '#1a1a1a', fontSize: '15px' }}>{filtered.length}</strong>{' '}
                  {t.results}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginLeft: 'auto' }}>
                  <select
                    value={sortBy}
                    onChange={e => setSortBy(e.target.value)}
                    aria-label={t.sort_label}
                    style={{
                      padding: '7px 10px', borderRadius: '8px',
                      border: '1px solid #e5e7eb', background: 'white',
                      fontSize: '13px', color: '#374151', fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <option value="active">{t.sort_active}</option>
                    <option value="newest">{t.sort_newest}</option>
                    {hasRatedHelpers && <option value="rating">{t.sort_rating}</option>}
                  </select>

                <button
                  className="browse-sidebar-mobile-btn"
                  onClick={() => setMobileFiltersOpen(true)}
                  style={{
                    display: 'none',
                    alignItems: 'center', gap: '8px',
                    padding: '9px 16px', borderRadius: '10px',
                    border: '1px solid #006a62', background: 'white',
                    color: '#006a62', fontSize: '14px', fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="4" y1="21" x2="4" y2="14" />
                    <line x1="4" y1="10" x2="4" y2="3" />
                    <line x1="12" y1="21" x2="12" y2="12" />
                    <line x1="12" y1="8" x2="12" y2="3" />
                    <line x1="20" y1="21" x2="20" y2="16" />
                    <line x1="20" y1="12" x2="20" y2="3" />
                    <line x1="1" y1="14" x2="7" y2="14" />
                    <line x1="9" y1="8" x2="15" y2="8" />
                    <line x1="17" y1="16" x2="23" y2="16" />
                  </svg>
                  {t.filter_show_filters}
                  {activeFilterCount > 0 && (
                    <span style={{
                      background: '#006a62', color: 'white',
                      borderRadius: '999px', padding: '1px 8px',
                      fontSize: '12px', fontWeight: 800,
                    }}>
                      {activeFilterCount}
                    </span>
                  )}
                </button>
                </div>
              </div>

              {loading ? (
                <div className="flex justify-center py-20">
                  <div className="w-10 h-10 border-4 border-gray-200 border-t-[#006a62] rounded-full animate-spin" />
                </div>
              ) : filtered.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{t.no_results}</h3>
                  <p className="text-sm text-gray-600 mb-4">{t.no_results_sub}</p>
                  {activeFilterCount > 0 && (
                    <button
                      onClick={resetFilters}
                      className="px-5 py-2.5 rounded-lg border border-[#006a62] text-[#006a62] text-sm font-semibold hover:bg-[#006a62] hover:text-white transition-colors"
                    >
                      {t.filter_reset}
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {sorted.slice(0, visibleCount).map(h => (
                    <HelperCard
                      key={h.ref}
                      helper={{ ...h, categoryLabel: categoryWithEmoji(h.category) }}
                      t={t}
                      isFavorite={favorites.has(h.ref)}
                      onToggleFavorite={toggleFavorite}
                      favoriteHint={isEmployer === false ? t.fav_login : undefined}
                      onViewProfile={openProfile}
                    />
                  ))}
                  {sorted.length > visibleCount && (
                    <div className="flex justify-center pt-2">
                      <button
                        type="button"
                        onClick={() => setVisibleCount((c) => c + SSR_INITIAL_PAGE)}
                        className="px-6 py-3 rounded-lg border-2 border-primary text-primary font-bold text-sm hover:bg-primary hover:text-white transition-colors"
                      >
                        {t.load_more} ({Math.min(visibleCount, sorted.length)}/{sorted.length})
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Mobile filter sheet */}
            {mobileFiltersOpen && (
              <div
                onClick={() => setMobileFiltersOpen(false)}
                style={{
                  position: 'fixed', inset: 0, zIndex: 900,
                  background: 'rgba(15,23,42,0.5)',
                  display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
                }}
              >
                <div
                  onClick={e => e.stopPropagation()}
                  style={{
                    background: 'white',
                    width: '100%',
                    maxWidth: '480px',
                    maxHeight: '85vh',
                    borderRadius: '20px 20px 0 0',
                    padding: '20px',
                    overflowY: 'auto',
                  }}
                >
                  <div style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    marginBottom: '16px',
                  }}>
                    <h3 style={{ fontSize: '17px', fontWeight: 800, margin: 0 }}>
                      {t.filter_title}
                    </h3>
                    <button
                      onClick={() => setMobileFiltersOpen(false)}
                      style={{
                        background: '#f3f4f6', border: 'none',
                        width: '32px', height: '32px', borderRadius: '50%',
                        cursor: 'pointer', fontSize: '16px', color: '#666',
                      }}
                      aria-label="Close"
                    >
                      ✕
                    </button>
                  </div>
                  <FilterSidebar
                    t={t}
                    lang={lang}
                    filterCity={filterCity} setFilterCity={setFilterCity}
                    filterCat={filterCat} setFilterCat={setFilterCat}
                    filterArea={filterArea} setFilterArea={setFilterArea}
                    filterAgeRange={filterAgeRange} setFilterAgeRange={setFilterAgeRange}
                    filterMinExp={filterMinExp} setFilterMinExp={setFilterMinExp}
                    filterLanguages={filterLanguages} toggleLanguage={toggleLanguage}
                    filterWp={filterWp} setFilterWp={setFilterWp}
                    filterNationality={filterNationality} setFilterNationality={setFilterNationality}
                    filterGender={filterGender} setFilterGender={setFilterGender}
                    filterCert={filterCert} setFilterCert={setFilterCert}
                    filterDuration={filterDuration} setFilterDuration={setFilterDuration}
                    hasDurationHelpers={hasDurationHelpers}
                    filterMinRating={filterMinRating} setFilterMinRating={setFilterMinRating}
                    hasRatedHelpers={hasRatedHelpers}
                    activeFilterCount={activeFilterCount}
                    onResetFilters={resetFilters}
                  />
                  <button
                    onClick={() => setMobileFiltersOpen(false)}
                    style={{
                      width: '100%', marginTop: '16px',
                      padding: '13px 20px', borderRadius: '12px', border: 'none',
                      background: '#006a62', color: 'white',
                      fontSize: '15px', fontWeight: 700, cursor: 'pointer',
                    }}
                  >
                    {t.filter_show_results.replace('{n}', filtered.length)}
                  </button>
                </div>
              </div>
            )}
          </div>

          <style jsx>{`
            @media (max-width: 900px) {
              :global(.browse-sidebar-desktop) { display: none !important; }
              :global(.browse-sidebar-mobile-btn) { display: inline-flex !important; }
            }
          `}</style>
        </section>

        {/* ── CTA FOR HELPERS ──────────────────────────────────────────── */}
        <section className="bg-gradient-to-br from-[#006a62] to-[#004d47] text-white py-12 md:py-16">
          <div className="max-w-3xl mx-auto px-4 md:px-6 text-center">
            <h2 className="text-2xl md:text-3xl font-bold mb-3">{t.cta_title}</h2>
            <p className="text-base md:text-lg opacity-90 mb-6">{t.cta_sub}</p>
            <Link
              href="/register"
              className="inline-block px-7 py-3.5 rounded-full bg-white text-[#006a62] text-base font-bold hover:shadow-2xl transition-all"
            >
              {t.cta_btn}
            </Link>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="w-full bg-slate-50 border-t border-slate-100">
          <div className="max-w-7xl mx-auto py-12 px-8">
            <div className="flex flex-col md:flex-row justify-between items-start gap-8">
              <div className="max-w-xs shrink-0">
                <BrandWordmark href={null} size="sm" className="mb-4" />
                <p className="text-slate-500 text-sm leading-relaxed mb-6">{t.footer_desc}</p>
                <div className="flex gap-4">
                  <a aria-label="Email support" className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 hover:bg-primary hover:text-white transition-all" href="mailto:support@thaihelper.app">
                    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                  </a>
                  <a aria-label="LINE Official Account" className="w-10 h-10 rounded-full bg-[#06C755] flex items-center justify-center text-white hover:opacity-80 transition-all" href="https://lin.ee/U7B1KX6" target="_blank" rel="noopener noreferrer">                    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.627-.63h2.386c.349 0 .63.285.63.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.627-.63.349 0 .631.285.631.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.281.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314"/></svg>                 </a>
                </div>
                {/* iOS app — live since Aug 2026. Placed in the footer of
                    every high-traffic page: visitors are already here, so
                    this is our cheapest install channel. */}
                <div className="mt-6">
                  <p className="text-slate-500 text-xs mb-2 font-semibold uppercase tracking-wider">{t.footer_app}</p>
                  <AppBadges lang={lang} />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-12">
                <div>
                  <h4 className="font-bold text-slate-700 mb-4 text-sm uppercase tracking-widest font-headline whitespace-nowrap">{t.footer_product}</h4>
                  <ul className="space-y-3">
                    <li><Link className="text-slate-500 hover:text-primary text-sm" href="/#benefits">{t.footer_find}</Link></li>
                    <li><Link className="text-slate-500 hover:text-primary text-sm" href="/#categories">{t.footer_hire}</Link></li>
                    <li><Link className="text-slate-500 hover:text-primary text-sm" href="/employers">{t.footer_employers}</Link></li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-bold text-slate-700 mb-4 text-sm uppercase tracking-widest font-headline whitespace-nowrap">{t.footer_company}</h4>
                  <ul className="space-y-3">
                    <li><a className="text-slate-500 hover:text-primary text-sm" href="mailto:support@thaihelper.app">{t.footer_contact}</a></li>
                    <li><a className="text-slate-500 hover:text-primary text-sm" href="https://lin.ee/U7B1KX6" target="_blank" rel="noopener noreferrer">{t.footer_line}</a></li>
                    <li><Link className="text-slate-500 hover:text-primary text-sm" href="/about">{t.footer_about}</Link></li>
                    <li><Link className="text-slate-500 hover:text-primary text-sm" href="/press">{t.footer_press}</Link></li>
                    <li><Link className="text-slate-500 hover:text-primary text-sm" href="/faq">{t.footer_faq}</Link></li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-bold text-slate-700 mb-4 text-sm uppercase tracking-widest font-headline whitespace-nowrap">{t.footer_legal}</h4>
                  <ul className="space-y-3">
                    <li><Link className="text-slate-500 hover:text-primary text-sm" href="/privacy">{t.footer_privacy}</Link></li>
                    <li><Link className="text-slate-500 hover:text-primary text-sm" href="/terms">{t.footer_terms}</Link></li>
                  </ul>
                </div>
              </div>
            </div>
            <div className="mt-10 pt-6 border-t border-slate-200 text-center">
              <p className="text-slate-400 text-xs leading-relaxed max-w-3xl mx-auto mb-3">{t.footer_disclaimer}</p>
              <p className="text-slate-500 text-xs">© 2026 ThaiHelper. All rights reserved.</p>
            </div>
          </div>
        </footer>
      </div>

      {viewingHelper && (
        <HelperProfileModal
          helper={viewingHelper}
          onClose={closeProfile}
          t={t}
          lang={lang}
          footerCta={
            isEmployer ? null : (
              <Link
                href="/login"
                className="block w-full text-center px-4 py-3 rounded-lg bg-[#006a62] text-white text-sm font-bold hover:bg-[#004d47] transition-colors"
              >
                🔒 {t.card_signin_btn}
              </Link>
            )
          }
        />
      )}
    </>
  );
}

// ─── Filter sidebar ─────────────────────────────────────────────────────
function FilterSidebar({
  t,
  lang = 'en',
  filterCity, setFilterCity,
  filterCat, setFilterCat,
  filterArea, setFilterArea,
  filterAgeRange, setFilterAgeRange,
  filterMinExp, setFilterMinExp,
  filterLanguages, toggleLanguage,
  filterWp, setFilterWp,
  filterNationality, setFilterNationality,
  filterGender, setFilterGender,
  filterCert, setFilterCert,
  filterDuration, setFilterDuration,
  hasDurationHelpers,
  filterMinRating, setFilterMinRating,
  hasRatedHelpers,
  activeFilterCount, onResetFilters,
}) {
  return (
    <div style={{
      background: 'white',
      borderRadius: '16px',
      border: '1px solid #e5e7eb',
      padding: '18px 18px 8px',
      boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
    }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        marginBottom: '18px', paddingBottom: '14px',
        borderBottom: '1px solid #f3f4f6',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#006a62" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
          </svg>
          <h3 style={{ fontSize: '15px', fontWeight: 800, margin: 0, color: '#1a1a1a' }}>
            {t.filter_title}
          </h3>
          {activeFilterCount > 0 && (
            <span style={{
              background: '#006a62', color: 'white',
              borderRadius: '999px', padding: '1px 8px',
              fontSize: '11px', fontWeight: 800,
            }}>
              {activeFilterCount}
            </span>
          )}
        </div>
        {activeFilterCount > 0 && (
          <button
            onClick={onResetFilters}
            style={{
              background: 'none', border: 'none',
              color: '#006a62', fontSize: '12px', fontWeight: 700,
              cursor: 'pointer', padding: 0,
              textDecoration: 'underline',
            }}
          >
            {t.filter_reset}
          </button>
        )}
      </div>

      {/* Category */}
      <FilterField label={t.filter_cat_label}>
        <select
          value={filterCat}
          onChange={e => setFilterCat(e.target.value)}
          style={filterSelectStyle}
        >
          <option value="">{t.filter_cat}</option>
          {CATEGORIES.filter(c => c.value !== 'multiple').map(c => (
            <option key={c.value} value={c.value}>{c.en}</option>
          ))}
        </select>
      </FilterField>

      {/* City */}
      <FilterField label={t.filter_city_label}>
        <select
          value={filterCity}
          onChange={e => setFilterCity(e.target.value)}
          style={filterSelectStyle}
        >
          <option value="">{t.filter_city}</option>
          {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </FilterField>

      {/* Area — the chosen city's areas to pick from; a search line when
          the city has no list (or no city is chosen). */}
      <FilterField label={t.filter_area_label}>
        <AreaFilter
          city={filterCity}
          value={filterArea}
          onChange={setFilterArea}
          placeholder={t.filter_area_ph}
          selectStyle={filterSelectStyle}
          inputStyle={filterInputStyle}
        />
      </FilterField>

      {/* Age range */}
      <FilterGroup label={t.filter_age_label}>
        <div style={chipRowStyle}>
          {AGE_OPTIONS.map(opt => (
            <ChipButton
              key={opt.value}
              active={filterAgeRange === opt.value}
              onClick={() => setFilterAgeRange(filterAgeRange === opt.value ? '' : opt.value)}
            >
              {opt.label}
            </ChipButton>
          ))}
        </div>
      </FilterGroup>

      {/* Experience */}
      <FilterGroup label={t.filter_exp_label}>
        <div style={chipRowStyle}>
          {EXP_OPTIONS.map(opt => (
            <ChipButton
              key={opt.value}
              active={filterMinExp === opt.value}
              onClick={() => setFilterMinExp(filterMinExp === opt.value ? '' : opt.value)}
            >
              {opt.label}
            </ChipButton>
          ))}
        </div>
      </FilterGroup>

      {/* Languages */}
      <FilterGroup label={t.filter_lang_label}>
        <div style={chipRowStyle}>
          {LANGUAGE_OPTIONS.map(opt => (
            <ChipButton
              key={opt.value}
              active={filterLanguages.includes(opt.value)}
              onClick={() => toggleLanguage(opt.value)}
            >
              <span style={{ marginRight: '4px' }}>{opt.flag}</span>
              {opt.label}
            </ChipButton>
          ))}
        </div>
      </FilterGroup>

      {/* Rating — only once at least one helper has a public rating */}
      {hasRatedHelpers && (
      <FilterGroup label={t.filter_rating_label}>
        <div style={chipRowStyle}>
          {RATING_OPTIONS.map(opt => (
            <ChipButton
              key={opt.value}
              active={filterMinRating === opt.value}
              onClick={() => setFilterMinRating(filterMinRating === opt.value ? '' : opt.value)}
            >
              <span style={{ marginRight: '3px', color: '#f4a261' }}>★</span>
              {opt.labelKey ? t[opt.labelKey] : opt.label}
            </ChipButton>
          ))}
        </div>
      </FilterGroup>
      )}

      {/* Gender — chips rather than a dropdown: two options, and it's the
          control families reach for first. */}
      <FilterGroup label={t.filter_gender_label}>
        <div style={chipRowStyle}>
          {GENDER_FILTER_OPTIONS.filter(o => o.value).map(o => (
            <ChipButton
              key={o.value}
              active={filterGender === o.value}
              onClick={() => setFilterGender(filterGender === o.value ? '' : o.value)}
            >
              <span style={{ marginRight: '4px' }}>{o.emoji}</span>
              {(o[lang] || o.en)}
            </ChipButton>
          ))}
        </div>
      </FilterGroup>

      {/* Job length — only once some helper has answered (see
          hasDurationHelpers). Chips, not a dropdown: four short options, and
          it is the control a family hiring for a holiday reaches for first. */}
      {hasDurationHelpers && (
      <FilterGroup label={t.filter_dur_label}>
        <div style={chipRowStyle}>
          {HELPER_DURATIONS.map(o => (
            <ChipButton
              key={o.value}
              active={filterDuration === o.value}
              onClick={() => setFilterDuration(filterDuration === o.value ? '' : o.value)}
            >
              {o[lang] || o.en}
            </ChipButton>
          ))}
        </div>
      </FilterGroup>
      )}

      {/* Certificates — what the helper wrote, grouped */}
      <FilterField label={t.filter_cert_label}>
        <select
          value={filterCert}
          onChange={e => setFilterCert(e.target.value)}
          style={filterSelectStyle}
        >
          <option value="">{t.filter_cert}</option>
          {CERTIFICATE_TYPES.map(o => (
            <option key={o.value} value={o.value}>{o[lang] || o.en}</option>
          ))}
        </select>
      </FilterField>

      {/* Nationality */}
      <FilterField label={t.filter_nat_label}>
        <select
          value={filterNationality}
          onChange={e => setFilterNationality(e.target.value)}
          style={filterSelectStyle}
        >
          {NATIONALITY_FILTER_OPTIONS.map(o => (
            <option key={o.value || 'all'} value={o.value}>
              {o.flag ? `${o.flag} ` : ''}{(o[lang] || o.en)}
            </option>
          ))}
        </select>
      </FilterField>

      {/* Work permit — positive filter only ("Has WP" / "Thai national") */}
      <FilterField label={t.filter_wp_label}>
        <select
          value={filterWp}
          onChange={e => setFilterWp(e.target.value)}
          style={filterSelectStyle}
        >
          {WP_FILTER_OPTIONS.map(o => (
            <option key={o.value || 'all'} value={o.value}>
              {(o[lang] || o.en)}
            </option>
          ))}
        </select>
      </FilterField>
    </div>
  );
}

// Caption styling shared by both wrappers below, so a filter looks the same
// whether its caption is decorative or the accessible name of a control.
const filterCaptionStyle = {
  fontSize: '11px', fontWeight: 800, color: '#9ca3af',
  textTransform: 'uppercase', letterSpacing: '0.5px',
  marginBottom: '8px',
};

// For filters made of chip BUTTONS (age, rate, availability, gender…).
// The caption cannot be a <label> here: a label names exactly one control,
// and clicking it would fire whichever chip came first. role="group" plus
// aria-label names the set instead, so a screen reader says "Age range,
// group" before reading the chips. The visible caption is then aria-hidden,
// or it would be read a second time.
function FilterGroup({ label, children }) {
  return (
    <div style={{ marginBottom: '16px' }} role="group" aria-label={label}>
      <div style={filterCaptionStyle} aria-hidden="true">
        {label}
      </div>
      {children}
    </div>
  );
}

// For filters that ARE a single control: the four <select>s, and <AreaFilter>,
// which renders either a search input or a select but never both.
//
// The caption was drawn above these but never attached to them, so a screen
// reader announced five of the browse filters as an unnamed "combo box" —
// the controls a family uses to find anybody at all.
//
// Wrapping rather than htmlFor/id on purpose. An id has to be unique and has
// to match, and in September a label fixer in this repo set htmlFor without
// setting the matching id, which left the markup worse than it found it. A
// <label> that contains its control needs neither; the link cannot dangle.
function FilterField({ label, children }) {
  return (
    <label style={{ marginBottom: '16px', display: 'block' }}>
      <span style={{ ...filterCaptionStyle, display: 'block' }}>
        {label}
      </span>
      {children}
    </label>
  );
}

function ChipButton({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: 'inline-flex', alignItems: 'center',
        padding: '6px 12px',
        borderRadius: '999px',
        border: `1px solid ${active ? '#006a62' : '#e5e7eb'}`,
        background: active ? '#006a62' : 'white',
        color: active ? 'white' : '#374151',
        fontSize: '13px', fontWeight: 600,
        cursor: 'pointer',
        transition: 'all 0.15s',
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </button>
  );
}

const filterSelectStyle = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: '10px',
  border: '1px solid #e5e7eb',
  fontSize: '14px',
  background: 'white',
  color: '#1a1a1a',
  cursor: 'pointer',
};

const filterInputStyle = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: '10px',
  border: '1px solid #e5e7eb',
  fontSize: '14px',
  background: 'white',
  color: '#1a1a1a',
  fontFamily: 'inherit',
  boxSizing: 'border-box',
};

const chipRowStyle = {
  display: 'flex', flexWrap: 'wrap', gap: '6px',
};
