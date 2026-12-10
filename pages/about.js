import Link from 'next/link';
import BrandWordmark from '@/components/BrandWordmark';
import SEOHead, { getBreadcrumbSchema, getSpeakableSchema } from '@/components/SEOHead';
import LangSwitcher from '@/components/LangSwitcher';
import { MobileMenu, ResourcesDropdown } from '@/components/MobileMenu';
import { useLang } from './_app';

const T = {
  en: {
    page_title: 'About Us – ThaiHelper',
    meta_desc: 'The story behind ThaiHelper. We are a family of four who moved to Thailand and built the platform we wished existed when we were searching for a nanny, gardener and tutors.',
    nav_employers: 'For Families',
    nav_helpers: 'For Helpers',
    nav_blog: 'Blog',
    nav_login: 'Login',
    nav_resources: 'Resources',
    nav_browse_helpers: 'Browse Helpers',
    nav_wizard: 'Work Permit Wizard',
    nav_directory: 'Expert Directory',
    nav_faq_link: 'FAQ',
    nav_cta: 'Register – Free',

    hero_eyebrow: 'About Us',
    hero_h1: 'Built by a family, for families.',
    hero_sub: 'ThaiHelper started with our own struggle to find trusted help in Thailand. We built the platform we wished had existed.',

    story_title: 'Our story',
    story_p1: 'In December 2024 our family of four packed up our life and moved to Thailand. New country, new language, new everything — and like most expat families with kids, one of the first things we needed was a nanny.',
    story_p2: 'We searched for weeks. Facebook groups felt chaotic — endless posts, dozens of replies, no way to tell who was serious. Half the messages disappeared into the "message requests" folder we never thought to check. We sent enquiries to several agencies, waited days for an answer and at the end of it all still had no one in our region.',
    story_p3: 'When applications did come in, they often had no real information — no background, no photo, no idea whether the person had ever cared for children. We wanted detailed profiles and a more direct way to connect with the people who might become part of our daily life.',
    story_p4: 'It wasn\'t just a nanny. We were also looking for a gardener for our pool and garden, and tutors for our kids. Every single search was the same chaos all over again. We kept thinking: in other countries we\'ve lived in, there were proper platforms for exactly this. Why not here?',
    story_p5: 'So we built one.',

    values_title: 'What we wanted to fix',
    val1_h: 'Direct contact',
    val1_p: 'No middleman standing between you and the person you might welcome into your home. You message helpers directly, ask the questions that matter to you and decide for yourselves.',
    val2_h: 'Free for everyone',
    val2_p: 'No sign-up fees, no subscriptions, no commissions. Both families and helpers use ThaiHelper at no cost — every baht a helper earns from a job stays with them.',
    val3_h: 'Verified profiles',
    val3_p: 'Every account is email-verified before it goes live. No fake messages, no recruiters posing as families, no profiles thrown together with no information.',
    val4_h: 'Real profiles, real information',
    val4_p: 'Photos, experience, languages, references, certifications — the things you actually need to make a decision. No more guessing from a one-line Facebook comment.',

    family_title: 'Why this matters to us',
    family_p1: 'We are not a faceless company. We are a family living in Thailand who got frustrated enough to build a solution — first for ourselves, then for everyone else in the same situation.',
    family_p2: 'Every feature on ThaiHelper exists because we needed it ourselves. The category filters, the messaging tool, the verification, the direct contact — all of it comes from real searches we ran for our own kids, our own home, our own garden.',
    family_p3: 'We hope ThaiHelper saves you the weeks of waiting and uncertainty we went through. And we hope it gives the wonderful helpers across Thailand a fairer way to find good families to work with.',

    cta_h2: 'Ready to get started?',
    cta_p: 'Whether you\'re looking for help or looking for work — welcome. We\'re glad you\'re here.',
    cta_btn_emp: 'I\'m hiring',
    cta_btn_helper: 'I\'m a helper',

    // Footer
    footer_desc: 'ThaiHelper connects families and expats in Thailand with trusted household staff.',
    footer_product: 'Product', footer_find: 'Benefits', footer_hire: 'Categories', footer_pricing: 'Pricing', footer_employers: 'For Families',
    footer_company: 'Company', footer_contact: 'Contact', footer_line: 'LINE', footer_about: 'About', footer_press: 'Press', footer_faq: 'FAQ',
    footer_legal: 'Legal', footer_privacy: 'Privacy Policy', footer_terms: 'Terms of Service',
    footer_disclaimer: 'ThaiHelper.app is free to use. We are not a recruitment agency and do not provide placement services. Compliance with Thai labour and immigration laws is the sole responsibility of the users.',
  },

  th: {
    page_title: 'เกี่ยวกับเรา – ThaiHelper',
    meta_desc: 'เรื่องราวเบื้องหลัง ThaiHelper เราคือครอบครัวสี่คนที่ย้ายมาประเทศไทยและสร้างแพลตฟอร์มที่เราหวังว่าจะมีตอนที่เรากำลังหาพี่เลี้ยง คนสวน และครูสอนพิเศษ',
    nav_employers: 'สำหรับครอบครัว',
    nav_helpers: 'สำหรับผู้ช่วย',
    nav_blog: 'บล็อก',
    nav_resources: 'แหล่งข้อมูล',
    nav_browse_helpers: 'ดูผู้ช่วย',
    nav_wizard: 'ตัวช่วยใบอนุญาตทำงาน',
    nav_directory: 'รายชื่อผู้เชี่ยวชาญ',
    nav_faq_link: 'คำถามที่พบบ่อย',
    nav_login: 'เข้าสู่ระบบ',
    nav_cta: 'สมัคร – ฟรี',

    hero_eyebrow: 'เกี่ยวกับเรา',
    hero_h1: 'สร้างโดยครอบครัว เพื่อครอบครัว',
    hero_sub: 'ThaiHelper เริ่มต้นจากความยากลำบากของเราเองในการหาผู้ช่วยที่ไว้ใจได้ในประเทศไทย เราจึงสร้างแพลตฟอร์มที่เราอยากให้มีตั้งแต่แรก',

    story_title: 'เรื่องราวของเรา',
    story_p1: 'ในเดือนธันวาคม 2024 ครอบครัวสี่คนของเราย้ายมาอยู่ประเทศไทย ประเทศใหม่ ภาษาใหม่ ทุกอย่างใหม่ และเหมือนครอบครัวต่างชาติที่มีลูกส่วนใหญ่ สิ่งแรกๆ ที่เราต้องการคือพี่เลี้ยงเด็ก',
    story_p2: 'เราหาอยู่หลายสัปดาห์ กลุ่ม Facebook นั้นวุ่นวายมาก โพสต์ไม่จบสิ้น คำตอบนับสิบ และไม่มีวิธีบอกได้ว่าใครจริงจัง ข้อความครึ่งหนึ่งหายไปในโฟลเดอร์ "คำขอข้อความ" ที่เราไม่เคยคิดจะเปิดดู เราติดต่อเอเจนซี่หลายแห่ง รอหลายวันกว่าจะได้คำตอบ และสุดท้ายก็ยังไม่มีใครในพื้นที่ของเรา',
    story_p3: 'เมื่อมีใบสมัครเข้ามา ก็มักจะไม่มีข้อมูลจริง ไม่มีประวัติ ไม่มีรูปถ่าย ไม่รู้เลยว่าคนคนนั้นเคยดูแลเด็กมาก่อนหรือไม่ เราต้องการโปรไฟล์ที่มีรายละเอียดและวิธีเชื่อมต่อโดยตรงกับคนที่อาจเข้ามาเป็นส่วนหนึ่งของชีวิตประจำวัน',
    story_p4: 'ไม่ใช่แค่พี่เลี้ยง เรายังต้องการคนสวนสำหรับสระน้ำและสวน และครูสอนพิเศษให้ลูกๆ ทุกการค้นหาคือความวุ่นวายเดิมๆ ซ้ำแล้วซ้ำเล่า เราคิดอยู่ตลอดว่า ในประเทศอื่นๆ ที่เราเคยอยู่ มีแพลตฟอร์มที่เหมาะสมสำหรับเรื่องนี้โดยเฉพาะ ทำไมที่นี่ไม่มี?',
    story_p5: 'เราเลยสร้างมันขึ้นมาเอง',

    values_title: 'สิ่งที่เราต้องการแก้ไข',
    val1_h: 'ติดต่อโดยตรง',
    val1_p: 'ไม่มีคนกลางระหว่างคุณกับคนที่คุณอาจรับเข้ามาในบ้าน คุณส่งข้อความหาผู้ช่วยโดยตรง ถามคำถามที่สำคัญสำหรับคุณ และตัดสินใจด้วยตัวเอง',
    val2_h: 'ฟรีสำหรับทุกคน',
    val2_p: 'ไม่มีค่าสมัคร ไม่มีค่าสมาชิก ไม่มีค่าคอมมิชชั่น ทั้งครอบครัวและผู้ช่วยใช้งาน ThaiHelper ได้ฟรี — ทุกบาทที่ผู้ช่วยได้รับจากงานเป็นของพวกเขา',
    val3_h: 'โปรไฟล์ที่ยืนยันแล้ว',
    val3_p: 'ทุกบัญชีต้องยืนยันอีเมลก่อนเปิดใช้งาน ไม่มีข้อความปลอม ไม่มีนักสรรหาที่แอบอ้างเป็นครอบครัว ไม่มีโปรไฟล์ที่ทำขึ้นอย่างขาดข้อมูล',
    val4_h: 'โปรไฟล์จริง ข้อมูลจริง',
    val4_p: 'รูปภาพ ประสบการณ์ ภาษา ใบอ้างอิง ใบรับรอง สิ่งที่คุณต้องการเพื่อตัดสินใจ ไม่ต้องเดาจากความคิดเห็นบรรทัดเดียวบน Facebook อีกต่อไป',

    family_title: 'ทำไมสิ่งนี้สำคัญกับเรา',
    family_p1: 'เราไม่ใช่บริษัทไร้ตัวตน เราคือครอบครัวที่อาศัยอยู่ในประเทศไทยที่หงุดหงิดมากพอจนต้องสร้างทางออก ก่อนอื่นเพื่อตัวเรา จากนั้นเพื่อทุกคนที่อยู่ในสถานการณ์เดียวกัน',
    family_p2: 'ทุกฟีเจอร์บน ThaiHelper มีอยู่เพราะเราต้องการมันเอง ตัวกรองหมวดหมู่ เครื่องมือส่งข้อความ การยืนยันตัวตน การติดต่อโดยตรง ทั้งหมดมาจากการค้นหาจริงๆ ที่เราทำเพื่อลูกๆ ของเรา บ้านของเรา สวนของเรา',
    family_p3: 'เราหวังว่า ThaiHelper จะช่วยให้คุณประหยัดเวลาหลายสัปดาห์ของการรอคอยและความไม่แน่นอนที่เราเคยเจอ และเราหวังว่ามันจะให้ผู้ช่วยที่ยอดเยี่ยมทั่วประเทศไทยมีวิธีที่เป็นธรรมในการหาครอบครัวที่ดีให้ทำงานด้วย',

    cta_h2: 'พร้อมเริ่มต้นแล้วหรือยัง?',
    cta_p: 'ไม่ว่าคุณจะมองหาความช่วยเหลือหรือมองหางาน ยินดีต้อนรับ เรายินดีที่คุณมาที่นี่',
    cta_btn_emp: 'ฉันต้องการจ้าง',
    cta_btn_helper: 'ฉันเป็นผู้ช่วย',

    footer_desc: 'ThaiHelper เชื่อมโยงครอบครัวและชาวต่างชาติในประเทศไทยกับพนักงานในบ้านที่ไว้ใจได้',
    footer_product: 'ผลิตภัณฑ์', footer_find: 'ประโยชน์', footer_hire: 'หมวดหมู่', footer_pricing: 'ราคา', footer_employers: 'สำหรับครอบครัว',
    footer_company: 'บริษัท', footer_contact: 'ติดต่อ', footer_line: 'LINE', footer_about: 'เกี่ยวกับเรา', footer_press: 'สำหรับสื่อมวลชน', footer_faq: 'คำถามที่พบบ่อย',
    footer_legal: 'กฎหมาย', footer_privacy: 'นโยบายความเป็นส่วนตัว', footer_terms: 'ข้อกำหนดการให้บริการ',
    footer_disclaimer: 'ThaiHelper.app ใช้งานฟรี เราไม่ใช่บริษัทจัดหางานและไม่ได้ให้บริการจัดหางาน การปฏิบัติตามกฎหมายแรงงานและกฎหมายตรวจคนเข้าเมืองของไทยเป็นความรับผิดชอบของผู้ใช้แต่เพียงผู้เดียว',
  },
  my: {
    page_title: "ကျွန်ုပ်တို့အကြောင်း – ThaiHelper",
    meta_desc: "ThaiHelper ရဲ့နောက်ကွယ်ကဇာတ်လမ်း။ ကျွန်မတို့မိသားစုက ထိုင်းနိုင်ငံကိုပြောင်းရွှေ့လာပြီး အိမ်အကူ၊ ဥယျာဉ်မှူးနဲ့ ကျူရှင်ဆရာတွေကိုရှာနေတုန်းက ရှိချင်ခဲ့တဲ့ ပလက်ဖောင်းကို တည်ဆောက်ခဲ့တဲ့ မိသားစုဝင်လေးယောက်ပါ။",
    nav_employers: "မိသားစုများအတွက်",
    nav_helpers: "အကူအညီပေးသူများအတွက်",
    nav_blog: "ဘလော့ဂ်",
    nav_login: "လော့ဂ်အင်",
    nav_resources: "အရင်းအမြစ်များ",
    nav_browse_helpers: "အကူအညီပေးသူများကို ကြည့်ရှုပါ",
    nav_wizard: "အလုပ်လုပ်ခွင့်ပါမစ် ဝီဇတ်",
    nav_directory: "ကျွမ်းကျင်သူလမ်းညွှန်",
    nav_faq_link: "အမြဲမေးလေ့ရှိသောမေးခွန်းများ",
    nav_cta: "မှတ်ပုံတင်ပါ - အခမဲ့",

    hero_eyebrow: "ကြှနျုပျတို့အကွောငျး",
    hero_h1: "မိသားစုတစ်စု၊ မိသားစုများအတွက် တည်ဆောက်ထားသည်။",
    hero_sub: "ထိုင်းနိုင်ငံမှာ ယုံကြည်စိတ်ချရတဲ့ အကူအညီကို ရှာဖွေဖို့ ကျွန်တော်တို့ရဲ့ ကိုယ်ပိုင်ရုန်းကန်မှုနဲ့ ThaiHelper စတင်ခဲ့တာပါ။ ကျွန်တော်တို့ ရှိခဲ့ရင် ကောင်းမှာပဲလို့ မျှော်လင့်ခဲ့တဲ့ ပလက်ဖောင်းကို တည်ဆောက်ခဲ့ပါတယ်။",

    story_title: "ကျွန်ုပ်တို့ရဲ့ ဇာတ်လမ်း",
    story_p1: "၂၀၂၄ ခုနှစ် ဒီဇင်ဘာလမှာ ကျွန်တော်တို့မိသားစု လေးယောက်ဟာ ဘဝကို အပြည့်အဝ ဖြတ်သန်းပြီး ထိုင်းနိုင်ငံကို ပြောင်းရွှေ့လာခဲ့ကြပါတယ်။ နိုင်ငံအသစ်၊ ဘာသာစကားအသစ်၊ အရာအားလုံးအသစ် — ပြီးတော့ ကလေးတွေရှိတဲ့ နိုင်ငံခြားသားမိသားစုအများစုလိုပဲ ကျွန်တော်တို့ ပထမဆုံးလိုအပ်တဲ့အရာတွေထဲက တစ်ခုက ကလေးထိန်းတစ်ယောက်ပါ။",
    story_p2: "ကျွန်တော်တို့ ရက်သတ္တပတ်ပေါင်းများစွာ ရှာဖွေခဲ့ကြပါတယ်။ Facebook အဖွဲ့တွေဟာ ရှုပ်ထွေးနေတယ်လို့ ခံစားရပါတယ် — ပို့စ်တွေ အဆုံးမရှိ၊ ပြန်ကြားချက်တွေ ဒါဇင်ပေါင်းများစွာ၊ ဘယ်သူက တကယ်ပြောနေလဲဆိုတာ မသိနိုင်တော့ပါဘူး။ မက်ဆေ့ချ်တစ်ဝက်လောက်က ကျွန်တော်တို့ စစ်ဆေးဖို့ ဘယ်တုန်းကမှ မစဉ်းစားခဲ့တဲ့ \"မက်ဆေ့ချ်တောင်းဆိုမှုများ\" ဖိုင်တွဲထဲကို ပျောက်ကွယ်သွားခဲ့ပါတယ်။ အေဂျင်စီအတော်များများကို မေးမြန်းစုံစမ်းမှုတွေ ပို့ပြီး အဖြေရဖို့ ရက်ပေါင်းများစွာ စောင့်ခဲ့ပေမယ့် နောက်ဆုံးမှာတော့ ကျွန်တော်တို့ဒေသမှာ ဘယ်သူမှ မရှိသေးပါဘူး။",
    story_p3: "လျှောက်လွှာတွေ ရောက်လာတဲ့အခါ တကယ်တမ်း သတင်းအချက်အလက်တွေ ဘာမှ မပါလာတတ်ပါဘူး။ နောက်ခံလည်း မရှိ၊ ဓာတ်ပုံလည်း မရှိ၊ အဲဒီလူက ကလေးတွေကို ပြုစုစောင့်ရှောက်ဖူးလားဆိုတာလည်း မသိပါဘူး။ အသေးစိတ် ပရိုဖိုင်တွေနဲ့ ကျွန်တော်တို့ရဲ့ နေ့စဉ်ဘဝရဲ့ အစိတ်အပိုင်းတစ်ခု ဖြစ်လာနိုင်တဲ့ လူတွေနဲ့ ပိုမိုတိုက်ရိုက် ချိတ်ဆက်နိုင်မယ့် နည်းလမ်းကို ကျွန်တော်တို့ လိုချင်ခဲ့ပါတယ်။",
    story_p4: "အိမ်အကူတစ်ယောက်တင် မဟုတ်ပါဘူး။ ကျွန်မတို့ရဲ့ ရေကူးကန်နဲ့ ဥယျာဉ်အတွက် ဥယျာဉ်မှူးတစ်ယောက်နဲ့ ကလေးတွေအတွက် ကျူရှင်ဆရာတစ်ယောက်ကိုလည်း ရှာနေခဲ့တာပါ။ ရှာဖွေမှုတိုင်းက အရင်လိုပဲ ရှုပ်ထွေးမှုတွေပဲ ဖြစ်နေပြန်တယ်။ ကျွန်မတို့ တွေးနေမိတာက- ကျွန်မတို့ နေထိုင်ခဲ့တဲ့ တခြားနိုင်ငံတွေမှာ ဒီအတွက် သင့်တော်တဲ့ ပလက်ဖောင်းတွေ ရှိတယ်။ ဘာလို့ ဒီမှာ မရှိရမှာလဲ။",
    story_p5: "ဒါကြောင့် ကျွန်တော်တို့ တစ်ခု တည်ဆောက်ခဲ့ပါတယ်။",

    values_title: "ကျွန်တော်တို့ ပြင်ချင်ခဲ့တာက",
    val1_h: "တိုက်ရိုက်ဆက်သွယ်ပါ",
    val1_p: "သင့်အိမ်သို့ ကြိုဆိုသူနှင့် သင့်အိမ်ကြားတွင် ကြားခံမရှိပါ။ အိမ်အကူများထံ တိုက်ရိုက်စာပို့ပြီး သင့်အတွက် အရေးကြီးသော မေးခွန်းများကို မေးမြန်းကာ သင်ကိုယ်တိုင် ဆုံးဖြတ်ပါ။",
    val2_h: "လူတိုင်းအတွက် အခမဲ့",
    val2_p: "စာရင်းသွင်းခ၊ စာရင်းသွင်းခ၊ ကော်မရှင် မရှိပါ။ မိသားစုများနှင့် အိမ်အကူနှစ်ဦးစလုံးသည် ThaiHelper ကို အခမဲ့အသုံးပြုကြသည် - အိမ်အကူတစ်ဦး အလုပ်မှရရှိသော ဘတ်ငွေတိုင်းသည် ၎င်းတို့နှင့်အတူ ရှိနေမည်ဖြစ်သည်။",
    val3_h: "အတည်ပြုထားသော ပရိုဖိုင်များ",
    val3_p: "အကောင့်တိုင်းကို အသက်မဝင်ခင် အီးမေးလ်ဖြင့် အတည်ပြုထားပါသည်။ အတုအယောင်မက်ဆေ့ချ်များ၊ မိသားစုအယောင်ဆောင်သူများ၊ အချက်အလက်များမပါဘဲ ပရိုဖိုင်များ စုစည်းထားခြင်း မရှိပါ။",
    val4_h: "ပရိုဖိုင်အစစ်အမှန်များ၊ သတင်းအချက်အလက်အစစ်အမှန်များ",
    val4_p: "ဓာတ်ပုံများ၊ အတွေ့အကြုံများ၊ ဘာသာစကားများ၊ ကိုးကားချက်များ၊ အသိအမှတ်ပြုလက်မှတ်များ — ဆုံးဖြတ်ချက်ချရန် သင်အမှန်တကယ်လိုအပ်သောအရာများ။ Facebook မှတ်ချက်တစ်ခုတည်းမှ ခန့်မှန်းစရာမလိုတော့ပါ။",

    family_title: "ဒါက ကျွန်တော်တို့အတွက် ဘာကြောင့် အရေးကြီးတာလဲ",
    family_p1: "ကျွန်တော်တို့က မျက်နှာမဲ့ကုမ္ပဏီမဟုတ်ပါဘူး။ ထိုင်းနိုင်ငံမှာနေထိုင်တဲ့ မိသားစုတစ်စုဖြစ်ပြီး ကျွန်တော်တို့ကိုယ်တိုင်အတွက် ဖြေရှင်းချက်တစ်ခုတည်ဆောက်ဖို့ လုံလောက်တဲ့အထိ စိတ်ပျက်ခဲ့ရပါတယ်။ ပြီးရင် တူညီတဲ့အခြေအနေမှာရှိနေတဲ့ လူတိုင်းအတွက်ပါ။",
    family_p2: "ThaiHelper မှာရှိတဲ့ လုပ်ဆောင်ချက်တိုင်းဟာ ကျွန်တော်တို့ကိုယ်တိုင် လိုအပ်လို့ ဖြစ်ပေါ်လာတာပါ။ အမျိုးအစားစစ်ထုတ်ကိရိယာတွေ၊ မက်ဆေ့ချ်ပို့ကိရိယာတွေ၊ အတည်ပြုချက်တွေ၊ တိုက်ရိုက်ဆက်သွယ်ခြင်း — ဒါတွေအားလုံးက ကျွန်တော်တို့ရဲ့ ကလေးတွေ၊ ကိုယ်ပိုင်အိမ်၊ ကိုယ်ပိုင်ဥယျာဉ်အတွက် ရှာဖွေမှုတွေကနေ လာတာပါ။",
    family_p3: "ThaiHelper က ကျွန်တော်တို့ ဖြတ်သန်းခဲ့ရတဲ့ ရက်သတ္တပတ်တွေနဲ့ မရေမရာမှုတွေကို သက်သာစေမယ်လို့ မျှော်လင့်ပါတယ်။ ထိုင်းနိုင်ငံတစ်ဝှမ်းက အံ့သြဖွယ်ကောင်းတဲ့ အိမ်အကူတွေအတွက် အလုပ်လုပ်ဖို့ ကောင်းမွန်တဲ့ မိသားစုတွေကို ရှာဖွေဖို့ ပိုမိုတရားမျှတတဲ့ နည်းလမ်းတစ်ခု ပေးစွမ်းနိုင်မယ်လို့ မျှော်လင့်ပါတယ်။",

    cta_h2: "စတင်ရန် အဆင်သင့်ဖြစ်ပြီလား။",
    cta_p: "အကူအညီရှာနေတာပဲဖြစ်ဖြစ်၊ အလုပ်ရှာနေတာပဲဖြစ်ဖြစ် — ကြိုဆိုပါတယ်။ သင်ဒီမှာရှိနေလို့ ကျွန်တော်တို့ ဝမ်းသာပါတယ်။",
    cta_btn_emp: "ကျွန်တော်/ကျွန်မ အလုပ်ခန့်နေပါတယ်",
    cta_btn_helper: "ကျွန်တော်က အကူအညီပေးသူပါ",

    // Footer
    footer_desc: "ThaiHelper သည် ထိုင်းနိုင်ငံရှိ မိသားစုများနှင့် နိုင်ငံခြားသားများကို ယုံကြည်စိတ်ချရသော အိမ်ထောင်စုဝန်ထမ်းများနှင့် ချိတ်ဆက်ပေးသည်။",
    footer_product: "ထုတ်ကုန်", footer_find: "အကျိုးကျေးဇူးများ", footer_hire: "အမျိုးအစားများ", footer_pricing: "ဈေးနှုန်း", footer_employers: "မိသားစုများအတွက်",
    footer_company: "ကုမ္ပဏီ", footer_contact: "ဆက်သွယ်ရန်", footer_line: "လိုင်း", footer_about: "အကြောင်း", footer_press: "သတင်းစာ", footer_faq: "အမြဲမေးလေ့ရှိသောမေးခွန်းများ",
    footer_legal: "ဥပဒေရေးရာ", footer_privacy: "ကိုယ်ရေးအချက်အလက်မူဝါဒ", footer_terms: "ဝန်ဆောင်မှုစည်းကမ်းချက်များ",
    footer_disclaimer: "ThaiHelper.app ကို အခမဲ့အသုံးပြုနိုင်ပါသည်။ ကျွန်ုပ်တို့သည် အလုပ်ခန့်ထားရေးအေဂျင်စီမဟုတ်သလို အလုပ်နေရာချထားရေးဝန်ဆောင်မှုများကိုလည်း မပေးဆောင်ပါ။ ထိုင်းအလုပ်သမားနှင့် လူဝင်မှုကြီးကြပ်ရေးဥပဒေများကို လိုက်နာခြင်းသည် အသုံးပြုသူများ၏ တစ်ဦးတည်းသောတာဝန်ဖြစ်သည်။",
  },

};

