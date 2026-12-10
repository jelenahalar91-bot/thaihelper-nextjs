import Link from 'next/link';
import AppBadges from '@/components/AppBadges';
import BrandWordmark from '@/components/BrandWordmark';
import { ShieldCheck, Mail, Users, Eye, AlertTriangle, CheckCircle2 } from 'lucide-react';
import SEOHead, { getBreadcrumbSchema, getFAQSchema, getSpeakableSchema } from '@/components/SEOHead';
import LangSwitcher from '@/components/LangSwitcher';
import { MobileMenu, ResourcesDropdown } from '@/components/MobileMenu';
import { useLang } from './_app';
import {
  TRUSTPILOT_URL,
  TRUSTPILOT_GREEN,
  TRUSTPILOT_SCORE_LABEL,
  TRUSTPILOT_REVIEW_COUNT,
} from '@/lib/constants/trustpilot';

const FAQS = [
  {
    question: 'Is ThaiHelper a real, legitimate platform?',
    answer: 'Yes. ThaiHelper.app launched in April 2026 and is operated by a family of four living in Thailand. Helpers and families create real accounts, every email is verified before any profile goes live and there are currently hundreds of registered helpers across Bangkok, Chiang Mai, Phuket, Pattaya, Koh Samui, Hua Hin, Krabi and other cities. You can browse the public helper directory at thaihelper.app/helpers to confirm.',
  },
  {
    question: 'Is ThaiHelper a scam?',
    answer: 'No. ThaiHelper is free for both families and helpers — there is no sign-up fee, no subscription, no commission on salary and no paywall on messaging. The platform makes no money from placements. Because it is free, there is nothing to "scam" — we never ask for payment, banking details or fees of any kind.',
  },
  {
    question: 'Is ThaiHelper free?',
    answer: 'Yes, completely free. Helpers create profiles for free and never pay to be contacted or hired. Families browse for free and message helpers directly for free. There are no hidden costs, no premium tiers and no placement fees.',
  },
  {
    question: 'Who runs ThaiHelper?',
    answer: 'ThaiHelper was built and is operated by a family of four who moved to Thailand in December 2024 and struggled to find a nanny, a gardener and tutors through Facebook groups and traditional channels. They built the platform they wished had existed. The full founder story is on the About page.',
  },
  {
    question: 'How does ThaiHelper verify helpers and families?',
    answer: 'Every account on ThaiHelper is email-verified before the profile is published or messaging is enabled. We do NOT claim to do background checks, ID verification or credential checks — that is the family\'s responsibility during the interview. We tell you this honestly so you can make informed hiring decisions.',
  },
  {
    question: 'Is my personal data safe on ThaiHelper?',
    answer: 'Yes. Personal contact details (email, phone number) are never displayed publicly on a profile. Communication happens through the in-platform messaging system. Profiles only show name, city, service category, skills, experience, languages, rate and an optional photo. You can delete your account at any time at thaihelper.app/account-delete.',
  },
  {
    question: 'Is ThaiHelper the same as the "Thai Helper" language-learning app?',
    answer: 'No. The "Thai Helper" app on the Apple App Store (id1523988930) and Google Play is a phrase-book and pronunciation tool for learning the Thai language — a completely different product run by a different company. ThaiHelper.app (this site) is a hiring marketplace for household staff in Thailand. Our own official app is called "ThaiHelper App", published by Jelena Hermann — on the App Store (id6801794164) and on Google Play (app.thaihelper.mobile). Those two are the only mobile apps operated by us.',
  },
  {
    question: 'Is ThaiHelper the same as thai-helper.com?',
    answer: 'No. thai-helper.com (hyphenated, .com TLD) is an unrelated visa, relocation and tourist-assistance service for expats and tourists. ThaiHelper.app (no hyphen, .app TLD) is a hiring marketplace for nannies, housekeepers, drivers and other household staff. The two are unrelated.',
  },
  {
    question: 'Is ThaiHelper the same as ThaiFriendly?',
    answer: 'No — this is the most common confusion, so worth being crystal clear: ThaiFriendly (thaifriendly.com) is a Thai dating and relationships platform for singles, active since around 2010, based on user profiles for romantic matching. ThaiHelper.app is a hiring marketplace for household staff in Thailand — nannies, housekeepers, drivers, chefs, caregivers — launched April 2026. Different company, different owners, different purpose, different users. The only thing the two share is a similar-sounding brand name. If you\'re looking for a nanny or a maid, you\'re in the right place; if you\'re looking for a date, ThaiFriendly is the other platform.',
  },
  {
    question: 'What happens if I have a bad experience with a helper I hired?',
    answer: 'Because ThaiHelper is a direct-connection platform (not an agency), the employment relationship is between you and the helper directly — we do not place workers, sign contracts on either side or mediate disputes. We do encourage you to use a written contract (a free template is available at thaihelper.app/blog/employment-contract-template-thailand). If you discover a profile is fraudulent or abusive, email support@thaihelper.app and we will investigate and remove it.',
  },
];

