import { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import SEOHead, { getBreadcrumbSchema } from '@/components/SEOHead';
import Link from 'next/link';
import BrandWordmark from '@/components/BrandWordmark';
import { useLang } from './_app';
import LangSwitcher from '@/components/LangSwitcher';
import { fetchEmployers } from '@/lib/api/employers';
import { startConversationAsHelper } from '@/lib/api/messages';
import { CITIES, formatCity, toCitySlug } from '@/lib/constants/cities';
import { CATEGORIES, SKILLS_BY_CATEGORY } from '@/lib/constants/categories';
import { SCHEDULE_DAYS, SCHEDULE_TIMES, DURATIONS, CHILD_AGE_GROUPS, formatSlugList, jobDetailEntries } from '@/lib/constants/employer';
import { relativeTime } from '@/lib/recent-helpers-display';
import { SUPABASE_IMAGE_OPTIMIZER_DISABLED } from '@/lib/utils';
import { readableText } from '@/lib/recent-helpers-display';
import AreaFilter from '@/components/AreaFilter';
import { areaFilterMatches, areaFieldsLatin } from '@/lib/constants/areas';

// Render an employer's "looking for" CSV (e.g. "nanny, housekeeper") as
// readable labels in the current UI language.
function formatLookingFor(csv, lang) {
  if (!csv) return '';
  return String(csv)
    .split(/[,]+/)
    .map(s => s.trim())
    .filter(Boolean)
    .map(slug => {
      const cat = CATEGORIES.find(c => c.value === slug);
      return cat ? (cat[lang] || cat.en) : slug;
    })
    .join(', ');
}

// Labels for employer_accounts.start_timing — see
// scripts/supabase-employer-start-timing.sql. Shown as a badge on the job
// card so helpers can judge how urgent a family's search is, independent
// of when the account itself was created.
const START_TIMING_LABELS = {
  immediate:       { en: 'Looking to start immediately',  th: 'ต้องการเริ่มงานทันที',
  my: "ချက်ချင်းစတင်ရန်ရှာဖွေနေသည်", },
  within_2_weeks:  { en: 'Looking to start within 2 weeks', th: 'ต้องการเริ่มภายใน 2 สัปดาห์',
  my: "၂ ပတ်အတွင်း စတင်လုပ်ဆောင်ရန် စဉ်းစားနေပါသည်", },
  within_1_month:  { en: 'Looking to start within 1 month', th: 'ต้องการเริ่มภายใน 1 เดือน',
  my: "၁ လအတွင်း စတင်လုပ်ဆောင်ရန် စဉ်းစားနေပါသည်", },
  flexible:        { en: 'Flexible start date',            th: 'วันเริ่มงานยืดหยุ่น',
  my: "ပြောင်းလွယ်ပြင်လွယ် စတင်သည့်ရက်စွဲ", },
};

// ─── TRANSLATIONS ──────────────────────────────────────────────────────────────
const T = {
  en: {
    nav_helpers:    'For Helpers',
    nav_helpers_q:  'Looking for work?',
    nav_home:       'Home',
    nav_blog:       'Blog',
    nav_login:      'Login',
    nav_cta:        'Register Free',
    hero_badge:     '🇹🇭 Find Families Hiring in Thailand',
    hero_h1:        'Browse Job Listings',
    hero_sub:       'See who is looking for household help — nannies, housekeepers, chefs, drivers and more.',
    filter_title:   'Filters',
    filter_show:    'Filters',
    filter_show_results: 'Show {n} results',
    filter_city_label: 'City',
    filter_city:    'All Cities',
    filter_looking_label: 'Looking For',
    filter_looking_all: 'All Types',
    filter_area_label: 'Area',
    filter_area_ph: 'Search by area...',
    filter_reset:   'Reset filters',
    sort_label:     'Sort by',
    sort_active:    'Recently active',
    sort_newest:    'Newest',
    results:        'jobs found',
    no_results:     'No jobs found',
    no_results_sub: 'Check back soon — new jobs are posted every day.',
    card_looking:   'Looking for',
    card_phone_verified: 'Phone verified',
    // "connected", not "verified": adding a bot as a friend proves somebody
    // has a LINE account, which is free and unlimited. Calling both badges
    // "verified" would read as two equivalent checks — see HelperCard.
    card_line_connected: 'LINE connected',
    card_arrangement: 'Arrangement',
    card_age_pref:  'Preferred age',
    card_cta:       'Register as Helper to Apply',
    card_signin:    'Sign in to apply',
    card_message_family: 'Message this family',
    card_applying:  'Starting…',
    card_apply_error: 'Could not start the conversation. Please try again.',
    card_apply_hidden: 'Your profile is hidden, so you can’t apply to new jobs. Make it visible again in your dashboard.',
    card_tasks:     'Tasks',
    live_in:        'Live-in',
    live_out:       'Live-out',
    either:         'Either',
    cta_title:      'Are you a helper looking for work?',
    cta_sub:        'Create your free profile and let families find you.',
    cta_btn:        'Register Now — Free',
    footer_desc: 'ThaiHelper connects families and expats in Thailand with trusted household staff.',
    footer_product: 'Product', footer_find: 'Benefits', footer_hire: 'Categories', footer_pricing: 'Pricing', footer_employers: 'For Families',
    footer_company: 'Company', footer_contact: 'Contact', footer_line: 'LINE', footer_about: 'About', footer_press: 'Press', footer_faq: 'FAQ',
    footer_legal: 'Legal', footer_privacy: 'Privacy Policy', footer_terms: 'Terms of Service',
    footer_disclaimer: 'ThaiHelper.app is free to use. We are not a recruitment agency and do not provide placement services. Compliance with Thai labour and immigration laws is the sole responsibility of the users.',
  },
  th: {
    nav_helpers:    'สำหรับผู้ช่วย',
    nav_helpers_q:  'กำลังหางาน?',
    nav_home:       'หน้าแรก',
    nav_blog:       'บล็อก',
    nav_login:      'เข้าสู่ระบบ',
    nav_cta:        'ลงทะเบียนฟรี',
    hero_badge:     '🇹🇭 หาครอบครัวที่กำลังจ้างงานในไทย',
    hero_h1:        'ค้นหาประกาศงาน',
    hero_sub:       'ดูว่าใครกำลังหาผู้ช่วย — พี่เลี้ยง แม่บ้าน พ่อครัว คนขับรถ และอื่นๆ',
    filter_title:   'ตัวกรอง',
    filter_show:    'ตัวกรอง',
    filter_show_results: 'แสดง {n} รายการ',
    filter_city_label: 'จังหวัด',
    filter_city:    'ทุกจังหวัด',
    filter_looking_label: 'กำลังหา',
    filter_looking_all: 'ทุกประเภท',
    filter_area_label: 'ย่าน',
    filter_area_ph: 'ค้นหาตามย่าน...',
    filter_reset:   'ล้างตัวกรอง',
    sort_label:     'เรียงตาม',
    sort_active:    'ใช้งานล่าสุด',
    sort_newest:    'ใหม่ล่าสุด',
    results:        'งานที่พบ',
    no_results:     'ไม่พบงาน',
    no_results_sub: 'กลับมาดูอีกครั้ง — มีงานใหม่ประกาศทุกวัน',
    card_looking:   'กำลังหา',
    card_phone_verified: 'เบอร์ยืนยันแล้ว',
    card_line_connected: 'เชื่อมต่อ LINE แล้ว',
    card_arrangement: 'รูปแบบ',
    card_age_pref:  'อายุที่ต้องการ',
    card_cta:       'ลงทะเบียนเป็นผู้ช่วยเพื่อสมัคร',
    card_signin:    'เข้าสู่ระบบเพื่อสมัคร',
    card_message_family: 'ส่งข้อความหาครอบครัวนี้',
    card_applying:  'กำลังเริ่ม…',
    card_apply_error: 'ไม่สามารถเริ่มการสนทนาได้ กรุณาลองใหม่',
    card_apply_hidden: 'โปรไฟล์ของคุณถูกซ่อนอยู่ จึงสมัครงานใหม่ไม่ได้ กรุณาเปิดโปรไฟล์ให้แสดงในแดชบอร์ดของคุณ',
    card_tasks:     'งาน',
    live_in:        'อยู่ประจำ',
    live_out:       'ไป-กลับ',
    either:         'ทั้งสองแบบ',
    cta_title:      'คุณเป็นผู้ช่วยที่กำลังหางานอยู่หรือเปล่า?',
    cta_sub:        'สร้างโปรไฟล์ฟรีเพื่อให้ครอบครัวค้นหาคุณ',
    cta_btn:        'ลงทะเบียนฟรี',
    footer_desc: 'ThaiHelper เชื่อมโยงครอบครัวและชาวต่างชาติในประเทศไทยกับพนักงานในบ้านที่ไว้ใจได้',
    footer_product: 'ผลิตภัณฑ์', footer_find: 'ประโยชน์', footer_hire: 'หมวดหมู่', footer_pricing: 'ราคา', footer_employers: 'สำหรับครอบครัว',
    footer_company: 'บริษัท', footer_contact: 'ติดต่อ', footer_line: 'LINE', footer_about: 'เกี่ยวกับเรา', footer_press: 'สำหรับสื่อมวลชน', footer_faq: 'คำถามที่พบบ่อย',
    footer_legal: 'กฎหมาย', footer_privacy: 'นโยบายความเป็นส่วนตัว', footer_terms: 'ข้อกำหนดการใช้งาน',
    footer_disclaimer: 'ThaiHelper.app ใช้งานฟรี เราไม่ใช่บริษัทจัดหางานและไม่ได้ให้บริการจัดหางาน การปฏิบัติตามกฎหมายแรงงานและกฎหมายตรวจคนเข้าเมืองของไทยเป็นความรับผิดชอบของผู้ใช้แต่เพียงผู้เดียว',
  },
  my: {
    nav_helpers:    "အကူအညီပေးသူများအတွက်",
    nav_helpers_q:  "အလုပ်ရှာနေလား။",
    nav_home:       "အိမ်",
    nav_blog:       "ဘလော့ဂ်",
    nav_login:      "လော့ဂ်အင်",
    nav_cta:        "အခမဲ့မှတ်ပုံတင်ပါ",
    hero_badge:     "🇹🇭 ထိုင်းနိုင်ငံမှာ မိသားစုတွေ အလုပ်ခန့်ထားမှုကို ရှာဖွေပါ",
    hero_h1:        "အလုပ်အကိုင်စာရင်းများကို ကြည့်ရှုပါ",
    hero_sub:       "ကလေးထိန်း၊ အိမ်အကူ၊ စားဖိုမှူး၊ ယာဉ်မောင်း နှင့် အခြားသူ — အိမ်အကူ အကူအညီကို ရှာဖွေနေသူများကို ကြည့်ပါ။",
    filter_title:   "စစ်ထုတ်ကိရိယာများ",
    filter_show:    "စစ်ထုတ်ကိရိယာများ",
    filter_show_results: "ရလဒ် {n} ခု ပြပါ",
    filter_city_label: "မြို့",
    filter_city:    "မြို့အားလုံး",
    filter_looking_label: "ကိုလိုက်ရှာသည်",
    filter_looking_all: "အမျိုးအစားအားလုံး",
    filter_area_label: "ဧရိယာ",
    filter_area_ph: "ဧရိယာအလိုက် ရှာဖွေရန်...",
    filter_reset:   "စစ်ထုတ်မှုများကို ပြန်လည်သတ်မှတ်ပါ",
    sort_label:     "အလိုက်စဥ်သည်",
    sort_active:    "မကြာသေးမီက လှုပ်ရှားခဲ့သည်",
    sort_newest:    "အသစ်ဆုံး",
    results:        "အလုပ်အကိုင်များတွေ့ရှိ",
    no_results:     "အလုပ်အကိုင်များ မတွေ့ပါ",
    no_results_sub: "မကြာမီ ပြန်လည်စစ်ဆေးပါ — အလုပ်အကိုင်အသစ်များကို နေ့စဉ် တင်နေပါသည်။",
    card_looking:   "ကိုလိုက်ရှာသည်",
    card_phone_verified: "ဖုန်းကို အတည်ပြုပြီးပါပြီ",
    // "connected", not "verified": adding a bot as a friend proves somebody
    // has a LINE account, which is free and unlimited. Calling both badges
    // "verified" would read as two equivalent checks — see HelperCard.
    card_line_connected: "LINE ချိတ်ဆက်ပြီးပါပြီ",
    card_arrangement: "စီစဉ်မှု",
    card_age_pref:  "နှစ်သက်ရာအသက်အရွယ်",
    card_cta:       "လျှောက်ထားရန်အတွက် အကူအညီပေးသူအဖြစ် မှတ်ပုံတင်ပါ",
    card_signin:    "လျှောက်ထားရန် အကောင့်ဝင်ပါ",
    card_message_family: "ဒီမိသားစုကို မက်ဆေ့ချ်ပို့ပါ",
    card_applying:  "စတင်နေသည်…",
    card_apply_error: "စကားဝိုင်းကို စတင်၍မရပါ။ ထပ်မံကြိုးစားပါ။",
    card_apply_hidden: "သင့်ပရိုဖိုင်ကို ဝှက်ထားသောကြောင့် အလုပ်အသစ်များကို လျှောက်ထား၍မရပါ။ ၎င်းကို သင့်ဒက်ရှ်ဘုတ်တွင် ပြန်လည်မြင်သာအောင် ပြုလုပ်ပါ။",
    card_tasks:     "လုပ်ဆောင်စရာများ",
    live_in:        "နေထိုင်သူ",
    live_out:       "တိုက်ရိုက်ထုတ်လွှင့်မှု",
    either:         "တစ်ခုခု",
    cta_title:      "သင်ဟာ အလုပ်ရှာနေတဲ့ အိမ်အကူတစ်ယောက်လား။",
    cta_sub:        "သင့်ရဲ့ အခမဲ့ပရိုဖိုင်ကို ဖန်တီးပြီး မိသားစုတွေက သင့်ကို ရှာဖွေနိုင်အောင် လုပ်ပေးပါ။",
    cta_btn:        "ယခုပဲ မှတ်ပုံတင်ပါ - အခမဲ့",
    footer_desc: "ThaiHelper သည် ထိုင်းနိုင်ငံရှိ မိသားစုများနှင့် နိုင်ငံခြားသားများကို ယုံကြည်စိတ်ချရသော အိမ်ထောင်စုဝန်ထမ်းများနှင့် ချိတ်ဆက်ပေးသည်။",
    footer_product: "ထုတ်ကုန်", footer_find: "အကျိုးကျေးဇူးများ", footer_hire: "အမျိုးအစားများ", footer_pricing: "ဈေးနှုန်း", footer_employers: "မိသားစုများအတွက်",
    footer_company: "ကုမ္ပဏီ", footer_contact: "ဆက်သွယ်ရန်", footer_line: "လိုင်း", footer_about: "အကြောင်း", footer_press: "သတင်းစာ", footer_faq: "အမြဲမေးလေ့ရှိသောမေးခွန်းများ",
    footer_legal: "ဥပဒေရေးရာ", footer_privacy: "ကိုယ်ရေးအချက်အလက်မူဝါဒ", footer_terms: "ဝန်ဆောင်မှုစည်းကမ်းချက်များ",
    footer_disclaimer: "ThaiHelper.app ကို အခမဲ့အသုံးပြုနိုင်ပါသည်။ ကျွန်ုပ်တို့သည် အလုပ်ခန့်ထားရေးအေဂျင်စီမဟုတ်သလို အလုပ်နေရာချထားရေးဝန်ဆောင်မှုများကိုလည်း မပေးဆောင်ပါ။ ထိုင်းအလုပ်သမားနှင့် လူဝင်မှုကြီးကြပ်ရေးဥပဒေများကို လိုက်နာခြင်းသည် အသုံးပြုသူများ၏ တစ်ဦးတည်းသောတာဝန်ဖြစ်သည်။",
  },
};

export default function EmployersBrowse({ initialEmployers = [] }) {
  const { lang } = useLang();
  const t = T[lang] || T.en;
  const [employers, setEmployers] = useState(initialEmployers);
  const [loading, setLoading] = useState(initialEmployers.length === 0);

  const [filterCity, setFilterCity] = useState('');
  const [filterLooking, setFilterLooking] = useState('');
  const [filterArea, setFilterArea] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  // Default 'active' so families who log in regularly rank above ones who
  // signed up once and never came back.
  const [sortBy, setSortBy] = useState('active'); // 'active' | 'newest'

  // Is the visitor a logged-in helper? The page is public/anonymous, so we
  // check client-side. When true, the card CTA becomes a real "Message this
  // family" action instead of the "Register to apply" link (which dead-ended
  // logged-in helpers into a re-registration loop).
  const [viewerIsHelper, setViewerIsHelper] = useState(false);
  const [applyingRef, setApplyingRef] = useState(null);
  useEffect(() => {
    let cancelled = false;
    fetch('/api/profile')
      .then((r) => { if (!cancelled && r.ok) setViewerIsHelper(true); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  async function applyAsHelper(employerRef) {
    if (!employerRef || applyingRef) return;
    setApplyingRef(employerRef);
    try {
      await startConversationAsHelper(employerRef);
      // Conversation created — land the helper in their messages.
      window.location.href = '/profile';
    } catch (err) {
      console.error('Apply (start conversation) failed:', err);
      alert(err.code === 'profile_hidden' ? t.card_apply_hidden : t.card_apply_error);
      setApplyingRef(null);
    }
  }

  useEffect(() => {
    // The server already rendered the list (see getServerSideProps), so the
    // page paints jobs immediately — skip the client fetch to avoid a
    // needless refetch + loading flash. Only fetch client-side if SSR came
    // back empty (e.g. the SSR query failed and fell back to []).
    if (initialEmployers.length > 0) return;
    (async () => {
      setLoading(true);
      try {
        const data = await fetchEmployers();
        setEmployers(data.employers || []);
      } catch (err) {
        console.error('Failed to load employers:', err);
        setEmployers([]);
      }
      setLoading(false);
    })();
  }, [initialEmployers]);

  const filtered = useMemo(() => employers.filter(e => {
    // Compare on slugs — employer_accounts moved from display names to
    // slugs, and older rows still hold the name. toCitySlug() reads both.
    // City + area in one rule (lib/constants/areas.js): a family that named
    // no area shows under every area of its city, and Hua Hin finds
    // "Prachuap Khiri Khan → Hua Hin". toCitySlug() inside reads both the
    // slug and the display name older rows still hold.
    if (!areaFilterMatches(e, filterCity, filterArea)) return false;
    if (filterLooking && !e.lookingFor?.toLowerCase().includes(filterLooking.toLowerCase())) return false;
    return true;
  }), [employers, filterCity, filterLooking, filterArea]);

  // Sorted view — 'active' (default) ranks recent logins first; missing
  // lastActiveAt sorts as the oldest possible timestamp, not "just joined",
  // so families who never come back sink instead of camping at the top.
  const sorted = useMemo(() => {
    const arr = [...filtered];
    if (sortBy === 'newest') {
      arr.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    } else {
      arr.sort((a, b) => new Date(b.lastActiveAt || 0).getTime() - new Date(a.lastActiveAt || 0).getTime());
    }
    return arr;
  }, [filtered, sortBy]);

  const activeFilterCount =
    (filterCity ? 1 : 0) + (filterLooking ? 1 : 0) + (filterArea ? 1 : 0);

  const resetFilters = () => {
    setFilterCity('');
    setFilterLooking('');
    setFilterArea('');
  };

  // Build a label-aware option list so the dropdown shows
  // "Nanny & Babysitter" instead of the raw slug "nanny".
  const lookingForOptions = [...new Set(
    employers
      .flatMap(e => (e.lookingFor || '').split(/,\s*/))
      .filter(Boolean)
      .map(s => s.trim())
  )]
    .map(slug => {
      const cat = CATEGORIES.find(c => c.value === slug);
      return { value: slug, label: cat ? (cat[lang] || cat.en) : slug };
    })
    .sort((a, b) => a.label.localeCompare(b.label));

  const arrangementLabel = (val) => {
    if (val === 'live_in') return t.live_in;
    if (val === 'live_out') return t.live_out;
    if (val === 'either') return t.either;
    return val || '';
  };

  return (
    <>
      {/* noindex: GSC flagged this as Soft 404 on 2026-06-10 — the SSR
          body is only ~20 KB (vs. ~2.5 MB for /helpers) because few families
          have public listings yet. Page is primarily for logged-in helpers
          browsing job offers, not for SEO acquisition. Remove the noindex
          prop once family listings are dense enough to render real content. */}
      <SEOHead
        title="Browse Employers – Find Families Looking for Help"
        description="Browse employer listings in Thailand. See who is looking for nannies, housekeepers, chefs, drivers, gardeners and more."
        path="/employers-browse"
        lang={lang}
        noindex
        jsonLd={getBreadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Browse Employers', path: '/employers-browse' }])}
      />

      <div className={`min-h-screen bg-gray-50 ${lang === 'th' ? 'lang-th' : ''}`}>

        {/* ── UTILITY TOP BAR ── */}
        <div className="w-full bg-[#001b3d] text-white">
          <div className="max-w-7xl mx-auto px-4 md:px-6 py-2 md:py-2.5 flex justify-center md:justify-end items-center text-xs md:text-sm">
            <Link href="/helpers" className="font-medium hover:text-gold transition-colors flex items-center gap-1.5 whitespace-nowrap">
              <span className="opacity-80 hidden sm:inline">{t.nav_helpers_q}</span>
              <span className="font-bold">{t.nav_helpers} &rarr;</span>
            </Link>
          </div>
        </div>

        {/* ── NAV ── */}
        <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 md:px-6 py-3 flex items-center justify-between w-full">
            <BrandWordmark />
            <div className="flex items-center gap-2 md:gap-3">
              <Link href="/" className="hidden sm:inline text-sm font-semibold text-gray-700 hover:text-[#006a62] transition-colors">
                {t.nav_home}
              </Link>
              <Link href="/blog" className="hidden sm:inline text-sm font-semibold text-gray-700 hover:text-[#006a62] transition-colors">
                {t.nav_blog}
              </Link>
              <Link href="/login" className="hidden sm:inline text-sm font-semibold text-gray-700 hover:text-[#006a62] transition-colors">
                {t.nav_login}
              </Link>
              <LangSwitcher languages={['en', 'th']} />
              <Link
                href="/signup"
                className="px-4 md:px-5 py-2 md:py-2.5 rounded-full bg-gradient-to-br from-[#006a62] to-[#004d47] text-white text-xs md:text-sm font-semibold hover:shadow-lg transition-all"
              >
                {t.nav_cta}
              </Link>
            </div>
          </div>
        </header>

        {/* ── HERO ── */}
        <section className="bg-gradient-to-b from-white to-gray-50 border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 md:px-6 py-10 md:py-14 text-center">
            <div className="inline-block mb-4 px-4 py-1.5 rounded-full bg-[#e6f5f3] text-[#006a62] text-xs md:text-sm font-bold">
              {t.hero_badge}
            </div>
            <h1 className="text-3xl md:text-5xl font-extrabold font-headline text-gray-900 mb-3">
              {t.hero_h1}
            </h1>
            <p className="text-base md:text-lg text-gray-600 max-w-2xl mx-auto">
              {t.hero_sub}
            </p>
          </div>
        </section>

        {/* ── BROWSE (sidebar + results) ── */}
        <section className="max-w-7xl mx-auto px-4 md:px-6 py-8">
          <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
            {/* Desktop sidebar */}
            <aside
              className="empb-sidebar-desktop"
              style={{ width: '260px', flexShrink: 0, position: 'sticky', top: '80px' }}
            >
              <EmpBrowseSidebar
                t={t}
                filterCity={filterCity} setFilterCity={setFilterCity}
                filterLooking={filterLooking} setFilterLooking={setFilterLooking}
                filterArea={filterArea} setFilterArea={setFilterArea}
                activeFilterCount={activeFilterCount}
                resetFilters={resetFilters}
                lookingForOptions={lookingForOptions}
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
                  </select>

                <button
                  className="empb-mobile-btn"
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
                    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                  </svg>
                  {t.filter_show}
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
                  {sorted.map((emp, i) => (
                    <PublicEmployerCard
                      key={emp.ref || `reg-${i}`}
                      employer={emp}
                      t={t}
                      lang={lang}
                      arrangementLabel={arrangementLabel}
                      viewerIsHelper={viewerIsHelper}
                      onApply={applyAsHelper}
                      applying={applyingRef === emp.ref}
                    />
                  ))}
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
                    background: 'white', width: '100%', maxWidth: '480px',
                    maxHeight: '85vh', borderRadius: '20px 20px 0 0',
                    padding: '20px', overflowY: 'auto',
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
                  <EmpBrowseSidebar
                    t={t}
                    filterCity={filterCity} setFilterCity={setFilterCity}
                    filterLooking={filterLooking} setFilterLooking={setFilterLooking}
                    filterArea={filterArea} setFilterArea={setFilterArea}
                    activeFilterCount={activeFilterCount}
                    resetFilters={resetFilters}
                    lookingForOptions={lookingForOptions}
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
              :global(.empb-sidebar-desktop) { display: none !important; }
              :global(.empb-mobile-btn) { display: inline-flex !important; }
            }
          `}</style>
        </section>

        {/* ── CTA FOR HELPERS ── */}
        <section className="bg-gradient-to-br from-[#006a62] to-[#004d47] text-white py-12 md:py-16">
          <div className="max-w-3xl mx-auto px-4 md:px-6 text-center">
            <h2 className="text-2xl md:text-3xl font-bold font-headline mb-3">{t.cta_title}</h2>
            <p className="text-base md:text-lg opacity-90 mb-6">{t.cta_sub}</p>
            <Link
              href="/register"
              className="inline-block px-7 py-3.5 rounded-full bg-white text-[#006a62] text-base font-bold hover:shadow-2xl transition-all"
            >
              {t.cta_btn} &rarr;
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
    </>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────

// Mirrors HelperCard layout (components/HelperCard.jsx) so /helpers and
// /employers-browse feel like two views of the same product. Falls back
// to a coloured initial tile when no photo is present.
function PublicEmployerCard({ employer, t, arrangementLabel, lang, viewerIsHelper, onApply, applying }) {
  const e = employer;
  const initial = (e.firstName || '?').charAt(0).toUpperCase();
  const displayName = [e.firstName, e.lastName].filter(Boolean).join(' ');

  // Build a flattened skill pool covering every category the employer is
  // looking for, then translate the selected `needed_skills` slugs.
  const skillsLabel = (() => {
    if (!e.neededSkills) return '';
    const cats = String(e.lookingFor || '').split(/[,]+/).map(c => c.trim()).filter(Boolean);
    const pool = cats.flatMap(c => SKILLS_BY_CATEGORY[c] || []);
    return formatSlugList(e.neededSkills, pool, lang);
  })();
  const daysLabel     = formatSlugList(e.scheduleDays, SCHEDULE_DAYS, lang);
  const timeLabel     = formatSlugList(e.scheduleTime, SCHEDULE_TIMES, lang);
  const durationLabel = e.duration ? formatSlugList(e.duration, DURATIONS, lang) : '';
  const childLabel    = formatSlugList(e.childAgeGroups, CHILD_AGE_GROUPS, lang);
  // Per-category job blocks when the family described each job separately;
  // otherwise fall back to the legacy single description. English viewers
  // get the stored translation (falls back to the original when it's
  // already English); Thai viewers always see the original.
  const jobEntries = jobDetailEntries(e.jobDetails, lang);
  // See readableText() — a Russian job post is unreadable to a Thai helper too.
  const jobDesc = readableText(e.jobDescription, e.jobDescriptionEn, lang, e.jobDescriptionMy);

  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow flex flex-col sm:flex-row">
      {/* Photo slot — real photo if uploaded, else coloured initial.
          Same framing as the helper card: on mobile show the whole photo
          (object-contain) over a blurred fill so the face is never cropped
          out; on desktop fill the column (object-cover) for the full-bleed
          look. See HelperCard for the full rationale. */}
      <div className="relative bg-[#e6f5f3] flex-shrink-0 sm:w-56 aspect-square sm:aspect-auto flex items-center justify-center overflow-hidden">
        {e.photo ? (
          (!SUPABASE_IMAGE_OPTIMIZER_DISABLED && e.photo.includes('.supabase.co')) ? (
            <>
              <Image
                src={e.photo}
                alt=""
                aria-hidden="true"
                fill
                sizes="(max-width: 640px) 100vw, 224px"
                className="object-cover blur-lg scale-110"
              />
              <Image
                src={e.photo}
                alt={displayName}
                fill
                sizes="(max-width: 640px) 100vw, 224px"
                className="object-contain sm:object-cover sm:object-top"
              />
            </>
          ) : (
            <>
              {/* eslint-disable @next/next/no-img-element */}
              <img src={e.photo} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover blur-lg scale-110" loading="lazy" />
              <img src={e.photo} alt={displayName} className="absolute inset-0 w-full h-full object-contain sm:object-cover sm:object-top" loading="lazy" />
              {/* eslint-enable @next/next/no-img-element */}
            </>
          )
        ) : (
          <span className="text-6xl font-bold text-[#006a62]">{initial}</span>
        )}
      </div>

      {/* Body */}
      <div className="p-5 sm:p-6 flex flex-col flex-1 min-w-0 gap-3">
        <div>
          {/* Trust badges sit beside the name, not over the photo. On the
              photo they were white-on-white against a bright picture and
              simply did not register — and the label has to say what was
              checked ("Phone verified"), because "Phone" alone reads as
              "there is a phone number somewhere", which is not the claim.

              Each badge states a fact we checked, never a judgement about the
              person: we verify an email and a phone. We do not check identity
              documents, and no badge may imply we do.

              Wraps rather than shrinking the name — a long name plus two
              badges must not squeeze either at 400px. */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="text-xl font-bold text-gray-900 leading-tight">
              {displayName}
            </h3>
            {e.phoneVerified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-[#006a62]">
                📞 {t.card_phone_verified}
              </span>
            )}
            {e.lineVerified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#06C755]/10 px-2 py-0.5 text-[11px] font-bold text-[#06C755]">
                💬 {t.card_line_connected || 'LINE connected'}
              </span>
            )}
          </div>
          {e.lookingFor && (
            <div className="text-sm text-gray-700 mt-1 font-medium">
              {t.card_looking}: {formatLookingFor(e.lookingFor, lang)}
            </div>
          )}
          {e.city && (
            <div className="text-sm text-gray-500 mt-1">
              📍 {formatCity(e.city)}{e.area ? ` · ${lang === 'th' ? (e.areaTh || e.area) : e.area}` : ''}
            </div>
          )}
          {e.createdAt && (() => {
            const postedLabel = lang === 'th' ? 'ลงประกาศเมื่อ' : lang === 'my' ? "တင်ထားသည်" : 'Posted';
            // Only show "Updated" when it's genuinely later than "Posted"
            // (more than an hour apart) — every fresh signup has
            // updated_at ≈ created_at from the same INSERT, and showing
            // "Updated just now" right next to "Posted just now" is noise,
            // not a freshness signal.
            const updatedMs = e.updatedAt ? new Date(e.updatedAt).getTime() : 0;
            const createdMs = new Date(e.createdAt).getTime();
            const showUpdated = updatedMs && (updatedMs - createdMs) > 60 * 60 * 1000;
            const updatedLabel = lang === 'th' ? 'อัปเดตเมื่อ' : lang === 'my' ? "အပ်ဒိတ်လုပ်ထားသည်" : 'Updated';
            return (
              <div className="text-xs text-gray-400 mt-1">
                🕐 {postedLabel} {relativeTime(e.createdAt, lang)}
                {showUpdated && <> · {updatedLabel} {relativeTime(e.updatedAt, lang)}</>}
              </div>
            );
          })()}
          {e.startTiming && (
            <div className="inline-flex items-center gap-1 mt-2 px-2.5 py-1 rounded-full bg-[#fff4e5] text-[#A6612A] text-xs font-semibold">
              ⏱ {START_TIMING_LABELS[e.startTiming]?.[lang === 'th' ? 'th' : 'en'] || e.startTiming}
            </div>
          )}
        </div>

        {skillsLabel && (
          <div className="text-sm text-gray-600">
            <span className="text-gray-400">🛠 {t.card_tasks || 'Tasks'}:</span> {skillsLabel}
          </div>
        )}

        {jobEntries.length > 0 ? (
          // One block per job — a family looking for e.g. a nanny AND a
          // housekeeper reads as two distinct jobs, not one vague post.
          <div className="space-y-2 sm:min-h-[3.9rem]">
            {jobEntries.map((entry) => (
              <div key={entry.category} className="text-sm leading-relaxed line-clamp-2">
                <span className="font-semibold text-gray-800">
                  {entry.emoji} {entry.label}:
                </span>{' '}
                <span className="text-gray-600">{entry.text}</span>
              </div>
            ))}
          </div>
        ) : jobDesc ? (
          // Reserve a consistent height on desktop so cards — and therefore
          // the photo column — stay an even size (matches HelperCard).
          <p className="text-sm text-gray-600 leading-relaxed line-clamp-3 sm:min-h-[3.9rem]">
            {jobDesc}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-1.5 text-sm">
          {e.arrangementPreference && (
            <span className="px-2 py-1 rounded-md bg-gray-100 text-gray-700">
              🏡 {arrangementLabel(e.arrangementPreference)}
            </span>
          )}
          {durationLabel && (
            <span className="px-2 py-1 rounded-md bg-gray-100 text-gray-700">
              ⏳ {durationLabel}
            </span>
          )}
          {daysLabel && (
            <span className="px-2 py-1 rounded-md bg-gray-100 text-gray-700">
              📅 {daysLabel}
            </span>
          )}
          {timeLabel && (
            <span className="px-2 py-1 rounded-md bg-gray-100 text-gray-700">
              🕓 {timeLabel}
            </span>
          )}
          {childLabel && (
            <span className="px-2 py-1 rounded-md bg-gray-100 text-gray-700">
              👶 {childLabel}
            </span>
          )}
          {e.preferredAgeRange && (
            <span className="px-2 py-1 rounded-md bg-gray-100 text-gray-700">
              🎂 {e.preferredAgeRange}
            </span>
          )}
        </div>

        {/* CTA — a logged-in helper gets a real "message this family" action
            (starts the conversation, then lands in their dashboard). Everyone
            else gets the register-to-apply link. This avoids sending an
            already-registered helper back into the signup form. */}
        <div className="mt-auto pt-3 border-t border-gray-100">
          {viewerIsHelper ? (
            <button
              type="button"
              onClick={() => onApply(e.ref)}
              disabled={applying || !e.ref}
              className="block w-full text-center px-4 py-2.5 rounded-lg bg-[#006a62] text-white text-sm font-bold hover:bg-[#004d47] transition-colors disabled:opacity-60 disabled:cursor-wait"
            >
              {applying ? t.card_applying : `💬 ${t.card_message_family}`}
            </button>
          ) : (
            <>
              <div className="text-sm text-gray-500 text-center mb-2">
                🔒 {t.card_signin || 'Sign in to apply'}
              </div>
              <Link
                href="/register"
                className="block w-full text-center px-4 py-2.5 rounded-lg bg-[#006a62] text-white text-sm font-bold hover:bg-[#004d47] transition-colors"
              >
                {t.card_cta}
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function EmpBrowseSidebar({
  t,
  filterCity, setFilterCity,
  filterLooking, setFilterLooking,
  filterArea, setFilterArea,
  activeFilterCount, resetFilters,
  lookingForOptions,
}) {
  const selectStyle = {
    width: '100%', padding: '10px 12px', borderRadius: '10px',
    border: '1px solid #e5e7eb', fontSize: '14px',
    background: 'white', color: '#1a1a1a', cursor: 'pointer',
  };
  const inputStyle = {
    width: '100%', padding: '10px 12px', borderRadius: '10px',
    border: '1px solid #e5e7eb', fontSize: '14px',
    background: 'white', color: '#1a1a1a', fontFamily: 'inherit',
    boxSizing: 'border-box',
  };

  return (
    <div style={{
      background: 'white', borderRadius: '16px',
      border: '1px solid #e5e7eb', padding: '18px 18px 8px',
      boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
    }}>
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
            onClick={resetFilters}
            style={{
              background: 'none', border: 'none',
              color: '#006a62', fontSize: '12px', fontWeight: 700,
              cursor: 'pointer', padding: 0, textDecoration: 'underline',
            }}
          >
            {t.filter_reset}
          </button>
        )}
      </div>

      <FG label={t.filter_city_label}>
        <select value={filterCity} onChange={e => setFilterCity(e.target.value)} style={selectStyle}>
          <option value="">{t.filter_city}</option>
          {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </FG>

      {/* Area — the chosen city's areas; a search line when it has no list. */}
      <FG label={t.filter_area_label}>
        <AreaFilter
          city={filterCity}
          value={filterArea}
          onChange={setFilterArea}
          placeholder={t.filter_area_ph}
          selectStyle={selectStyle}
          inputStyle={inputStyle}
        />
      </FG>

      <FG label={t.filter_looking_label}>
        <select value={filterLooking} onChange={e => setFilterLooking(e.target.value)} style={selectStyle}>
          <option value="">{t.filter_looking_all}</option>
          {lookingForOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </FG>

    </div>
  );
}

function FG({ label, children }) {
  return (
    <div style={{ marginBottom: '16px' }}>
      <div style={{
        fontSize: '11px', fontWeight: 800, color: '#9ca3af',
        textTransform: 'uppercase', letterSpacing: '0.5px',
        marginBottom: '8px',
      }}>
        {label}
      </div>
      {children}
    </div>
  );
}

// Render the job list on the server so helpers see jobs immediately with no
// loading spinner (the page previously fetched client-side after mount).
// Mirrors the /api/employers query + card shape; the client skips its own
// fetch when this returns a non-empty list (see the useEffect above).
export async function getServerSideProps({ res }) {
  // Edge-cache the job list for 60s (this page is public, has no per-user
  // content, and is a Facebook-shortlink target = burst traffic). Cuts the
  // Supabase round-trip on repeated hits.
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  try {
    const { getServiceSupabase } = await import('@/lib/supabase');
    const { isPubliclyListable, hiddenForMissingJobText, hiddenForInactivity } = await import('@/lib/access');
    const supabase = getServiceSupabase();
    const { data, error } = await supabase
      .from('employer_accounts')
      .select(
        'employer_ref, first_name, last_name, city, area, area_slugs, ' +
        'looking_for, needed_skills, schedule_days, schedule_time, duration, ' +
        'child_age_groups, arrangement_preference, start_timing, preferred_age_range, ' +
        'job_description, job_description_en, job_description_my, job_details, photo_url, search_status, status, created_at, updated_at, ' +
        // Same trust signals helpers already publish on their cards
        // (pages/api/helpers.js). A helper deciding whether to answer a
        // stranger needs these more than a family does: every scam this
        // platform has had ran family -> helper.
        'last_login_at, phone_verified_at, line_linked_at'
      )
      .order('created_at', { ascending: false });
    if (error) throw error;

    const initialEmployers = (data || [])
      // Suspended families are dropped here as well as in /api/employers —
      // this SSR list is what a helper actually sees, the API is only the
      // client-side fallback, so filtering one without the other would leave
      // the hole open on the page itself.
      .filter((row) => row.search_status !== 'hidden'
        && isPubliclyListable(row)
        && !hiddenForMissingJobText(row)
        && !hiddenForInactivity(row))
      .map((row) => ({
        ref: row.employer_ref || null,
        firstName: row.first_name || '',
        lastName: row.last_name ? row.last_name.charAt(0) + '.' : '',
        city: row.city || '',
        ...areaFieldsLatin(row),
        lookingFor: row.looking_for || '',
        neededSkills: row.needed_skills || '',
        scheduleDays: row.schedule_days || '',
        scheduleTime: row.schedule_time || '',
        duration: row.duration || '',
        childAgeGroups: row.child_age_groups || '',
        jobDescription: row.job_description || '',
        jobDescriptionEn: row.job_description_en || '',
        jobDescriptionMy: row.job_description_my || '',
        jobDetails: row.job_details || null,
        photo: row.photo_url || '',
        arrangementPreference: row.arrangement_preference || null,
        startTiming: row.start_timing || null,
        preferredAgeRange: row.preferred_age_range || null,
        searchStatus: row.search_status || 'searching',
        source: 'account',
        createdAt: row.created_at || null,
        updatedAt: row.updated_at || null,
        lastActiveAt: row.last_login_at || null,
        // Booleans, never the number itself — the card is public and
        // unauthenticated. What a reader needs is "someone answered an SMS
        // at a real number", not the number.
        phoneVerified: !!row.phone_verified_at,
        lineVerified: !!row.line_linked_at,
      }));

    return { props: { initialEmployers } };
  } catch (err) {
    console.error('SSR employers-browse fetch failed:', err.message);
    // Non-fatal: fall back to the client-side fetch (initialEmployers = []).
    return { props: { initialEmployers: [] } };
  }
}
