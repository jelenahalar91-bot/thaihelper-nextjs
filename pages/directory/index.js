/**
 * /directory
 *
 * Public directory of immigration lawyers, visa agents, MOU agencies
 * and licensed staffing agencies. Filterable by city, type, specialty.
 *
 * Listings are fetched at build time via getStaticProps (ISR every
 * hour) so the page is instant; filters run client-side. The dataset
 * is small enough (<200 entries planned) that this is the right
 * tradeoff vs. a per-request server fetch.
 *
 * Tier ranking (featured > premium > free) is decided in the API
 * response order, not re-sorted here.
 */

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import SEOHead, { getBreadcrumbSchema } from '@/components/SEOHead';
import LangSwitcher from '@/components/LangSwitcher';
import { MobileMenu, ResourcesDropdown } from '@/components/MobileMenu';
import LegalDisclaimer from '@/components/LegalDisclaimer';
import { useLang } from '../_app';
import { getServiceSupabase } from '@/lib/supabase';
import { CITY_OPTIONS, formatCity } from '@/lib/constants/cities';
import { areaFieldsLatin, areasFor, locationMatches } from '@/lib/constants/areas';
import AreaFilter from '@/components/AreaFilter';
import {
  DIRECTORY_TYPES,
  SPECIALTIES,
  groupedSpecialties,
  DIRECTORY_LANGUAGES,
  NATIONALITIES_PLACED,
  formatDirectoryType,
  formatCsvList,
} from '@/lib/constants/directory';
import {
  normalizePricing,
  pricingSummary,
  cheapestPackage,
  formatPackagePrice,
  paymentFlowShort,
  maxReplacementDays,
} from '@/lib/directory-pricing';