const T = {
  en: {
    page_title: 'Is ThaiHelper Legit? — ThaiHelper',
    meta_desc: 'Is ThaiHelper a legitimate, safe platform? Yes — launched April 2026, free for everyone, email-verified profiles, no scam. Run by a family of four living in Thailand. Read the full trust story and FAQ.',
    nav_employers: 'For Families',
    nav_helpers: 'For Helpers',
    nav_blog: 'Blog',
    nav_login: 'Login',
    nav_resources: 'Resources',
    nav_browse_helpers: 'Browse Helpers',
    nav_wizard: 'Work Permit Wizard',
    nav_directory: 'Expert Directory',
    nav_faq_link: 'FAQ',
    nav_about: 'About',
    nav_cta: 'Register – Free',

    hero_eyebrow: 'Is ThaiHelper Legit?',
    hero_h1: 'Yes — and here is the proof.',
    hero_sub: 'Launched April 2026. Free for everyone. Email-verified accounts. Run by a real family living in Thailand. No fees, no commissions, no agency markup.',

    trust_title: 'Five things that make ThaiHelper trustworthy',
    trust1_h: 'Launched April 2026',
    trust1_p: 'A public platform with hundreds of active helpers in Bangkok, Chiang Mai, Phuket, Pattaya, Koh Samui, Hua Hin, Krabi and other Thai cities. Browse them at thaihelper.app/helpers.',
    trust2_h: 'Free for everyone, forever',
    trust2_p: 'Helpers never pay. Families never pay. No sign-up fees, no subscriptions, no commissions, no placement fees. The platform makes no money from placements — there is literally nothing to scam.',
    trust3_h: 'Email-verified accounts',
    trust3_p: 'Every account — both helpers and families — is email-verified before any profile goes live or any message is sent. We are honest about what we DON\'T verify: we don\'t claim to do background checks or ID verification. That is the family\'s responsibility during the interview.',
    trust4_h: 'Privacy by design',
    trust4_p: 'Personal contact details (email, phone) are never displayed publicly. Messaging stays in-platform. Profiles only show name, city, skills, experience, languages and an optional photo. You can delete your account anytime.',
    trust5_h: 'A real family behind it',
    trust5_p: 'ThaiHelper is built and operated by a family of four who moved to Thailand in December 2024. Read the founder story on the About page. We are not a faceless company.',

    vs_tf_title: 'ThaiHelper vs ThaiFriendly — clearing up the biggest confusion',
    vs_tf_intro: 'The names sound similar and Google sometimes conflates the two. To be unambiguous: ThaiHelper.app and ThaiFriendly.com are unrelated products from different companies with different purposes. Here is the clean side-by-side comparison.',
    vs_tf_attr: 'Attribute',
    vs_tf_us: 'ThaiHelper.app',
    vs_tf_them: 'ThaiFriendly.com',
    vs_tf_rows: [
      { k: 'What it is',      us: 'Hiring marketplace for household staff',                                them: 'Dating and relationships platform for singles' },
      { k: 'Users',           us: 'Families looking for a nanny, housekeeper, driver, chef, caregiver',   them: 'Adults looking for romantic partners in Thailand' },
      { k: 'Domain',          us: 'thaihelper.app (no hyphen, .app TLD)',                                  them: 'thaifriendly.com (.com TLD)' },
      { k: 'Categories',      us: 'Nanny, housekeeper, driver, chef, tutor, caregiver, gardener, pet sitter', them: 'Personal profiles, chat, matches' },
      { k: 'Audience',        us: 'Family-oriented — kids, elderly, home life',                            them: 'Adult dating, 18+' },
      { k: 'Price',           us: 'Free for everyone, no fees',                                            them: 'Freemium with paid tiers' },
      { k: 'Launched',        us: 'April 2026',                                                            them: 'Around 2010' },
      { k: 'Company',         us: 'Independent, run by a family living in Thailand',                       them: 'Different, unrelated company' },
    ],
    vs_tf_bottom: 'We are not affiliated with ThaiFriendly in any way, do not share owners, employees, servers, user data or code. If you were searching for a domestic-staff platform and landed here — you are in the right place.',

    confusion_title: 'Other names that get confused with us',
    confusion_intro: 'A few more unrelated products with similar-sounding names. To be clear about what ThaiHelper.app is and is not:',
    confusion1_h: 'Not the language-learning app',
    confusion1_p: 'The "Thai Helper" iOS / Android app (App Store id1523988930) is a phrase-book and pronunciation tool for learning the Thai language. Different product, different company. Our official app is "ThaiHelper App" — App Store id6801794164, Google Play app.thaihelper.mobile. See the download links above.',
    confusion2_h: 'Not thai-helper.com',
    confusion2_p: 'thai-helper.com (hyphenated, .com TLD) is a visa, relocation and tourist-assistance service. Unrelated to thaihelper.app.',
    confusion3_h: 'Not ThaiFriendly',
    confusion3_p: 'ThaiFriendly is a Thai dating app. Similar-sounding name, completely different product.',
    confusion4_h: 'Not the TDAC Arrival Card Helper',
    confusion4_p: 'The "Thai TDAC Arrival Card Helper" app (id6758918267) helps tourists fill in the arrival card. Unrelated.',

    app_title: 'Our official mobile apps',
    app_p: 'ThaiHelper App, published by Jelena Hermann — on the App Store (app id 6801794164) and Google Play (app.thaihelper.mobile). These are the only mobile apps we operate. Both are free and show the same helper profiles as this website.',
    how_title: 'How to verify us yourself',
    how1_h: 'Browse the public helper list',
    how1_p: 'Go to thaihelper.app/helpers — you will see real helper profiles with photos, cities, skills and experience. None of this is fake.',
    how2_h: 'Read independent founder story',
    how2_p: 'Visit thaihelper.app/about — the family behind ThaiHelper tells the full story of why and how they built it.',
    how3_h: 'Check the FAQ',
    how3_p: 'thaihelper.app/faq covers cost, verification, data privacy and platform mechanics in detail.',
    how4_h: 'Email us with any question',
    how4_p: 'support@thaihelper.app — you will get a reply from a real person, not a bot.',

    faq_title: 'Frequently asked questions about trust',

    cta_h2: 'Ready to browse helpers?',
    cta_p: 'You\'ve done your due diligence. Now the easy part: browse hundreds of helpers, message directly, hire without fees.',
    cta_btn_browse: 'Browse Helpers',
    cta_btn_emp: 'I\'m hiring',

    footer_desc: 'ThaiHelper connects families and expats in Thailand with trusted household staff.',
    footer_product: 'Product', footer_find: 'Benefits', footer_hire: 'Categories', footer_pricing: 'Pricing', footer_employers: 'For Families',
    footer_company: 'Company', footer_contact: 'Contact', footer_line: 'LINE', footer_about: 'About', footer_press: 'Press', footer_faq: 'FAQ',
    footer_legal: 'Legal', footer_privacy: 'Privacy Policy', footer_terms: 'Terms of Service',
    footer_disclaimer: 'ThaiHelper.app is free to use. We are not a recruitment agency and do not provide placement services. Compliance with Thai labour and immigration laws is the sole responsibility of the users.',
  },

  th: {
    page_title: 'ThaiHelper เชื่อถือได้ไหม? — ThaiHelper',
    meta_desc: 'ThaiHelper เป็นแพลตฟอร์มที่ถูกต้องตามกฎหมายและปลอดภัยหรือไม่? ใช่ เปิดตัวเมษายน 2026 ฟรีสำหรับทุกคน บัญชียืนยันอีเมล ไม่มีการหลอกลวง',
    nav_employers: 'สำหรับครอบครัว',
    nav_helpers: 'สำหรับผู้ช่วย',
    nav_blog: 'บล็อก',
    nav_resources: 'แหล่งข้อมูล',
    nav_browse_helpers: 'ดูผู้ช่วย',
    nav_wizard: 'ตัวช่วยใบอนุญาตทำงาน',
    nav_directory: 'รายชื่อผู้เชี่ยวชาญ',
    nav_faq_link: 'คำถามที่พบบ่อย',
    nav_about: 'เกี่ยวกับเรา',
    nav_login: 'เข้าสู่ระบบ',
    nav_cta: 'สมัคร – ฟรี',

    hero_eyebrow: 'ThaiHelper เชื่อถือได้ไหม?',
    hero_h1: 'ใช่ — และนี่คือหลักฐาน',
    hero_sub: 'เปิดตัวเมษายน 2026 ฟรีสำหรับทุกคน บัญชียืนยันอีเมล ดำเนินงานโดยครอบครัวจริงที่อาศัยอยู่ในประเทศไทย ไม่มีค่าธรรมเนียม ไม่มีค่าคอมมิชชั่น',

    trust_title: 'ห้าเหตุผลที่ทำให้ ThaiHelper น่าเชื่อถือ',
    trust1_h: 'เปิดตัวเมษายน 2026',
    trust1_p: 'แพลตฟอร์มสาธารณะที่มีผู้ช่วยใช้งานหลายร้อยคนในกรุงเทพ เชียงใหม่ ภูเก็ต พัทยา เกาะสมุย หัวหิน กระบี่ และเมืองอื่นๆ ในประเทศไทย ดูได้ที่ thaihelper.app/helpers',
    trust2_h: 'ฟรีสำหรับทุกคน ตลอดไป',
    trust2_p: 'ผู้ช่วยไม่เสียค่าใช้จ่าย ครอบครัวไม่เสียค่าใช้จ่าย ไม่มีค่าสมัคร ไม่มีค่าสมาชิก ไม่มีค่าคอมมิชชั่น ไม่มีค่าจัดหางาน แพลตฟอร์มไม่หากำไรจากการจัดหา — ไม่มีอะไรให้หลอกลวง',
    trust3_h: 'บัญชียืนยันอีเมล',
    trust3_p: 'ทุกบัญชี ทั้งผู้ช่วยและครอบครัว ได้รับการยืนยันอีเมลก่อนที่โปรไฟล์จะออนไลน์หรือส่งข้อความได้ เราซื่อสัตย์เกี่ยวกับสิ่งที่เราไม่ได้ตรวจสอบ: เราไม่ได้อ้างว่าทำการตรวจสอบประวัติหรือยืนยันตัวตน นั่นเป็นความรับผิดชอบของครอบครัวในระหว่างการสัมภาษณ์',
    trust4_h: 'ความเป็นส่วนตัวตั้งแต่การออกแบบ',
    trust4_p: 'ข้อมูลติดต่อส่วนตัว (อีเมล โทรศัพท์) ไม่ปรากฏต่อสาธารณะ การสื่อสารอยู่ในแพลตฟอร์ม โปรไฟล์แสดงเฉพาะชื่อ เมือง ทักษะ ประสบการณ์ ภาษา และรูปภาพ คุณสามารถลบบัญชีได้ทุกเมื่อ',
    trust5_h: 'ครอบครัวจริงอยู่เบื้องหลัง',
    trust5_p: 'ThaiHelper สร้างและดำเนินงานโดยครอบครัวสี่คนที่ย้ายมาประเทศไทยในเดือนธันวาคม 2024 อ่านเรื่องราวผู้ก่อตั้งที่หน้าเกี่ยวกับเรา เราไม่ใช่บริษัทไร้ตัวตน',

    vs_tf_title: 'ThaiHelper กับ ThaiFriendly — ความสับสนที่พบบ่อยที่สุด',
    vs_tf_intro: 'ชื่อคล้ายกันและบางครั้ง Google ก็สับสนสองแพลตฟอร์มนี้ เพื่อความชัดเจน: ThaiHelper.app และ ThaiFriendly.com เป็นผลิตภัณฑ์ที่ไม่เกี่ยวข้องกัน จากบริษัทต่างกัน และมีวัตถุประสงค์ต่างกัน',
    vs_tf_attr: 'คุณสมบัติ',
    vs_tf_us: 'ThaiHelper.app',
    vs_tf_them: 'ThaiFriendly.com',
    vs_tf_rows: [
      { k: 'คืออะไร',           us: 'แพลตฟอร์มจ้างงานผู้ช่วยในบ้าน',                             them: 'แพลตฟอร์มหาคู่และความสัมพันธ์สำหรับคนโสด' },
      { k: 'ผู้ใช้',              us: 'ครอบครัวที่ต้องการพี่เลี้ยง แม่บ้าน คนขับ พ่อครัว ผู้ดูแล',        them: 'ผู้ใหญ่ที่มองหาคู่ในประเทศไทย' },
      { k: 'โดเมน',             us: 'thaihelper.app (ไม่มียัติภังค์, .app)',                            them: 'thaifriendly.com (.com)' },
      { k: 'หมวดหมู่',           us: 'พี่เลี้ยง แม่บ้าน คนขับ พ่อครัว ครูสอนพิเศษ ผู้ดูแล คนสวน คนดูแลสัตว์', them: 'โปรไฟล์ส่วนตัว แชท จับคู่' },
      { k: 'กลุ่มเป้าหมาย',      us: 'ครอบครัว — เด็ก ผู้สูงอายุ งานบ้าน',                             them: 'ผู้ใหญ่หาคู่, 18+' },
      { k: 'ราคา',              us: 'ฟรีสำหรับทุกคน ไม่มีค่าธรรมเนียม',                              them: 'Freemium มีแพ็คเกจแบบเสียเงิน' },
      { k: 'เปิดตัว',            us: 'เมษายน 2026',                                                    them: 'ประมาณปี 2010' },
      { k: 'บริษัท',             us: 'อิสระ ดำเนินงานโดยครอบครัวที่อาศัยอยู่ในประเทศไทย',                 them: 'บริษัทต่างหาก ไม่เกี่ยวข้อง' },
    ],
    vs_tf_bottom: 'เราไม่มีส่วนเกี่ยวข้องกับ ThaiFriendly ในทางใดๆ ไม่มีเจ้าของ พนักงาน เซิร์ฟเวอร์ ข้อมูลผู้ใช้ หรือโค้ดร่วมกัน หากคุณกำลังค้นหาแพลตฟอร์มจัดหาพนักงานในบ้านและมาถึงหน้านี้ คุณมาถูกที่แล้ว',

    confusion_title: 'ชื่ออื่นๆ ที่สับสนกับเรา',
    confusion_intro: 'มีผลิตภัณฑ์อื่นๆ อีกที่มีชื่อคล้ายกันแต่ไม่เกี่ยวข้อง เพื่อความชัดเจน:',
    confusion1_h: 'ไม่ใช่แอปเรียนภาษา',
    confusion1_p: 'แอป "Thai Helper" บน iOS / Android (App Store id1523988930) เป็นเครื่องมือเรียนคำศัพท์และการออกเสียงภาษาไทย ผลิตภัณฑ์คนละแบบ บริษัทคนละบริษัท แอปอย่างเป็นทางการของเราชื่อ "ThaiHelper App" — App Store id6801794164 และ Google Play app.thaihelper.mobile ดูลิงก์ดาวน์โหลดด้านบน',
    confusion2_h: 'ไม่ใช่ thai-helper.com',
    confusion2_p: 'thai-helper.com (มียัติภังค์, .com TLD) เป็นบริการวีซ่า ย้ายถิ่น และช่วยเหลือนักท่องเที่ยว ไม่เกี่ยวข้องกับ thaihelper.app',
    confusion3_h: 'ไม่ใช่ ThaiFriendly',
    confusion3_p: 'ThaiFriendly เป็นแอปหาคู่ในประเทศไทย ชื่อคล้ายกัน แต่ผลิตภัณฑ์ต่างกันโดยสิ้นเชิง',
    confusion4_h: 'ไม่ใช่ TDAC Arrival Card Helper',
    confusion4_p: 'แอป "Thai TDAC Arrival Card Helper" (id6758918267) ช่วยนักท่องเที่ยวกรอกบัตรขาเข้า ไม่เกี่ยวข้อง',

    app_title: 'แอปมือถืออย่างเป็นทางการของเรา',
    app_p: 'ThaiHelper App เผยแพร่โดย Jelena Hermann — บน App Store (app id 6801794164) และ Google Play (app.thaihelper.mobile) นี่คือแอปมือถือเดียวที่เราดูแล ใช้งานฟรีทั้งคู่ และแสดงโปรไฟล์ผู้ช่วยชุดเดียวกับเว็บไซต์นี้',
    how_title: 'วิธีตรวจสอบเราด้วยตัวคุณเอง',
    how1_h: 'เรียกดูรายชื่อผู้ช่วยสาธารณะ',
    how1_p: 'ไปที่ thaihelper.app/helpers คุณจะเห็นโปรไฟล์ผู้ช่วยจริงพร้อมรูปภาพ เมือง ทักษะ และประสบการณ์',
    how2_h: 'อ่านเรื่องราวผู้ก่อตั้ง',
    how2_p: 'เยี่ยมชม thaihelper.app/about — ครอบครัวที่อยู่เบื้องหลัง ThaiHelper เล่าเรื่องราวทั้งหมด',
    how3_h: 'ตรวจสอบ FAQ',
    how3_p: 'thaihelper.app/faq ครอบคลุมเรื่องค่าใช้จ่าย การยืนยัน ความเป็นส่วนตัว และกลไกแพลตฟอร์ม',
    how4_h: 'อีเมลถามเราได้ทุกคำถาม',
    how4_p: 'support@thaihelper.app — คุณจะได้รับการตอบกลับจากคนจริง ไม่ใช่บอท',

    faq_title: 'คำถามที่พบบ่อยเกี่ยวกับความน่าเชื่อถือ',

    cta_h2: 'พร้อมดูผู้ช่วยแล้วหรือยัง?',
    cta_p: 'คุณได้ตรวจสอบเรียบร้อยแล้ว ตอนนี้ส่วนที่ง่าย: ดูผู้ช่วยหลายร้อยคน ส่งข้อความโดยตรง จ้างโดยไม่มีค่าธรรมเนียม',
    cta_btn_browse: 'ดูผู้ช่วย',
    cta_btn_emp: 'ฉันต้องการจ้าง',

    footer_desc: 'ThaiHelper เชื่อมโยงครอบครัวและชาวต่างชาติในประเทศไทยกับพนักงานในบ้านที่ไว้ใจได้',
    footer_product: 'ผลิตภัณฑ์', footer_find: 'ประโยชน์', footer_hire: 'หมวดหมู่', footer_pricing: 'ราคา', footer_employers: 'สำหรับครอบครัว',
    footer_company: 'บริษัท', footer_contact: 'ติดต่อ', footer_line: 'LINE', footer_about: 'เกี่ยวกับเรา', footer_press: 'สำหรับสื่อมวลชน', footer_faq: 'คำถามที่พบบ่อย',
    footer_legal: 'กฎหมาย', footer_privacy: 'นโยบายความเป็นส่วนตัว', footer_terms: 'ข้อกำหนดการให้บริการ',
    footer_disclaimer: 'ThaiHelper.app ใช้งานฟรี เราไม่ใช่บริษัทจัดหางานและไม่ได้ให้บริการจัดหางาน การปฏิบัติตามกฎหมายแรงงานและกฎหมายตรวจคนเข้าเมืองของไทยเป็นความรับผิดชอบของผู้ใช้แต่เพียงผู้เดียว',
  },
  my: {
    page_title: "ThaiHelper က တရားဝင်လား။ — ThaiHelper",
    meta_desc: "ThaiHelper က တရားဝင်ပြီး ဘေးကင်းတဲ့ ပလက်ဖောင်းတစ်ခုလား။ ဟုတ်ကဲ့ — ၂၀၂၆ ခုနှစ် ဧပြီလမှာ စတင်ခဲ့ပြီး လူတိုင်းအတွက် အခမဲ့၊ အီးမေးလ်အတည်ပြုထားတဲ့ ပရိုဖိုင်တွေ၊ လိမ်လည်မှု မရှိပါဘူး။ ထိုင်းနိုင်ငံမှာ နေထိုင်တဲ့ မိသားစုဝင် လေးယောက်က စီမံခန့်ခွဲပါတယ်။ ယုံကြည်မှုဇာတ်လမ်း အပြည့်အစုံနဲ့ မေးလေ့ရှိတဲ့ မေးခွန်းများ ဖတ်ရှုပါ။",
    nav_employers: "မိသားစုများအတွက်",
    nav_helpers: "အကူအညီပေးသူများအတွက်",
    nav_blog: "ဘလော့ဂ်",
    nav_login: "လော့ဂ်အင်",
    nav_resources: "အရင်းအမြစ်များ",
    nav_browse_helpers: "အကူအညီပေးသူများကို ကြည့်ရှုပါ",
    nav_wizard: "အလုပ်လုပ်ခွင့်ပါမစ် ဝီဇတ်",
    nav_directory: "ကျွမ်းကျင်သူလမ်းညွှန်",
    nav_faq_link: "အမြဲမေးလေ့ရှိသောမေးခွန်းများ",
    nav_about: "အကြောင်း",
    nav_cta: "မှတ်ပုံတင်ပါ - အခမဲ့",

    hero_eyebrow: "ThaiHelper က တရားဝင်လား။",
    hero_h1: "ဟုတ်ပါတယ် - ပြီးတော့ သက်သေက ဒါပါပဲ။",
    hero_sub: "၂၀၂၆ ခုနှစ် ဧပြီလတွင် စတင်ခဲ့သည်။ အားလုံးအတွက် အခမဲ့။ အီးမေးလ်အတည်ပြုထားသော အကောင့်များ။ ထိုင်းနိုင်ငံတွင် နေထိုင်သော မိသားစုတစ်စုမှ လည်ပတ်သည်။ အခကြေးငွေမရှိ၊ ကော်မရှင်မရှိ၊ အေဂျင်စီအတွက် အပိုကုန်ကျစရိတ် မရှိပါ။",

    trust_title: "ThaiHelper ကို ယုံကြည်စိတ်ချရစေသော အချက်ငါးချက်",
    trust1_h: "၂၀၂၆ ခုနှစ် ဧပြီလတွင် စတင်တည်ထောင်ခဲ့သည်",
    trust1_p: "ဘန်ကောက်၊ ချင်းမိုင်၊ ဖူးခက်၊ ပတ္တရား၊ ကိုစမွီ၊ ဟွာဟင်း၊ ကရာဘီနှင့် အခြားထိုင်းမြို့ကြီးများတွင် တက်ကြွသော အကူအညီပေးသူ ရာပေါင်းများစွာပါဝင်သည့် အများပြည်သူသုံး ပလပ်ဖောင်းတစ်ခု။ thaihelper.app/helpers တွင် ၎င်းတို့ကို ကြည့်ရှုပါ။",
    trust2_h: "လူတိုင်းအတွက် အခမဲ့၊ ထာဝရ",
    trust2_p: "အကူအညီပေးသူတွေက ဘယ်တော့မှ ငွေမပေးဘူး။ မိသားစုတွေက ဘယ်တော့မှ ငွေမပေးဘူး။ စာရင်းသွင်းခ၊ ကော်မရှင်၊ နေရာချထားခ မရှိဘူး။ ဒီပလက်ဖောင်းက နေရာချထားမှုတွေကနေ ငွေမရှာဘူး - လိမ်လည်ဖို့ ဘာမှမရှိဘူး။",
    trust3_h: "အီးမေးလ်ဖြင့် အတည်ပြုထားသော အကောင့်များ",
    trust3_p: "အကောင့်တိုင်း — အကူအညီပေးသူများနှင့် မိသားစုများ နှစ်မျိုးလုံး — မည်သည့်ပရိုဖိုင်ကိုမျှ အသက်မသွင်းမီ သို့မဟုတ် မည်သည့်မက်ဆေ့ချ်ကိုမျှ မပို့မီ အီးမေးလ်ဖြင့် အတည်ပြုပါသည်။ ကျွန်ုပ်တို့ အတည်မပြုသည့်အရာများအပေါ် ရိုးသားပါသည်- နောက်ခံစစ်ဆေးမှုများ သို့မဟုတ် မှတ်ပုံတင်အတည်ပြုခြင်း ပြုလုပ်ရန် ကျွန်ုပ်တို့ မတောင်းဆိုပါ။ ၎င်းသည် အင်တာဗျူးအတွင်း မိသားစု၏ တာဝန်ဖြစ်သည်။",
    trust4_h: "ဒီဇိုင်းအရ လျှို့ဝှက်ရေး",
    trust4_p: "ကိုယ်ရေးကိုယ်တာ ဆက်သွယ်ရန် အသေးစိတ်အချက်အလက်များ (အီးမေးလ်၊ ဖုန်း) ကို ဘယ်တော့မှ လူသိရှင်ကြား မပြသပါ။ မက်ဆေ့ချ်ပို့ခြင်းသည် ပလက်ဖောင်းတွင်သာ ရှိနေပါသည်။ ပရိုဖိုင်များတွင် အမည်၊ မြို့၊ ကျွမ်းကျင်မှု၊ အတွေ့အကြုံ၊ ဘာသာစကားများနှင့် ရွေးချယ်နိုင်သော ဓာတ်ပုံတစ်ပုံကိုသာ ပြသပါသည်။ သင့်အကောင့်ကို အချိန်မရွေး ဖျက်နိုင်ပါသည်။",
    trust5_h: "နောက်ကွယ်မှာ တကယ့်မိသားစုတစ်စုရှိတယ်",
    trust5_p: "ThaiHelper ကို ၂၀၂၄ ခုနှစ် ဒီဇင်ဘာလတွင် ထိုင်းနိုင်ငံသို့ ပြောင်းရွှေ့လာသော မိသားစုဝင် လေးဦးက တည်ဆောက်ပြီး လည်ပတ်လျက်ရှိသည်။ About စာမျက်နှာတွင် တည်ထောင်သူဇာတ်လမ်းကို ဖတ်ရှုပါ။ ကျွန်ုပ်တို့သည် မျက်နှာမဲ့ကုမ္ပဏီတစ်ခု မဟုတ်ပါ။",

    vs_tf_title: "ThaiHelper vs ThaiFriendly — အကြီးမားဆုံး ရှုပ်ထွေးမှုကို ရှင်းလင်းခြင်း",
    vs_tf_intro: "နာမည်တွေက ဆင်တူပုံရပြီး Google က တစ်ခါတလေ နှစ်ခုကို ရောထွေးပြောလေ့ရှိပါတယ်။ ရှင်းရှင်းလင်းလင်းပြောရရင် ThaiHelper.app နဲ့ ThaiFriendly.com တို့ဟာ မတူညီသော ရည်ရွယ်ချက်တွေနဲ့ မတူညီသော ကုမ္ပဏီတွေက ထုတ်ကုန်တွေပါ။ ဒီမှာ သပ်ရပ်စွာ ဘေးချင်းယှဉ်နှိုင်းယှဉ်ချက်ပါ။",
    vs_tf_attr: "ဂုဏ်သတ္တိ",
    vs_tf_us: 'ThaiHelper.app',
    vs_tf_them: 'ThaiFriendly.com',
    vs_tf_rows: [
      { k: "အဲဒါဘာလဲ",      us: "အိမ်ထောင်စုဝန်ထမ်းများအတွက် အလုပ်ခန့်ထားရေးဈေးကွက်",                                them: "Single များအတွက် ချိန်းတွေ့ခြင်းနှင့် ဆက်ဆံရေးပလက်ဖောင်း" },
      { k: "အသုံးပြုသူများ",           us: "ကလေးထိန်း၊ အိမ်အကူ၊ ယာဉ်မောင်း၊ စားဖိုမှူး၊ ပြုစုစောင့်ရှောက်ပေးသူ ရှာဖွေနေသော မိသားစုများ",   them: "ထိုင်းနိုင်ငံမှာ ရိုမန်းတစ်လက်တွဲဖော်ရှာဖွေနေတဲ့ လူကြီးတွေ" },
      { k: "ဒိုမိန်း",          us: "thaihelper.app (hyphen မပါဝင်ပါ၊ .app TLD)",                                  them: 'thaifriendly.com (.com TLD)' },
      { k: "အမျိုးအစားများ",      us: "ကလေးထိန်း၊ အိမ်အကူ၊ ယာဉ်မောင်း၊ စားဖိုမှူး၊ ကျူရှင်ဆရာ၊ ပြုစုစောင့်ရှောက်သူ၊ ဥယျာဉ်မှူး၊ အိမ်မွေးတိရစ္ဆာန်ထိန်း", them: "ကိုယ်ရေးကိုယ်တာပရိုဖိုင်များ၊ ချတ်၊ ကိုက်ညီမှုများ" },
      { k: "ပရိသတ်",        us: "မိသားစုကို အလေးထားခြင်း — ကလေးများ၊ သက်ကြီးရွယ်အိုများ၊ အိမ်တွင်းဘဝ",                            them: "အရွယ်ရောက်ပြီးသူ ချိန်းတွေ့ခြင်း၊ ၁၈+" },
      { k: "ဈေးနှုန်း",           us: "လူတိုင်းအတွက် အခမဲ့၊ အခကြေးငွေ မယူပါ",                                            them: "အခကြေးငွေပေးဆောင်ရသော အဆင့်များပါသည့် Freemium" },
      { k: "စတင်ခဲ့သည်",        us: "၂၀၂၆ ခုနှစ်၊ ဧပြီလ",                                                            them: "၂၀၁၀ ခုနှစ်ဝန်းကျင်" },
      { k: "ကုမ္ပဏီ",         us: "ထိုင်းနိုင်ငံတွင် နေထိုင်သော မိသားစုတစ်စုမှ လွတ်လပ်သော၊ စီမံခန့်ခွဲသည်",                       them: "ကွဲပြားပြီး မသက်ဆိုင်သော ကုမ္ပဏီ" },
    ],
    vs_tf_bottom: "ကျွန်ုပ်တို့သည် ThaiFriendly နှင့် မည်သည့်နည်းနှင့်မျှ မသက်ဆိုင်ပါ၊ ပိုင်ရှင်များ၊ ဝန်ထမ်းများ၊ ဆာဗာများ၊ အသုံးပြုသူဒေတာ သို့မဟုတ် ကုဒ်များကို မျှဝေခြင်းမပြုပါ။ သင်သည် ပြည်တွင်းဝန်ထမ်းများအတွက် ပလက်ဖောင်းတစ်ခုကို ရှာဖွေနေပြီး ဤနေရာသို့ ရောက်ရှိနေပါက — သင်သည် မှန်ကန်သောနေရာတွင် ရှိနေပါသည်။",

    confusion_title: "ကျွန်ုပ်တို့နှင့် ရောထွေးနေသော အခြားအမည်များ",
    confusion_intro: "အမည်တူ ဆက်စပ်မှုမရှိသော ထုတ်ကုန်အနည်းငယ်။ ThaiHelper.app သည် အဘယ်အရာဖြစ်သည်နှင့် အဘယ်အရာမဟုတ်သည်ကို ရှင်းရှင်းလင်းလင်းသိရှိလိုပါက-",
    confusion1_h: "ဘာသာစကားသင်ယူရေးအက်ပ်မဟုတ်ပါ",
    confusion1_p: "\"Thai Helper\" iOS / Android အက်ပ် (App Store id1523988930) သည် ထိုင်းဘာသာစကားကို သင်ယူရန်အတွက် စကားစုစာအုပ်နှင့် အသံထွက်ကိရိယာတစ်ခုဖြစ်သည်။ ထုတ်ကုန်ကွဲပြားသည်၊ ကုမ္ပဏီကွဲပြားသည်။ ကျွန်ုပ်တို့၏တရားဝင်အက်ပ်မှာ \"ThaiHelper App\" — App Store id6801794164၊ Google Play app.thaihelper.mobile ဖြစ်သည်။ အထက်ပါဒေါင်းလုဒ်လင့်ခ်များကိုကြည့်ပါ။",
    confusion2_h: "thai-helper.com မဟုတ်ပါ",
    confusion2_p: "thai-helper.com (hyphenated, .com TLD) သည် ဗီဇာ၊ ပြောင်းရွှေ့နေထိုင်ရေးနှင့် ခရီးသွားအကူအညီပေးရေး ဝန်ဆောင်မှုတစ်ခုဖြစ်သည်။ thaihelper.app နှင့် မသက်ဆိုင်ပါ။",
    confusion3_h: "ထိုင်းလူမျိုးများအတွက် မသင့်တော်ပါ",
    confusion3_p: "ThaiFriendly က ထိုင်းချိန်းတွေ့အက်ပ်တစ်ခုပါ။ နာမည်က အသံထွက်တူပေမယ့် ထုတ်ကုန်ကတော့ လုံးဝကွဲပြားပါတယ်။",
    confusion4_h: "TDAC ဆိုက်ရောက်ကတ် အကူအညီပေးသူ မဟုတ်ပါ",
    confusion4_p: "\"Thai TDAC Arrival Card Helper\" အက်ပ် (id6758918267) သည် ခရီးသွားများအား ဆိုက်ရောက်ကတ်ဖြည့်ရန် ကူညီပေးသည်။ ဆက်စပ်မှုမရှိပါ။",

    app_title: "ကျွန်ုပ်တို့၏ တရားဝင် မိုဘိုင်းအက်ပ်များ",
    app_p: "Jelena Hermann မှထုတ်ဝေသော ThaiHelper အက်ပ် — App Store (အက်ပ် id 6801794164) နှင့် Google Play (app.thaihelper.mobile) တွင်။ ၎င်းတို့သည် ကျွန်ုပ်တို့လည်ပတ်သော တစ်ခုတည်းသော မိုဘိုင်းအက်ပ်များဖြစ်သည်။ နှစ်ခုစလုံးသည် အခမဲ့ဖြစ်ပြီး ဤဝဘ်ဆိုက်နှင့် တူညီသော အကူအညီပေးသူပရိုဖိုင်များကို ပြသသည်။",
    how_title: "ကျွန်ုပ်တို့ကိုယ်တိုင် အတည်ပြုနည်း",
    how1_h: "အများပြည်သူအကူအညီပေးသူစာရင်းကို ကြည့်ရှုပါ",
    how1_p: "thaihelper.app/helpers ကိုသွားပါ — ဓာတ်ပုံများ၊ မြို့များ၊ ကျွမ်းကျင်မှုများနှင့် အတွေ့အကြုံများပါရှိသော အစစ်အမှန် အကူအညီပေးသူပရိုဖိုင်များကို သင်တွေ့ရပါမည်။ ၎င်းတို့အားလုံးသည် အတုအယောင်များမဟုတ်ပါ။",
    how2_h: "လွတ်လပ်သော တည်ထောင်သူ ဇာတ်လမ်းကို ဖတ်ရှုပါ",
    how2_p: "thaihelper.app/about သို့ ဝင်ရောက်ကြည့်ရှုပါ — ThaiHelper ရဲ့ မိသားစုက ဘာကြောင့်နဲ့ ဘယ်လိုတည်ဆောက်ခဲ့တယ်ဆိုတဲ့ အပြည့်အစုံကို ပြောပြပါတယ်။",
    how3_h: "မကြာခဏမေးလေ့ရှိသောမေးခွန်းများကို စစ်ဆေးပါ",
    how3_p: "thaihelper.app/faq တွင် ကုန်ကျစရိတ်၊ အတည်ပြုခြင်း၊ ဒေတာလုံခြုံရေးနှင့် ပလက်ဖောင်းယန္တရားများကို အသေးစိတ်ဖော်ပြထားသည်။",
    how4_h: "မည်သည့်မေးခွန်းမဆို ကျွန်ုပ်တို့ထံ အီးမေးလ်ပို့ပါ",
    how4_p: "support@thaihelper.app — သင်သည် bot ထံမှ မဟုတ်ဘဲ တကယ့်လူတစ်ဦးထံမှ အကြောင်းပြန်ကြားချက်ကို ရရှိမည်ဖြစ်သည်။",

    faq_title: "ယုံကြည်မှုနှင့်ပတ်သက်သည့် မကြာခဏမေးလေ့ရှိသောမေးခွန်းများ",

    cta_h2: "အကူအညီပေးသူများကို ကြည့်ရှုရန် အဆင်သင့်ဖြစ်ပြီလား။",
    cta_p: "သင် သင့်လျော်သော စစ်ဆေးမှု ပြုလုပ်ပြီးပါပြီ။ ယခု လွယ်ကူသောအပိုင်း- အကူအညီပေးသူ ရာပေါင်းများစွာကို ကြည့်ရှုပါ၊ တိုက်ရိုက် မက်ဆေ့ချ်ပို့ပါ၊ အခကြေးငွေမယူဘဲ ငှားရမ်းပါ။",
    cta_btn_browse: "အကူအညီပေးသူများကို ကြည့်ရှုပါ",
    cta_btn_emp: "ကျွန်တော်/ကျွန်မ အလုပ်ခန့်နေပါတယ်",

    footer_desc: "ThaiHelper သည် ထိုင်းနိုင်ငံရှိ မိသားစုများနှင့် နိုင်ငံခြားသားများကို ယုံကြည်စိတ်ချရသော အိမ်ထောင်စုဝန်ထမ်းများနှင့် ချိတ်ဆက်ပေးသည်။",
    footer_product: "ထုတ်ကုန်", footer_find: "အကျိုးကျေးဇူးများ", footer_hire: "အမျိုးအစားများ", footer_pricing: "ဈေးနှုန်း", footer_employers: "မိသားစုများအတွက်",
    footer_company: "ကုမ္ပဏီ", footer_contact: "ဆက်သွယ်ရန်", footer_line: "လိုင်း", footer_about: "အကြောင်း", footer_press: "သတင်းစာ", footer_faq: "အမြဲမေးလေ့ရှိသောမေးခွန်းများ",
    footer_legal: "ဥပဒေရေးရာ", footer_privacy: "ကိုယ်ရေးအချက်အလက်မူဝါဒ", footer_terms: "ဝန်ဆောင်မှုစည်းကမ်းချက်များ",
    footer_disclaimer: "ThaiHelper.app ကို အခမဲ့အသုံးပြုနိုင်ပါသည်။ ကျွန်ုပ်တို့သည် အလုပ်ခန့်ထားရေးအေဂျင်စီမဟုတ်သလို အလုပ်နေရာချထားရေးဝန်ဆောင်မှုများကိုလည်း မပေးဆောင်ပါ။ ထိုင်းအလုပ်သမားနှင့် လူဝင်မှုကြီးကြပ်ရေးဥပဒေများကို လိုက်နာခြင်းသည် အသုံးပြုသူများ၏ တစ်ဦးတည်းသောတာဝန်ဖြစ်သည်။",
  },
};