export default function About() {
  const { lang } = useLang();
  const t = T[lang] || T.en;

  return (
    <>
      <SEOHead
        title={t.page_title}
        description={t.meta_desc}
        path="/about"
        lang={lang}
        jsonLd={[
          getBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'About', path: '/about' },
          ]),
          getSpeakableSchema('/about'),
        ]}
      />

      <div className="min-h-screen bg-background text-on-background font-sans">
        {/* UTILITY TOP BAR — audience switch */}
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

        {/* NAV — mirrors landing page */}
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
              { href: '/work-permit-wizard',  label: t.nav_wizard },
              { href: '/directory',           label: t.nav_directory },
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
              <span className="inline-block text-xs font-bold uppercase tracking-[0.2em] text-primary mb-3">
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

          {/* STORY */}
          <section className="px-6 pb-16">
            <div className="max-w-3xl mx-auto">
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 md:p-12">
                <h2 className="text-2xl md:text-3xl font-extrabold font-headline text-on-background mb-6">
                  {t.story_title}
                </h2>
                <div className="space-y-5 text-base md:text-lg text-on-surface-variant leading-relaxed">
                  <p>{t.story_p1}</p>
                  <p>{t.story_p2}</p>
                  <p>{t.story_p3}</p>
                  <p>{t.story_p4}</p>
                  <p className="text-xl md:text-2xl font-bold text-primary pt-2">{t.story_p5}</p>
                </div>
              </div>
            </div>
          </section>

          {/* VALUES */}
          <section className="px-6 py-16 bg-surface-container-low">
            <div className="max-w-5xl mx-auto">
              <h2 className="text-3xl md:text-4xl font-extrabold font-headline text-center mb-12">
                {t.values_title}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[
                  { h: t.val1_h, p: t.val1_p },
                  { h: t.val2_h, p: t.val2_p },
                  { h: t.val3_h, p: t.val3_p },
                  { h: t.val4_h, p: t.val4_p },
                ].map((v, i) => (
                  <div key={i} className="bg-white rounded-2xl border border-slate-200 p-6 md:p-7 hover:border-primary/30 hover:shadow-md transition-all">
                    <h3 className="text-lg md:text-xl font-bold font-headline text-on-background mb-2">{v.h}</h3>
                    <p className="text-sm md:text-base text-on-surface-variant leading-relaxed">{v.p}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* WHY IT MATTERS */}
          <section className="px-6 py-16">
            <div className="max-w-3xl mx-auto text-center">
              <h2 className="text-3xl md:text-4xl font-extrabold font-headline mb-8">
                {t.family_title}
              </h2>
              <div className="space-y-5 text-base md:text-lg text-on-surface-variant leading-relaxed text-left">
                <p>{t.family_p1}</p>
                <p>{t.family_p2}</p>
                <p>{t.family_p3}</p>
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
                  href="/employer-register"
                  className="inline-block px-8 py-3.5 rounded-2xl bg-gradient-to-br from-primary to-primary-container text-white font-bold text-base shadow-xl shadow-primary/20 hover:scale-105 transition-transform"
                >
                  {t.cta_btn_emp}
                </Link>
                <Link
                  href="/register"
                  className="inline-block px-8 py-3.5 rounded-2xl bg-white border-2 border-primary text-primary font-bold text-base hover:bg-primary/5 transition-colors"
                >
                  {t.cta_btn_helper}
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