const T = {
  en: {
    page_title: 'Agencies, Companies & Visa Experts in Thailand – ThaiHelper',
    meta_desc: 'Staffing agencies, cleaning and nanny companies, immigration lawyers, visa and MOU agents and training providers across Thailand — all in one directory for families hiring household help.',
    nav_employers: 'For Families',
    nav_helpers: 'For Helpers',
    nav_blog: 'Blog',
    nav_login: 'Login',
    nav_cta: 'Register – Free',
    nav_resources: 'Resources',
    nav_browse_helpers: 'Browse Helpers',
    nav_wizard: 'Work Permit Wizard',
    nav_employers_link: 'For Families',
    nav_about: 'About',
    nav_faq: 'FAQ',

    hero_eyebrow: 'Expert Directory',
    // Per-tab hero copy. The default ('all') is also the SEO title users land
    // on; tab-specific copy makes the page feel responsive to the filter.
    hero_h1_all:                 'Everything you need to hire household help in Thailand',
    hero_sub_all:                '',
    hero_h1_agency:              'Find a domestic helper agency near you',
    hero_sub_agency:             'Staffing agencies that place nannies, housekeepers, caregivers and drivers with families across Thailand. Curated shortlist, you choose.',
    hero_h1_service_company:     'Find a cleaning, nanny or driver company near you',
    hero_sub_service_company:    'Local companies that send their own teams of cleaners, nannies or drivers to your home on a recurring schedule — staff stay employed by the company.',
    hero_h1_lawyer:              'Find an immigration lawyer in Thailand',
    hero_sub_lawyer:             'Specialists in work permits, visas, Thai labour law and dispute resolution.',
    hero_h1_visa_agent:          'Find a visa agent near you',
    hero_sub_visa_agent:         'Tourist, retirement, education and long-stay visa specialists across Thailand.',
    hero_h1_mou_agency:          'Find an MOU agency in Thailand',
    hero_sub_mou_agency:         'Foreign-worker paperwork done right: CI (nationality verification), PJ passports, MOU process and work-permit renewals for Myanmar, Lao and Cambodian staff.',
    hero_h1_training:            'Domestic helper training and classes near you',
    hero_sub_training:           'Childcare courses, first-aid certification, Thai language, English for helpers and household-management classes. Coming soon — we\'re inviting providers now.',
    hero_h1_partner:             'Useful services for domestic helpers near you',
    hero_sub_partner:            'Health insurance, payroll administration, salary-transfer services and transport partners that support household-staff arrangements. Coming soon.',
    hero_h1_association:         'Domestic helper associations and NGOs in Thailand',
    hero_sub_association:        'Embassies, expat networks, worker-rights NGOs and community support groups for household staff across Thailand. Coming soon.',

    tab_all: 'All',
    tab_all_desc: 'Browse everything',
    tab_agency_desc: 'Nanny, housekeeper, driver placements',
    tab_service_company_desc: 'Cleaning, nanny & driver companies',
    tab_lawyer_desc: 'Work permits, visas, labour law',
    tab_visa_agent_desc: 'Tourist, retirement & long-stay visas',
    tab_mou_agency_desc: 'Foreign-worker paperwork (CI, PJ, MOU)',
    tab_training_desc: 'Helper courses, first aid, languages',
    tab_partner_desc: 'Insurance, payroll, transport',
    tab_association_desc: 'Embassies, expat networks, NGOs',
    tab_coming_soon: 'Coming soon',
    pricing_compare_title: 'Agency fees at a glance',
    pricing_compare_sub: 'As published on each agency’s own website. Open a listing for the full packages and the date we checked.',
    pricing_col_agency: 'Agency',
    // Same table, service-company tab: these are cleaning and nanny companies,
    // not agencies, and calling them agencies misstates what a family is buying.
    pricing_compare_title_company: 'Company rates at a glance',
    pricing_compare_sub_company: 'As published on each company’s own website. Open a listing for the full price list and the date we checked.',
    pricing_col_company: 'Company',
    pricing_col_cities: 'Cities',
    pricing_col_fee: 'Fee from',
    pricing_col_pays: 'Who you pay',
    pricing_col_guarantee: 'Replacement',
    pricing_days: '{n} days',
    pricing_compare_more: 'more packages',

    filter_title: 'Filters',
    filter_city: 'All cities',
    filter_type: 'All types',
    filter_specialty: 'All specialties',
    filter_reset: 'Reset',

    no_results: 'No experts match these filters yet. Try fewer filters, or check back soon — we add new listings every week.',
    n_results_one: '1 expert found',
    n_results_other: '{n} experts found',

    badge_featured: 'Featured',
    badge_premium: 'Premium',
    badge_unverified: 'Unverified',
    badge_verified: 'Verified',

    label_specialties: 'Specialties',
    label_languages: 'Languages',
    label_serves: 'Also serves',

    cta_website: 'Visit website',
    cta_phone: 'Call',
    cta_email: 'Email',
    cta_view_details: 'View details →',

    listing_disclaimer: 'Listing provided for informational purposes. ThaiHelper does not endorse this provider.',

    footer_about: 'About', footer_faq: 'FAQ', footer_privacy: 'Privacy', footer_terms: 'Terms',
    footer_login: 'Company login',
    footer_desc: 'ThaiHelper connects families and expats in Thailand with trusted household staff.',
    footer_list_cta: 'Become a partner →',
    partner_cta_eyebrow: 'For agencies, companies & service providers',
    partner_cta_title: 'Run an agency or service company?',
    partner_cta_sub: 'Get your company listed in this directory — free while we grow. Reach families across Thailand who are looking for professional help.',
    partner_cta_btn: 'Become a partner →',
  },
  th: {
    page_title: 'บริษัทจัดหางาน บริษัทบริการ และผู้เชี่ยวชาญวีซ่าในประเทศไทย – ThaiHelper',
    meta_desc: 'รวมบริษัทจัดหางาน บริษัททำความสะอาดและพี่เลี้ยงเด็ก ทนายความตรวจคนเข้าเมือง ตัวแทนวีซ่าและ MOU และผู้ให้บริการฝึกอบรมทั่วประเทศไทย ไว้ในที่เดียว สำหรับครอบครัวที่กำลังมองหาแม่บ้าน',
    nav_employers: 'สำหรับครอบครัว',
    nav_helpers: 'สำหรับผู้ช่วย',
    nav_blog: 'บล็อก',
    nav_login: 'เข้าสู่ระบบ',
    nav_cta: 'สมัคร – ฟรี',
    nav_resources: 'แหล่งข้อมูล',
    nav_browse_helpers: 'ดูผู้ช่วย',
    nav_wizard: 'ตัวช่วยใบอนุญาตทำงาน',
    nav_employers_link: 'สำหรับครอบครัว',
    nav_about: 'เกี่ยวกับเรา',
    nav_faq: 'คำถามที่พบบ่อย',

    hero_eyebrow: 'รายชื่อผู้เชี่ยวชาญ',
    hero_h1_all:                 'ทุกสิ่งที่คุณต้องการเพื่อจ้างแม่บ้านในประเทศไทย',
    hero_sub_all:                '',
    hero_h1_agency:              'ค้นหาบริษัทจัดหาแม่บ้านใกล้คุณ',
    hero_sub_agency:             'บริษัทจัดหางานที่จัดส่งพี่เลี้ยงเด็ก แม่บ้าน ผู้ดูแล และคนขับรถให้กับครอบครัวทั่วประเทศไทย รายชื่อคัดสรร คุณเป็นผู้เลือก',
    hero_h1_service_company:     'ค้นหาบริษัททำความสะอาด พี่เลี้ยง หรือคนขับรถใกล้คุณ',
    hero_sub_service_company:    'บริษัทท้องถิ่นที่ส่งทีมพนักงานทำความสะอาด พี่เลี้ยง หรือคนขับรถมาที่บ้านคุณตามตารางประจำ — พนักงานเป็นลูกจ้างของบริษัท',
    hero_h1_lawyer:              'ค้นหาทนายความตรวจคนเข้าเมืองในประเทศไทย',
    hero_sub_lawyer:             'ผู้เชี่ยวชาญด้านใบอนุญาตทำงาน วีซ่า กฎหมายแรงงานไทย และการแก้ไขข้อพิพาท',
    hero_h1_visa_agent:          'ค้นหาตัวแทนวีซ่าใกล้คุณ',
    hero_sub_visa_agent:         'ผู้เชี่ยวชาญด้านวีซ่าท่องเที่ยว เกษียณ การศึกษา และระยะยาว ทั่วประเทศไทย',
    hero_h1_mou_agency:          'ค้นหาหน่วยงาน MOU ในประเทศไทย',
    hero_sub_mou_agency:         'งานเอกสารแรงงานต่างด้าวอย่างถูกต้อง: CI (พิสูจน์สัญชาติ) PJ พาสปอร์ต กระบวนการ MOU และต่อใบอนุญาตทำงานสำหรับคนงานจากเมียนมา ลาว และกัมพูชา',
    hero_h1_training:            'หลักสูตรและการฝึกอบรมแม่บ้านใกล้คุณ',
    hero_sub_training:           'หลักสูตรดูแลเด็ก ใบรับรองปฐมพยาบาล ภาษาไทย ภาษาอังกฤษสำหรับแม่บ้าน และการจัดการบ้าน เร็วๆ นี้ — เรากำลังเชิญผู้ให้บริการ',
    hero_h1_partner:             'บริการที่เป็นประโยชน์สำหรับแม่บ้านใกล้คุณ',
    hero_sub_partner:            'ประกันสุขภาพ การจัดการเงินเดือน การโอนเงินเดือน และการขนส่งที่รองรับการจัดการแม่บ้าน เร็วๆ นี้',
    hero_h1_association:         'สมาคมและ NGO สำหรับแม่บ้านในประเทศไทย',
    hero_sub_association:        'สถานทูต เครือข่ายชาวต่างชาติ NGO ด้านสิทธิแรงงาน และกลุ่มสนับสนุนชุมชนสำหรับแม่บ้านทั่วประเทศไทย เร็วๆ นี้',

    tab_all: 'ทั้งหมด',
    tab_all_desc: 'ดูทั้งหมด',
    tab_agency_desc: 'จัดส่งพี่เลี้ยง แม่บ้าน คนขับรถ',
    tab_service_company_desc: 'บริษัททำความสะอาด พี่เลี้ยง คนขับรถ',
    tab_lawyer_desc: 'ใบอนุญาตทำงาน วีซ่า กฎหมายแรงงาน',
    tab_visa_agent_desc: 'วีซ่าท่องเที่ยว เกษียณ และระยะยาว',
    tab_mou_agency_desc: 'เอกสารแรงงานต่างด้าว (CI, PJ, MOU)',
    tab_training_desc: 'หลักสูตรแม่บ้าน ปฐมพยาบาล ภาษา',
    tab_partner_desc: 'ประกัน เงินเดือน การขนส่ง',
    tab_association_desc: 'สถานทูต เครือข่ายชาวต่างชาติ NGO',
    tab_coming_soon: 'เร็วๆ นี้',
    pricing_compare_title: 'เปรียบเทียบค่าบริการเอเจนซี่',
    pricing_compare_sub: 'ตามที่แต่ละเอเจนซี่ประกาศบนเว็บไซต์ของตน เปิดรายการเพื่อดูแพ็กเกจทั้งหมดและวันที่เราตรวจสอบ',
    pricing_col_agency: 'เอเจนซี่',
    pricing_compare_title_company: 'เปรียบเทียบค่าบริการบริษัท',
    pricing_compare_sub_company: 'ตามที่แต่ละบริษัทประกาศบนเว็บไซต์ของตน เปิดรายการเพื่อดูราคาทั้งหมดและวันที่เราตรวจสอบ',
    pricing_col_company: 'บริษัท',
    pricing_col_cities: 'เมือง',
    pricing_col_fee: 'ค่าบริการเริ่ม',
    pricing_col_pays: 'คุณจ่ายให้ใคร',
    pricing_col_guarantee: 'เปลี่ยนคน',
    pricing_days: '{n} วัน',
    pricing_compare_more: 'แพ็กเกจเพิ่มเติม',

    filter_title: 'ตัวกรอง',
    filter_city: 'ทุกเมือง',
    filter_type: 'ทุกประเภท',
    filter_specialty: 'ความเชี่ยวชาญทั้งหมด',
    filter_reset: 'รีเซ็ต',

    no_results: 'ไม่พบผู้เชี่ยวชาญที่ตรงกับตัวกรองเหล่านี้ ลองใช้ตัวกรองน้อยลง หรือกลับมาดูใหม่เร็วๆ นี้',
    n_results_one: 'พบผู้เชี่ยวชาญ 1 ราย',
    n_results_other: 'พบผู้เชี่ยวชาญ {n} ราย',

    badge_featured: 'แนะนำ',
    badge_premium: 'พรีเมียม',
    badge_unverified: 'ยังไม่ได้ยืนยัน',
    badge_verified: 'ยืนยันแล้ว',

    label_specialties: 'ความเชี่ยวชาญ',
    label_languages: 'ภาษา',
    label_serves: 'ให้บริการเพิ่มเติม',

    cta_website: 'เยี่ยมชมเว็บไซต์',
    cta_phone: 'โทร',
    cta_email: 'อีเมล',
    cta_view_details: 'ดูรายละเอียด →',

    listing_disclaimer: 'รายชื่อจัดทำเพื่อเป็นข้อมูลเท่านั้น ThaiHelper ไม่ได้รับรองผู้ให้บริการรายนี้',

    footer_about: 'เกี่ยวกับเรา', footer_faq: 'คำถามที่พบบ่อย', footer_privacy: 'ความเป็นส่วนตัว', footer_terms: 'ข้อกำหนด',
    footer_login: 'เข้าสู่ระบบบริษัท',
    footer_desc: 'ThaiHelper เชื่อมโยงครอบครัวและชาวต่างชาติในประเทศไทยกับพนักงานในบ้านที่ไว้ใจได้',
    footer_list_cta: 'เป็นพันธมิตรกับเรา →',
    partner_cta_eyebrow: 'สำหรับบริษัทจัดหางาน บริษัทบริการ และผู้ให้บริการ',
    partner_cta_title: 'เปิดบริษัทจัดหางานหรือบริษัทบริการ?',
    partner_cta_sub: 'ลงรายชื่อบริษัทของคุณในไดเรกทอรีนี้ — ฟรีในช่วงที่เรากำลังเติบโต เข้าถึงครอบครัวทั่วประเทศไทยที่กำลังมองหาความช่วยเหลือมืออาชีพ',
    partner_cta_btn: 'เป็นพันธมิตรกับเรา →',
  },
  my: {
    page_title: "ထိုင်းနိုင်ငံရှိ အေဂျင်စီများ၊ ကုမ္ပဏီများနှင့် ဗီဇာကျွမ်းကျင်သူများ – ThaiHelper",
    meta_desc: "ထိုင်းနိုင်ငံတစ်ဝှမ်းရှိ ဝန်ထမ်းအေဂျင်စီများ၊ သန့်ရှင်းရေးနှင့် ကလေးထိန်းကုမ္ပဏီများ၊ လူဝင်မှုကြီးကြပ်ရေးရှေ့နေများ၊ ဗီဇာနှင့် MOU အေးဂျင့်များနှင့် လေ့ကျင့်ရေးပံ့ပိုးပေးသူများ — အိမ်အကူငှားရမ်းနေသော မိသားစုများအတွက် အားလုံးလမ်းညွှန်တစ်ခုတည်းတွင် ပါဝင်သည်။",
    nav_employers: "မိသားစုများအတွက်",
    nav_helpers: "အကူအညီပေးသူများအတွက်",
    nav_blog: "ဘလော့ဂ်",
    nav_login: "လော့ဂ်အင်",
    nav_cta: "မှတ်ပုံတင်ပါ - အခမဲ့",
    nav_resources: "အရင်းအမြစ်များ",
    nav_browse_helpers: "အကူအညီပေးသူများကို ကြည့်ရှုပါ",
    nav_wizard: "အလုပ်လုပ်ခွင့်ပါမစ် ဝီဇတ်",
    nav_employers_link: "မိသားစုများအတွက်",
    nav_about: "အကြောင်း",
    nav_faq: "အမြဲမေးလေ့ရှိသောမေးခွန်းများ",

    hero_eyebrow: "ကျွမ်းကျင်သူလမ်းညွှန်",
    // Per-tab hero copy. The default ('all') is also the SEO title users land
    // on; tab-specific copy makes the page feel responsive to the filter.
    hero_h1_all:                 "ထိုင်းနိုင်ငံမှာ အိမ်အကူငှားရမ်းဖို့ လိုအပ်တာအားလုံး",
    hero_sub_all:                '',
    hero_h1_agency:              "သင့်အနီးရှိ အိမ်အကူအေဂျင်စီတစ်ခုကို ရှာဖွေပါ",
    hero_sub_agency:             "ထိုင်းနိုင်ငံတစ်ဝှမ်းရှိ မိသားစုများနှင့်အတူ ကလေးထိန်းများ၊ အိမ်အကူများ၊ ပြုစုစောင့်ရှောက်သူများနှင့် ယာဉ်မောင်းများကို ခန့်အပ်ပေးသည့် ဝန်ထမ်းအေဂျင်စီများ။ ရွေးချယ်ထားသော ရွေးချယ်မှုစာရင်းကို သင်ရွေးချယ်ပါ။",
    hero_h1_service_company:     "သင့်အနီးရှိ သန့်ရှင်းရေး၊ အိမ်အကူ သို့မဟုတ် ယာဉ်မောင်းကုမ္ပဏီကို ရှာပါ",
    hero_sub_service_company:    "၎င်းတို့၏ကိုယ်ပိုင်သန့်ရှင်းရေးဝန်ထမ်းများ၊ အိမ်အကူများ သို့မဟုတ် ယာဉ်မောင်းများအဖွဲ့ကို သင့်အိမ်သို့ ပုံမှန်အချိန်ဇယားဖြင့် စေလွှတ်သည့် ဒေသခံကုမ္ပဏီများသည် ဝန်ထမ်းများကို ကုမ္ပဏီတွင် ဆက်လက်ခန့်အပ်ထားသည်။",
    hero_h1_lawyer:              "ထိုင်းနိုင်ငံမှာ လူဝင်မှုကြီးကြပ်ရေး ရှေ့နေတစ်ယောက် ရှာပါ",
    hero_sub_lawyer:             "အလုပ်လုပ်ခွင့်ပါမစ်၊ ဗီဇာ၊ ထိုင်းအလုပ်သမားဥပဒေနှင့် အငြင်းပွားမှုဖြေရှင်းရေးတို့တွင် အထူးကျွမ်းကျင်သူများ။",
    hero_h1_visa_agent:          "သင့်အနီးရှိ ဗီဇာအေးဂျင့်ကို ရှာပါ",
    hero_sub_visa_agent:         "ထိုင်းနိုင်ငံတစ်ဝှမ်းရှိ ခရီးသွား၊ ပင်စင်ယူခြင်း၊ ပညာရေးနှင့် ရေရှည်နေထိုင်ခွင့်ဗီဇာဆိုင်ရာ ကျွမ်းကျင်သူများ။",
    hero_h1_mou_agency:          "ထိုင်းနိုင်ငံရှိ MOU အေဂျင်စီတစ်ခုကို ရှာဖွေပါ",
    hero_sub_mou_agency:         "နိုင်ငံခြားသားအလုပ်သမားများ၏ စာရွက်စာတမ်းများကို မှန်ကန်စွာပြုလုပ်ခြင်း- CI (နိုင်ငံသားစိစစ်ရေး)၊ PJ နိုင်ငံကူးလက်မှတ်များ၊ MOU လုပ်ငန်းစဉ်နှင့် မြန်မာ၊ လာအိုနှင့် ကမ္ဘောဒီးယားဝန်ထမ်းများအတွက် အလုပ်လုပ်ခွင့်သက်တမ်းတိုးခြင်း။",
    hero_h1_training:            "သင့်အနီးရှိ အိမ်အကူသင်တန်းနှင့် သင်တန်းများ",
    hero_sub_training:           "ကလေးထိန်းသင်တန်းများ၊ အရေးပေါ်သူနာပြုသင်တန်းလက်မှတ်၊ ထိုင်းဘာသာစကား၊ အိမ်အကူများအတွက် အင်္ဂလိပ်ဘာသာစကားနှင့် အိမ်ထောင်စုစီမံခန့်ခွဲမှုသင်တန်းများ။ မကြာမီလာမည် - ယခု ဝန်ဆောင်မှုပေးသူများကို ဖိတ်ခေါ်နေပါသည်။",
    hero_h1_partner:             "သင့်အနီးရှိ အိမ်အကူများအတွက် အသုံးဝင်သော ဝန်ဆောင်မှုများ",
    hero_sub_partner:            "ကျန်းမာရေးအာမခံ၊ လစာစီမံခန့်ခွဲမှု၊ လစာလွှဲပြောင်းဝန်ဆောင်မှုများနှင့် အိမ်ထောင်စု-ဝန်ထမ်းအစီအစဉ်များကို ပံ့ပိုးပေးသည့် သယ်ယူပို့ဆောင်ရေးမိတ်ဖက်များ။ မကြာမီလာမည်။",
    hero_h1_association:         "ထိုင်းနိုင်ငံရှိ အိမ်အကူအသင်းများနှင့် အစိုးရမဟုတ်သောအဖွဲ့အစည်းများ",
    hero_sub_association:        "ထိုင်းနိုင်ငံတစ်ဝှမ်းရှိ အိမ်ထောင်စုဝန်ထမ်းများအတွက် သံရုံးများ၊ နိုင်ငံခြားသားကွန်ရက်များ၊ အလုပ်သမားအခွင့်အရေးဆိုင်ရာ အစိုးရမဟုတ်သောအဖွဲ့အစည်းများနှင့် ရပ်ရွာပံ့ပိုးကူညီရေးအဖွဲ့များ။ မကြာမီလာမည်။",

    tab_all: "အားလုံး",
    tab_all_desc: "အရာအားလုံးကို ကြည့်ရှုပါ",
    tab_agency_desc: "ကလေးထိန်း၊ အိမ်အကူ၊ ယာဉ်မောင်းနေရာချထားမှု",
    tab_service_company_desc: "သန့်ရှင်းရေး၊ အိမ်အကူနှင့် ယာဉ်မောင်းကုမ္ပဏီများ",
    tab_lawyer_desc: "အလုပ်လုပ်ခွင့်ပါမစ်၊ ဗီဇာ၊ အလုပ်သမားဥပဒေ",
    tab_visa_agent_desc: "ခရီးသွားဗီဇာ၊ ပင်စင်နှင့် ရေရှည်နေထိုင်ခွင့်ဗီဇာများ",
    tab_mou_agency_desc: "နိုင်ငံခြားသားအလုပ်သမားစာရွက်စာတမ်း (CI၊ PJ၊ MOU)",
    tab_training_desc: "အကူအညီပေးသင်တန်းများ၊ အရေးပေါ်ကုသမှု၊ ဘာသာစကားများ",
    tab_partner_desc: "အာမခံ၊ လစာ၊ သယ်ယူပို့ဆောင်ရေး",
    tab_association_desc: "သံရုံးများ၊ နိုင်ငံခြားသားကွန်ရက်များ၊ အစိုးရမဟုတ်သောအဖွဲ့အစည်းများ",
    tab_coming_soon: "မကြာမီလာမည်",
    pricing_compare_title: "အေဂျင်စီကြေးများကို တစ်ချက်ကြည့်လိုက်ရုံဖြင့်",
    pricing_compare_sub: "အေဂျင်စီတစ်ခုချင်းစီ၏ ဝက်ဘ်ဆိုက်တွင် ဖော်ပြထားသည့်အတိုင်း။ ပက်ကေ့ဂျ်အပြည့်အစုံနှင့် ကျွန်ုပ်တို့စစ်ဆေးခဲ့သည့်ရက်စွဲအတွက် စာရင်းတစ်ခုဖွင့်ပါ။",
    pricing_col_agency: "အေဂျင်စီ",
    // Same table, service-company tab: these are cleaning and nanny companies,
    // not agencies, and calling them agencies misstates what a family is buying.
    pricing_compare_title_company: "ကုမ္ပဏီနှုန်းထားများကို တစ်ချက်ကြည့်လိုက်ရုံဖြင့်",
    pricing_compare_sub_company: "ကုမ္ပဏီတစ်ခုချင်းစီ၏ ဝက်ဘ်ဆိုက်တွင် ဖော်ပြထားသည့်အတိုင်း။ ဈေးနှုန်းစာရင်းအပြည့်အစုံနှင့် ကျွန်ုပ်တို့စစ်ဆေးခဲ့သည့်ရက်စွဲအတွက် စာရင်းတစ်ခုကို ဖွင့်ပါ။",
    pricing_col_company: "ကုမ္ပဏီ",
    pricing_col_cities: "မြို့များ",
    pricing_col_fee: "အခကြေးငွေမှ",
    pricing_col_pays: "မင်း ဘယ်သူ့ကို ငွေပေးချေလဲ",
    pricing_col_guarantee: "အစားထိုးခြင်း",
    pricing_days: "ရက်ပေါင်း {n} ရက်",
    pricing_compare_more: "နောက်ထပ်ပက်ကေ့ဂျ်များ",

    filter_title: "စစ်ထုတ်ကိရိယာများ",
    filter_city: "မြို့အားလုံး",
    filter_type: "အမျိုးအစားအားလုံး",
    filter_specialty: "အထူးပြုချက်အားလုံး",
    filter_reset: "ပြန်လည်သတ်မှတ်ပါ",

    no_results: "ဤစစ်ထုတ်မှုများနှင့် ကိုက်ညီသော ကျွမ်းကျင်သူများ မရှိသေးပါ။ စစ်ထုတ်မှု အနည်းငယ်သာ စမ်းကြည့်ပါ သို့မဟုတ် မကြာမီ ပြန်လည်စစ်ဆေးပါ — ကျွန်ုပ်တို့သည် စာရင်းအသစ်များကို အပတ်စဉ် ထည့်သွင်းပေးပါသည်။",
    n_results_one: "ကျွမ်းကျင်သူ ၁ ဦး တွေ့ရှိ",
    n_results_other: "{n} ကျွမ်းကျင်သူများ တွေ့ရှိ",

    badge_featured: "အထူးဖော်ပြထားသည်",
    badge_premium: "ပရီမီယံ",
    badge_unverified: "အတည်မပြုရသေးပါ",
    badge_verified: "အတည်ပြုပြီး",

    label_specialties: "အထူးပြုဘာသာရပ်များ",
    label_languages: "ဘာသာစကားများ",
    label_serves: "လည်း ဝန်ဆောင်မှုပေးပါတယ်",

    cta_website: "ဝက်ဘ်ဆိုက်သို့ ဝင်ရောက်ကြည့်ရှုပါ",
    cta_phone: "ဖုန်းခေါ်ဆိုပါ",
    cta_email: "အီးမေးလ်",
    cta_view_details: "အသေးစိတ်ကြည့်ရန် →",

    listing_disclaimer: "သတင်းအချက်အလက် ရည်ရွယ်ချက်အတွက်သာ စာရင်းပေးထားပါသည်။ ThaiHelper သည် ဤဝန်ဆောင်မှုပေးသူကို ထောက်ခံခြင်း မရှိပါ။",

    footer_about: "အကြောင်း", footer_faq: "အမြဲမေးလေ့ရှိသောမေးခွန်းများ", footer_privacy: "ကိုယ်ရေးကိုယ်တာ", footer_terms: "စည်းကမ်းချက်များ",
    footer_login: "ကုမ္ပဏီဝင်ရောက်ခြင်း",
    footer_desc: "ThaiHelper သည် ထိုင်းနိုင်ငံရှိ မိသားစုများနှင့် နိုင်ငံခြားသားများကို ယုံကြည်စိတ်ချရသော အိမ်ထောင်စုဝန်ထမ်းများနှင့် ချိတ်ဆက်ပေးသည်။",
    footer_list_cta: "မိတ်ဖက်တစ်ဦးဖြစ်လာပါ →",
    partner_cta_eyebrow: "အေဂျင်စီများ၊ ကုမ္ပဏီများနှင့် ဝန်ဆောင်မှုပေးသူများအတွက်",
    partner_cta_title: "အေဂျင်စီ ဒါမှမဟုတ် ဝန်ဆောင်မှုကုမ္ပဏီတစ်ခုကို ဦးစီးလုပ်ကိုင်ပါသလား။",
    partner_cta_sub: "ကျွန်ုပ်တို့ကြီးထွားလာနေချိန်မှာ သင့်ကုမ္ပဏီကို ဒီလမ်းညွှန်မှာ အခမဲ့စာရင်းသွင်းလိုက်ပါ။ ထိုင်းနိုင်ငံတစ်ဝှမ်းက ပရော်ဖက်ရှင်နယ်အကူအညီကို ရှာဖွေနေတဲ့ မိသားစုတွေဆီ ရောက်ရှိလိုက်ပါ။",
    partner_cta_btn: "မိတ်ဖက်တစ်ဦးဖြစ်လာပါ →",
  },
};