export default function Legit() {
  const { lang } = useLang();
  const t = T[lang] || T.en;

  return (
    <>
      <SEOHead
        title={t.page_title}
        description={t.meta_desc}
        path="/legit"
        lang={lang}
        jsonLd={[
          getBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Is ThaiHelper Legit?', path: '/legit' },
          ]),
          getFAQSchema(FAQS),
          getSpeakableSchema('/legit'),
        ]}
      />

      <div className="min-h-screen bg-background text-on-background font-sans">
        {/* UTILITY TOP BAR */}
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

        {/* NAV */}
        <nav className="fixed top-9 md:top-11 left-0 w-full flex justify-between items-center px-4 md:px-6 py-3 md:py-4 bg-white/90 backdrop-blur-md z-50 shadow-sm">
          <div className="flex items-center gap-3 shrink-0">
            <Link href="/" className="text-xl md:text-2xl font-bold font-headline">
              <span>Thai</span><span style={{ color: '#006a62' }}>Helper</span>
            </Link>
          </div>
          {(() => {
            const navItems = [
              { href: '/employers',           label: t.nav_employers },
              { href: '/helpers',             label: t.nav_browse_helpers },
              { href: '/about',               label: t.nav_about },
              { href: '/faq',                 label: t.nav_faq_link },
              { href: '/blog',                label: t.nav_blog },
            ];
            return (
              <>
                <div className="hidden lg:flex items-center gap-4">
                  <ResourcesDropdown label={t.nav_resources} items={navItems} />
                  <Link className="text-sm font-semibold text-[#001b3d] hover:text-primary transition-colors" href="/login">
                    {t.nav_login}
                  </Link>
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
          {/* HERO */}
          <section className="px-6 pt-10 pb-8 md:pt-16 md:pb-12">
            <div className="max-w-3xl mx-auto text-center">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-primary mb-3">
                <ShieldCheck className="w-4 h-4" />
                {t.hero_eyebrow}
              </span>
              <h1 className="text-3xl md:text-5xl font-extrabold font-headline text-on-background mb-4 leading-tight">
                {t.hero_h1}
              </h1>
              <p className="text-base md:text-xl text-on-surface-variant max-w-2xl mx-auto leading-relaxed">
                {t.hero_sub}
              </p>
            </div>
          </section>

          {/* TRUST SIGNALS */}
          <section className="px-6 py-12 bg-surface-container-low">
            <div className="max-w-5xl mx-auto">
              <h2 className="text-2xl md:text-3xl font-extrabold font-headline text-center mb-10">
                {t.trust_title}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[
                  { icon: CheckCircle2, h: t.trust1_h, p: t.trust1_p },
                  { icon: Users,        h: t.trust2_h, p: t.trust2_p },
                  { icon: Mail,         h: t.trust3_h, p: t.trust3_p },
                  { icon: Eye,          h: t.trust4_h, p: t.trust4_p },
                  { icon: ShieldCheck,  h: t.trust5_h, p: t.trust5_p },
                ].map(({ icon: Icon, h, p }, i) => (
                  <div key={i} className="bg-white rounded-2xl border border-slate-200 p-6 md:p-7 hover:border-primary/30 hover:shadow-md transition-all">
                    <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-3">
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg md:text-xl font-bold font-headline text-on-background mb-2">{h}</h3>
                    <p className="text-sm md:text-base text-on-surface-variant leading-relaxed">{p}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* THAIHELPER vs THAIFRIENDLY — dedicated comparison to break
              Google's brand confusion (wondermamas.com/thaifriendly-review
              ranks #1 on "is thaihelper legit" as of 2026-08-18). A clear
              side-by-side table gives Google's LLM an unambiguous semantic
              trennung for the two brands. */}
          <section className="px-6 py-16 bg-white">
            <div className="max-w-4xl mx-auto">
              <div className="flex items-center gap-3 mb-3">
                <ShieldCheck className="w-6 h-6 text-primary" />
                <h2 className="text-2xl md:text-3xl font-extrabold font-headline">
                  {t.vs_tf_title}
                </h2>
              </div>
              <p className="text-on-surface-variant mb-8 max-w-2xl">{t.vs_tf_intro}</p>

              <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-sm">
                <table className="w-full text-sm md:text-base">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="text-left px-4 py-3 font-bold text-on-background w-1/4">{t.vs_tf_attr}</th>
                      <th className="text-left px-4 py-3 font-bold text-primary">{t.vs_tf_us}</th>
                      <th className="text-left px-4 py-3 font-bold text-slate-500">{t.vs_tf_them}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {t.vs_tf_rows.map((row, i) => (
                      <tr key={i} className={i % 2 ? 'bg-slate-50/50' : 'bg-white'}>
                        <td className="px-4 py-3 font-semibold text-on-background align-top">{row.k}</td>
                        <td className="px-4 py-3 text-on-surface-variant align-top">{row.us}</td>
                        <td className="px-4 py-3 text-on-surface-variant align-top">{row.them}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-sm text-on-surface-variant mt-5 max-w-3xl leading-relaxed">{t.vs_tf_bottom}</p>
            </div>
          </section>

          {/* NOT-US SECTION — remaining brand confusions (Language app,
              thai-helper.com, TDAC). ThaiFriendly gets its own bigger
              section above because it's Google's #1 mixup for our brand. */}
          <section className="px-6 py-16">
            <div className="max-w-4xl mx-auto">
              <div className="flex items-center gap-3 mb-3">
                <AlertTriangle className="w-6 h-6 text-amber-600" />
                <h2 className="text-2xl md:text-3xl font-extrabold font-headline">
                  {t.confusion_title}
                </h2>
              </div>
              <p className="text-on-surface-variant mb-8 max-w-2xl">{t.confusion_intro}</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { h: t.confusion1_h, p: t.confusion1_p },
                  { h: t.confusion2_h, p: t.confusion2_p },
                  { h: t.confusion4_h, p: t.confusion4_p },
                ].map((c, i) => (
                  <div key={i} className="bg-amber-50/50 border border-amber-200/60 rounded-xl p-5">
                    <h3 className="font-bold text-on-background mb-1.5">{c.h}</h3>
                    <p className="text-sm text-on-surface-variant leading-relaxed">{c.p}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* OFFICIAL APP — doubles as a trust signal (named publisher) and
              as the answer to the brand confusion with the "Thai Helper"
              phrase-book app that outranks us on some queries. */}
          <section className="px-6 py-12 bg-white border-y border-slate-200">
            <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center gap-6 text-center sm:text-left">
              <div className="flex-1">
                <h2 className="text-xl md:text-2xl font-extrabold font-headline mb-2">
                  {t.app_title}
                </h2>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  {t.app_p}
                </p>
              </div>
              <AppBadges lang={lang} className="shrink-0" />
            </div>
          </section>

          {/* HOW TO VERIFY */}
          <section className="px-6 py-16 bg-surface-container-low">
            <div className="max-w-4xl mx-auto">
              <h2 className="text-2xl md:text-3xl font-extrabold font-headline text-center mb-10">
                {t.how_title}
              </h2>
              <div className="space-y-4">
                {[
                  { h: t.how1_h, p: t.how1_p },
                  { h: t.how2_h, p: t.how2_p },
                  { h: t.how3_h, p: t.how3_p },
                  { h: t.how4_h, p: t.how4_p },
                ].map((item, i) => (
                  <div key={i} className="flex gap-4 bg-white rounded-xl border border-slate-200 p-5">
                    <div className="w-9 h-9 shrink-0 rounded-full bg-primary text-white font-bold flex items-center justify-center">
                      {i + 1}
                    </div>
                    <div>
                      <h3 className="font-bold text-on-background mb-1">{item.h}</h3>
                      <p className="text-sm text-on-surface-variant leading-relaxed">{item.p}</p>
                    </div>
                  </div>
                ))}
                <a
                  href={TRUSTPILOT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex gap-4 bg-white rounded-xl border border-slate-200 p-5 hover:border-primary/40 transition-colors"
                >
                  <div
                    className="w-9 h-9 shrink-0 rounded-full text-white font-bold flex items-center justify-center"
                    style={{ backgroundColor: TRUSTPILOT_GREEN }}
                  >
                    ★
                  </div>
                  <div>
                    <h3 className="font-bold text-on-background mb-1">
                      {`${TRUSTPILOT_SCORE_LABEL} / 5 on Trustpilot →`}
                    </h3>
                    <p className="text-sm text-on-surface-variant leading-relaxed">
                      {`Independent third-party reviews from real ThaiHelper families — ${TRUSTPILOT_REVIEW_COUNT} reviews so far.`}
                    </p>
                  </div>
                </a>
              </div>
            </div>
          </section>

          {/* FAQ */}
          <section className="px-6 py-16">
            <div className="max-w-3xl mx-auto">
              <h2 className="text-2xl md:text-3xl font-extrabold font-headline text-center mb-10">
                {t.faq_title}
              </h2>
              <div className="space-y-3">
                {FAQS.map((faq, i) => (
                  <details key={i} className="group bg-white rounded-xl border border-slate-200 p-5 open:shadow-md transition-all">
                    <summary className="font-bold text-on-background cursor-pointer list-none flex justify-between items-center gap-3">
                      <span>{faq.question}</span>
                      <span className="text-primary text-xl shrink-0 group-open:rotate-45 transition-transform">+</span>
                    </summary>
                    <p className="mt-3 text-sm md:text-base text-on-surface-variant leading-relaxed">{faq.answer}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>

          {/* CTA */}
          <section className="px-6 py-20 bg-gradient-to-br from-primary/5 to-primary-container/10">
            <div className="max-w-2xl mx-auto text-center">
              <h2 className="text-3xl md:text-4xl font-extrabold font-headline mb-4">{t.cta_h2}</h2>
              <p className="text-on-surface-variant mb-8">{t.cta_p}</p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link
                  href="/helpers"
                  className="inline-block px-8 py-3.5 rounded-2xl bg-gradient-to-br from-primary to-primary-container text-white font-bold text-base shadow-xl shadow-primary/20 hover:scale-105 transition-transform"
                >
                  {t.cta_btn_browse}
                </Link>
                <Link
                  href="/employer-register"
                  className="inline-block px-8 py-3.5 rounded-2xl bg-white border-2 border-primary text-primary font-bold text-base hover:bg-primary/5 transition-colors"
                >
                  {t.cta_btn_emp}
                </Link>
              </div>
            </div>
          </section>
        </main>

        {/* FOOTER */}
        <footer className="w-full bg-slate-50 border-t border-slate-100">
          <div className="max-w-7xl mx-auto py-12 px-8">
            <div className="flex flex-col md:flex-row justify-between items-start gap-8">
              <div className="max-w-xs shrink-0">
                <BrandWordmark href={null} size="sm" className="mb-4" />
                <p className="text-slate-500 text-sm leading-relaxed mb-6">{t.footer_desc}</p>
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