const TIER_RANK = { featured: 3, premium: 2, free: 1 };

// Map a snake_case row to the camelCase shape pages expect. Mirrors
// toPublicListing in /api/directory.js — duplicated rather than imported
// because Next.js getStaticProps can't pull from API routes cleanly at
// build time (would create a recursive call to ourselves).
function toPublicListing(row) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    nameTh: row.name_th || '',
    type: row.type,
    city: row.city,
    citiesServed: row.cities_served || '',
    // area / areaTh: the finished line; areaSlugs: what the area filter reads.
    ...areaFieldsLatin({ city: row.city, area_slugs: row.area_slugs, area: row.area_other }),
    address: row.address || '',
    phone: row.phone || '',
    email: row.email || '',
    website: row.website || '',
    whatsapp: row.whatsapp || '',
    lineId: row.line_id || '',
    googleMapsUrl: row.google_maps_url || '',
    description: row.description || '',
    descriptionTh: row.description_th || '',
    specialties: row.specialties || '',
    languagesSpoken: row.languages_spoken || '',
    nationalitiesPlaced: row.nationalities_placed || '',
    licenseNumber: row.license_number || '',
    openingHours: row.opening_hours || '',
    logoUrl: row.logo_url || '',
    tier: row.tier || 'free',
    verified: row.verified === true,
    // Agency fees as published on their own site — see lib/directory-pricing.js.
    pricing: normalizePricing(row.pricing),
    paymentFlow: row.payment_flow || '',
    pricingUrl: row.pricing_url || '',
    pricingCheckedAt: row.pricing_checked_at || '',
    pricingNote: row.pricing_note || '',
    pricingNoteTh: row.pricing_note_th || '',
  };
}

export async function getStaticProps() {
  try {
    const supabase = getServiceSupabase();
    const { data, error } = await supabase
      .from('directory_listings')
      .select('*')
      .eq('status', 'active');

    if (error) {
      console.error('Directory SSG fetch error:', error);
      return { props: { initialListings: [] }, revalidate: 60 };
    }

    const listings = (data || [])
      .map(toPublicListing)
      .sort((a, b) => {
        const t = (TIER_RANK[b.tier] || 0) - (TIER_RANK[a.tier] || 0);
        if (t !== 0) return t;
        return a.name.localeCompare(b.name);
      });

    return {
      props: { initialListings: listings },
      // Revalidate hourly — directory data changes rarely.
      revalidate: 3600,
    };
  } catch (err) {
    console.error('Directory SSG threw:', err);
    return { props: { initialListings: [] }, revalidate: 60 };
  }
}

const VALID_SOURCES = ['wizard', 'direct', 'hire_page', 'search', 'internal', 'email'];

function trackClick(listingId, ctaName, source) {
  // Fire-and-forget. We don't await so the user's click feels instant.
  fetch(`/api/directory/${listingId}/click`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cta: ctaName, source: source || 'direct' }),
  }).catch(() => {});
}

export default function DirectoryIndex({ initialListings = [] }) {
  const { lang } = useLang();
  const t = T[lang] || T.en;
  const router = useRouter();

  const [filterCity, setFilterCity] = useState('');
  const [filterArea, setFilterArea] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterSpecialty, setFilterSpecialty] = useState('');
  const [clickSource, setClickSource] = useState('direct');

  // Pre-fill city and source from query params so the wizard's CTAs deep-link.
  useEffect(() => {
    if (!router.isReady) return;
    const raw = router.query.city;
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (value && CITY_OPTIONS.some(c => c.slug === value)) {
      setFilterCity(value);
    }
    const src = Array.isArray(router.query.source) ? router.query.source[0] : router.query.source;
    if (src && VALID_SOURCES.includes(src)) setClickSource(src);
  }, [router.isReady, router.query.city, router.query.source]);

  const filtered = useMemo(() => {
    return initialListings.filter(l => {
      if (filterCity) {
        // A company's areas belong to its main city. One that is listed here
        // because it ALSO serves this city has named no area in it, so it
        // passes any area filter. Otherwise the shared rule applies: no area
        // named = the whole city, and "Prachuap Khiri Khan → Hua Hin" is
        // found under Hua Hin (lib/constants/areas.js).
        const served = (l.citiesServed || '').toLowerCase().split(',').map(s => s.trim());
        if (!served.includes(filterCity) && !locationMatches(l, { city: filterCity, area: filterArea })) {
          return false;
        }
      }
      if (filterType && l.type !== filterType) return false;
      if (filterSpecialty) {
        const have = (l.specialties || '').toLowerCase().split(',').map(s => s.trim());
        if (!have.includes(filterSpecialty)) return false;
      }
      return true;
    });
  }, [initialListings, filterCity, filterArea, filterType, filterSpecialty]);

  // Fee comparison rows: the listings of the active provider tab that
  // publish prices. Agencies (you employ the helper) and service companies
  // (they employ the helper) are compared within their own tab only — the
  // two models are not the same product.
  const pricedAgencies = useMemo(
    () => filtered.filter(l => l.type === filterType && l.pricing && l.pricing.length > 0),
    [filtered, filterType]
  );

  const resetFilters = () => {
    setFilterCity(''); setFilterArea(''); setFilterType(''); setFilterSpecialty('');
  };

  const resultLabel = filtered.length === 1
    ? t.n_results_one
    : t.n_results_other.replace('{n}', String(filtered.length));

  return (
    <>
      <SEOHead
        title={t.page_title}
        description={t.meta_desc}
        path="/directory"
        lang={lang}
        jsonLd={getBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Expert Directory', path: '/directory' },
        ])}
      />

      <div className={`min-h-screen bg-background text-on-background font-sans ${lang === 'th' ? 'lang-th' : ''}`}>
        {/* Audience switch */}
        <div className="fixed top-0 left-0 w-full bg-[#001b3d] text-white z-[60]">
          <div className="max-w-7xl mx-auto px-4 md:px-6 py-2 md:py-2.5 flex justify-center md:justify-end items-center gap-5 md:gap-7 text-xs md:text-sm">
            <Link href="/employers" className="font-semibold hover:text-gold transition-colors whitespace-nowrap">
              {t.nav_employers} →
            </Link>
            <Link href="/helpers" className="font-semibold hover:text-gold transition-colors whitespace-nowrap">
              {t.nav_helpers} →
            </Link>
          </div>
        </div>

        <nav className="fixed top-9 md:top-11 left-0 w-full flex justify-between items-center px-4 md:px-6 py-3 md:py-4 bg-white/90 backdrop-blur-md z-50 shadow-sm">
          <Link href="/" className="text-xl md:text-2xl font-bold font-headline">
            <span>Thai</span><span style={{ color: '#006a62' }}>Helper</span>
          </Link>
          {(() => {
            const navItems = [
              { href: '/helpers',             label: t.nav_browse_helpers },
              { href: '/work-permit-wizard',  label: t.nav_wizard },
              { href: '/employers',           label: t.nav_employers_link },
              { href: '/about',               label: t.nav_about },
              { href: '/faq',                 label: t.nav_faq },
              { href: '/blog',                label: t.nav_blog },
            ];
            return (
              <>
                <div className="hidden lg:flex items-center gap-4">
                  <ResourcesDropdown label={t.nav_resources} items={navItems} />
                  <Link className="text-sm font-semibold text-[#001b3d] hover:text-primary transition-colors" href="/login">{t.nav_login}</Link>
                  <LangSwitcher />
                  <Link
                    className="px-6 py-2.5 rounded-full bg-gradient-to-br from-primary to-primary-container text-on-primary text-sm font-semibold hover:shadow-lg transition-all active:scale-95 duration-150 whitespace-nowrap"
                    href="/signup"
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
        </nav>

        <main className="pt-24 md:pt-28">
          <section className="px-6 pt-8 pb-6 md:pt-12 md:pb-8">
            <div className="max-w-3xl mx-auto text-center">
              <span className="inline-block text-xs font-bold uppercase tracking-[0.2em] text-primary mb-3">
                {t.hero_eyebrow}
              </span>
              <h1 className="text-3xl md:text-5xl font-extrabold font-headline text-on-background mb-3 leading-tight">
                {t[`hero_h1_${filterType || 'all'}`] || t.hero_h1_all}
              </h1>
              {/* The 'all' tab carries no subline: the tab cards below already
                  say what is listed, so a sentence here only repeats them. */}
              {(t[`hero_sub_${filterType || 'all'}`] || '') && (
                <p className="text-base md:text-lg text-on-surface-variant max-w-2xl mx-auto leading-relaxed">
                  {t[`hero_sub_${filterType || 'all'}`]}
                </p>
              )}
            </div>
          </section>

          <section className="px-4 md:px-6 pb-16">
            <div className="max-w-5xl mx-auto">
              {/* Category tabs — Helperplace-style row directly under the hero so a
                  tab switch visibly updates the headline above. */}
              <div className="mb-5 -mx-4 px-4 md:mx-0 md:px-0 overflow-x-auto">
                <div className="flex gap-2 md:gap-3 min-w-max md:min-w-0 md:flex-wrap">
                  {[
                    { value: '', label: t.tab_all, desc: t.tab_all_desc, count: initialListings.length },
                    ...DIRECTORY_TYPES.map(o => ({
                      value: o.value,
                      label: lang === 'th' ? o.th : o.en,
                      desc: t[`tab_${o.value}_desc`] || '',
                      count: initialListings.filter(l => l.type === o.value).length,
                    })),
                  ].map(tab => {
                    const isActive = filterType === tab.value;
                    const isEmpty = tab.count === 0 && tab.value !== '';
                    return (
                      <button
                        key={tab.value || 'all'}
                        onClick={() => setFilterType(tab.value)}
                        className={`flex-1 md:flex-initial min-w-[160px] text-left px-4 py-3 rounded-xl border-2 transition-all ${
                          isActive
                            ? 'border-primary bg-primary/5 shadow-sm'
                            : isEmpty
                              ? 'border-slate-200 bg-slate-50 hover:border-slate-300'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className={`text-sm font-bold leading-tight flex items-center gap-1.5 flex-wrap ${
                          isActive ? 'text-primary' : isEmpty ? 'text-slate-500' : 'text-on-background'
                        }`}>
                          <span>{tab.label}</span>
                          {isEmpty && (
                            <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                              {t.tab_coming_soon}
                            </span>
                          )}
                        </div>
                        {tab.desc && (
                          <div className="text-[11px] text-slate-500 mt-1 leading-snug">
                            {tab.desc}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Secondary filters — city + specialty */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 md:p-5 mb-5 flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[180px]">
                  <select
                    value={filterCity}
                    onChange={e => setFilterCity(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="">{t.filter_city}</option>
                    {CITY_OPTIONS.map(c => (
                      <option key={c.slug} value={c.slug}>{c.name}</option>
                    ))}
                  </select>
                </div>

                {/* Second level: the chosen city's areas. Only there when
                    the city has a list — the directory never had a text
                    search for areas, so there is nothing to fall back to. */}
                {areasFor(filterCity).length > 0 && (
                  <div className="flex-1 min-w-[180px]">
                    <AreaFilter
                      city={filterCity}
                      value={filterArea}
                      onChange={setFilterArea}
                      lang={lang}
                      selectClassName="w-full p-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                    />
                  </div>
                )}

                <div className="flex-1 min-w-[180px]">
                  <select
                    value={filterSpecialty}
                    onChange={e => setFilterSpecialty(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="">{t.filter_specialty}</option>
                    {/* Grouped: 22 specialties in one flat list is a wall.
                        The groups are the question the reader actually has —
                        household service, course, legal help or advice. */}
                    {groupedSpecialties().map(g => (
                      <optgroup key={g.value} label={lang === 'th' ? g.th : g.en}>
                        {g.options.map(o => (
                          <option key={o.value} value={o.value}>
                            {lang === 'th' ? o.th : o.en}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                {(filterCity || filterType || filterSpecialty) && (
                  <button
                    onClick={resetFilters}
                    className="text-xs font-bold text-primary hover:underline"
                  >
                    {t.filter_reset}
                  </button>
                )}
              </div>

              <div className="text-sm text-slate-500 mb-3">{resultLabel}</div>

              {/* Agency fee comparison — only on the agency tab, only for
                  listings that publish prices. The number a family is really
                  looking for, before any card. */}
              {(filterType === 'agency' || filterType === 'service_company') && pricedAgencies.length > 0 && (
                <AgencyPricingTable listings={pricedAgencies} t={t} lang={lang} isCompany={filterType === 'service_company'} />
              )}

              {/* List */}
              {filtered.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
                  {t.no_results}
                </div>
              ) : (
                <div className="grid gap-4">
                  {filtered.map(l => (
                    <ListingCard key={l.id} listing={l} t={t} lang={lang} source={clickSource} />
                  ))}
                </div>
              )}

              {/* Provider-acquisition CTA — funnels agencies/companies to
                  /partners. After the listings so it doesn't disrupt the
                  family browse flow. */}
              <div className="mt-8 rounded-2xl bg-gradient-to-br from-primary to-[#00897f] text-white p-6 md:p-8 text-center">
                <div className="text-xs font-semibold uppercase tracking-wide text-white/70 mb-2">{t.partner_cta_eyebrow}</div>
                <h2 className="text-xl md:text-2xl font-extrabold font-headline mb-2">{t.partner_cta_title}</h2>
                <p className="text-sm md:text-base text-white/90 max-w-xl mx-auto mb-5 leading-relaxed">{t.partner_cta_sub}</p>
                <Link href="/partners" className="inline-block bg-white text-primary font-bold text-sm px-6 py-3 rounded-full hover:bg-white/90 transition-colors">
                  {t.partner_cta_btn}
                </Link>
              </div>

              <LegalDisclaimer lang={lang} />
            </div>
          </section>
        </main>

        <footer className="w-full bg-slate-50 border-t border-slate-100">
          <div className="max-w-7xl mx-auto py-10 px-6 text-center">
            <p className="text-slate-400 text-xs leading-relaxed max-w-3xl mx-auto mb-2">
              {t.footer_desc}
            </p>
            <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-slate-500 mt-3">
              <Link href="/about" className="hover:text-primary">{t.footer_about}</Link>
              <Link href="/faq" className="hover:text-primary">{t.footer_faq}</Link>
              <Link href="/privacy" className="hover:text-primary">{t.footer_privacy}</Link>
              <Link href="/terms" className="hover:text-primary">{t.footer_terms}</Link>
              <Link href="/partners" className="hover:text-primary font-medium text-primary">{t.footer_list_cta}</Link>
              <Link href="/business-login" className="hover:text-primary font-medium text-primary">{t.footer_login}</Link>
            </div>
            <p className="text-slate-400 text-xs mt-4">© 2026 ThaiHelper.</p>
          </div>
        </footer>
      </div>
    </>
  );
}

/**
 * Side-by-side fees for the agencies on screen. One row per agency, cheapest
 * published package first; the detail page has the rest. Everything here is
 * the agency's own published number — never ours.
 */
function AgencyPricingTable({ listings, t, lang, isCompany = false }) {
  const rows = listings.map(l => {
    const cheapest = cheapestPackage(l.pricing);
    const extra = normalizePricing(l.pricing).length - 1;
    return {
      l,
      fee: cheapest ? formatPackagePrice(cheapest, lang) : (pricingSummary(l, lang) || '—'),
      pkgName: cheapest ? ((lang === 'th' && cheapest.name_th) || cheapest.name) : '',
      extra,
      pays: paymentFlowShort(l.paymentFlow, lang) || '—',
      days: maxReplacementDays(l.pricing),
      cities: formatCsvList(l.citiesServed || l.city || '', CITY_OPTIONS.map(c => ({ value: c.slug, en: c.name, th: c.name,
      my: c.name, })), lang)
        || formatCity(l.city, lang),
    };
  });

  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 md:p-5 mb-5">
      <h2 className="text-base md:text-lg font-extrabold font-headline text-on-background mb-1">
        {isCompany ? t.pricing_compare_title_company : t.pricing_compare_title}
      </h2>
      <p className="text-xs md:text-sm text-slate-600 mb-3 leading-snug">
        {isCompany ? t.pricing_compare_sub_company : t.pricing_compare_sub}
      </p>
      <div className="overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0">
        <table className="w-full text-sm min-w-[560px]">
          <thead>
            <tr className="text-left text-[11px] font-bold uppercase tracking-wide text-slate-400">
              <th className="pb-2 pr-4 font-bold">{isCompany ? t.pricing_col_company : t.pricing_col_agency}</th>
              <th className="pb-2 pr-4 font-bold">{t.pricing_col_cities}</th>
              <th className="pb-2 pr-4 font-bold whitespace-nowrap">{t.pricing_col_fee}</th>
              <th className="pb-2 pr-4 font-bold">{t.pricing_col_pays}</th>
              <th className="pb-2 font-bold">{t.pricing_col_guarantee}</th>
            </tr>
          </thead>
          <tbody className="align-top">
            {rows.map(r => (
              <tr key={r.l.id} className="border-t border-amber-100">
                <td className="py-2.5 pr-4">
                  <Link href={`/directory/${r.l.slug}`} className="font-bold text-on-background hover:text-primary hover:underline">
                    {r.l.name}
                  </Link>
                </td>
                <td className="py-2.5 pr-4 text-slate-600 text-xs leading-snug max-w-[200px]">{r.cities}</td>
                <td className="py-2.5 pr-4 whitespace-nowrap">
                  <div className="font-bold text-primary">{r.fee}</div>
                  <div className="text-[11px] text-slate-500">
                    {r.pkgName}{r.extra > 0 ? ` · +${r.extra} ${t.pricing_compare_more}` : ''}
                  </div>
                </td>
                <td className="py-2.5 pr-4 text-slate-700 text-xs leading-snug">{r.pays}</td>
                <td className="py-2.5 text-slate-700 text-xs whitespace-nowrap">
                  {r.days ? t.pricing_days.replace('{n}', r.days) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ListingCard({ listing, t, lang, source = 'direct' }) {
  const clickSource = source;
  const isFeatured = listing.tier === 'featured';
  const isPremium = listing.tier === 'premium';

  const cardClass = isFeatured
    ? 'rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-amber-50 to-white p-5'
    : isPremium
      ? 'rounded-2xl border-2 border-primary/40 bg-white p-5'
      : 'rounded-2xl border border-slate-200 bg-white p-5';

  const displayName = lang === 'th' && listing.nameTh ? listing.nameTh : listing.name;
  const displayDescription = lang === 'th' && listing.descriptionTh ? listing.descriptionTh : listing.description;
  const cityLabel = formatCity(listing.city);
  const typeLabel = formatDirectoryType(listing.type, lang);

  const specialtyList = listing.specialties
    ? listing.specialties.split(',').map(s => s.trim()).filter(Boolean)
    : [];
  const nationalityList = listing.nationalitiesPlaced
    ? listing.nationalitiesPlaced.split(',').map(s => s.trim()).filter(Boolean)
    : [];

  return (
    <div className={cardClass}>
      {/* Logo + header */}
      <div className="flex items-start gap-3 mb-3">
        {listing.logoUrl ? (
          <img src={listing.logoUrl} alt={listing.name}
            className="w-12 h-12 rounded-xl object-contain border border-slate-100 bg-white flex-shrink-0" />
        ) : (
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0 text-primary text-lg font-extrabold">
            {listing.name.charAt(0).toUpperCase()}
          </div>
        )}
        <div className="min-w-0 flex-1">
          {/* Badges */}
          <div className="flex flex-wrap items-center gap-1.5 mb-1 text-xs">
            {isFeatured && (
              <span className="px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 font-bold">⭐ {t.badge_featured}</span>
            )}
            {isPremium && (
              <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary font-bold">{t.badge_premium}</span>
            )}
            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">{typeLabel}</span>
            {pricingSummary(listing, lang) && (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold">{pricingSummary(listing, lang)}</span>
            )}
          </div>
          <h3 className="text-lg font-extrabold font-headline leading-snug">{displayName}</h3>
          <div className="text-xs text-slate-500 mt-0.5">
            📍 {cityLabel}{listing.area ? ` · ${lang === 'th' ? listing.areaTh : listing.area}` : ''}
            {listing.citiesServed && (
              <span> · {formatCsvList(listing.citiesServed, CITY_OPTIONS.map(c => ({ value: c.slug, en: c.name, th: c.name,
              my: c.name, })), lang)}</span>
            )}
          </div>
        </div>
      </div>

      {displayDescription && (
        <p className="text-sm text-on-surface-variant mb-3 leading-relaxed line-clamp-2">
          {displayDescription}
        </p>
      )}

      {/* Specialty pills */}
      {specialtyList.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {specialtyList.map(slug => {
            const opt = SPECIALTIES.find(o => o.value === slug);
            return opt ? (
              <span key={slug} className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold border border-primary/20">
                {opt[lang] || opt.en}
              </span>
            ) : null;
          })}
        </div>
      )}

      {/* Nationality flags */}
      {nationalityList.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {nationalityList.map(slug => {
            const nat = NATIONALITIES_PLACED.find(o => o.value === slug);
            return nat ? (
              <span key={slug} title={nat[lang] || nat.en}
                className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs">
                {nat.flag} {nat[lang] || nat.en}
              </span>
            ) : null;
          })}
        </div>
      )}

      {/* CTAs */}
      <div className="flex flex-wrap gap-2 mt-1">
        {listing.website && (
          <a href={listing.website} target="_blank" rel="nofollow noopener noreferrer"
            onClick={() => trackClick(listing.id, 'website', clickSource)}
            className="px-4 py-2 rounded-full bg-primary text-white text-sm font-bold hover:bg-primary-container transition-colors">
            {t.cta_website}
          </a>
        )}
        {listing.phone && (
          <a href={`tel:${listing.phone}`}
            onClick={() => trackClick(listing.id, 'phone', clickSource)}
            className="px-4 py-2 rounded-full bg-white border border-primary text-primary text-sm font-bold hover:bg-primary/5 transition-colors">
            {t.cta_phone}
          </a>
        )}
        {listing.email && (
          <a href={`mailto:${listing.email}`}
            onClick={() => trackClick(listing.id, 'email', clickSource)}
            className="px-4 py-2 rounded-full bg-white border border-slate-300 text-slate-700 text-sm font-bold hover:bg-slate-50 transition-colors">
            {t.cta_email}
          </a>
        )}
        <Link
          href={`/directory/${listing.slug}${clickSource !== 'direct' ? `?source=${clickSource}` : ''}`}
          onClick={() => trackClick(listing.id, 'details', clickSource)}
          className="px-4 py-2 rounded-full text-sm font-semibold text-slate-600 hover:text-primary self-center">
          {t.cta_view_details}
        </Link>
      </div>

      <p className="text-[11px] text-slate-400 mt-3 leading-snug">{t.listing_disclaimer}</p>
    </div>
  );
}
