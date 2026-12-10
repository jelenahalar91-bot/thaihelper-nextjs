/**
 * /legal — who may legally work in a Thai household, and who may not.
 *
 * Exists because both of the loudest claims about this are wrong, and we
 * get accused of running a scam on the back of the first one:
 *
 *   (a) "Only Thai nationals may work as nannies or housekeepers."
 *       False — the MOU route for Myanmar and Laos is real and carries
 *       several hundred thousand workers. (Cambodia is on the same treaty
 *       list but closed to new admissions since Nov 2025 — see law5.)
 *   (b) "Any foreigner can get a household work permit through an agent."
 *       Also false — for every other nationality no such permit exists.
 *
 * The page is deliberately link-friendly: it is the URL to drop under a
 * Facebook comment. Same legal position as lib/wizard-logic.js and
 * lib/work-permit-guidance.js — update all three together.
 */

import Link from 'next/link';
import BrandWordmark from '@/components/BrandWordmark';
import LegalDisclaimer from '@/components/LegalDisclaimer';
import { Scale, CheckCircle2, XCircle, AlertTriangle, FileText, ArrowRight } from 'lucide-react';
import SEOHead, { getBreadcrumbSchema, getFAQSchema, getSpeakableSchema } from '@/components/SEOHead';
import LangSwitcher from '@/components/LangSwitcher';
import { MobileMenu, ResourcesDropdown } from '@/components/MobileMenu';
import { useLang } from './_app';

// English FAQ drives the FAQPage schema — keep the answers self-contained
// so an AI Overview can quote one without the surrounding page.
const FAQS = [
  {
    question: 'Can foreigners legally work as nannies or housekeepers in Thailand?',
    answer: 'Some can. Household work is open to foreigners only through a government-to-government labour MOU, and Thailand has household-work MOUs with Myanmar, Laos and Cambodia. Nationals of Myanmar and Laos can be employed by a private family on an MOU work permit, and several hundred thousand migrant workers are employed in Thailand this way. It is a common misconception that domestic work is reserved for Thai nationals only — it is not. Cambodia is currently the exception: the MOU exists but Thailand has admitted no new Cambodian workers since November 2025.',
  },
  {
    question: 'Can a Filipino nanny legally work in Thailand?',
    answer: 'Not for a private family doing household work. Thailand has no domestic-worker MOU with the Philippines, so no household work permit can be issued. The Non-Immigrant B alternative requires the employer to be a registered Thai company with 2 million THB of paid-up capital and four Thai employees per foreign hire, which a household is not. Teaching and tutoring is the category where a lawful route exists for Filipino nationals, but the permit must be held by a school, language centre or tutoring company rather than by the family.',
  },
  {
    question: 'Can a Cambodian helper still work in Thailand in 2026?',
    answer: 'Only if they already hold a valid work permit, and only until it expires. Thailand has admitted no new Cambodian workers since November 2025, when the government suspended the extension policy covering roughly 100,000 of them after a landmine injured a Thai soldier. In March 2026 the Ministry of Labour confirmed that no new Cambodian workers would be admitted and only existing permit holders would be managed, and it has since repeated that there is no policy to reopen the border. Renewals for Cambodian nationals were put on hold while Lao, Myanmar and Vietnamese renewals continued, and the Cabinet extension of 14 July 2026 running to 11 December 2027 covers those three nationalities but not Cambodia. Most Cambodian MOU workers are finishing four-year terms that expire between November 2025 and December 2026; those who renewed after 13 February 2025 are covered to 13 February 2027, with one further renewal possible to 13 February 2029.',
  },
  {
    question: 'Does the Thailand–Sri Lanka labour agreement allow Sri Lankan nannies or housekeepers?',
    answer: 'No. Thailand signed a labour MOU and an employment agreement with Sri Lanka on 14 September 2026 covering an initial 10,000 workers on two-year contracts, and frameworks with Nepal and Bangladesh have been announced for 2027. The announced sectors are construction, manufacturing and agriculture. Household work is not among them, so a private family still cannot obtain a work permit for a Sri Lankan, Nepali or Bangladeshi domestic worker.',
  },
  {
    question: 'Which occupations are completely closed to foreigners in Thailand?',
    answer: 'List 1 of the Ministry of Labour notification of 1 April 2020 reserves a set of occupations for Thai nationals absolutely, with no permit available to any foreigner. The one that matters most for household hiring is driving a motor vehicle — the only carve-outs are international aircraft piloting and forklift operation. A Burmese helper holding a valid MOU household work permit still cannot lawfully drive for the family.',
  },
  {
    question: 'Can a private family in Thailand sponsor a work permit?',
    answer: 'Only through the MOU route for household workers from Myanmar or Laos (Cambodia is on the same treaty list but closed to new workers since November 2025). For every other permit type the employer must be a registered Thai company meeting the capital and Thai-staffing requirements, so a household cannot sponsor a Non-Immigrant B visa. Narrow exceptions exist for diplomatic households, BOI-promoted employers and genuinely skilled tutor, governess or household-manager roles under a registered Thai employer.',
  },
  {
    question: 'Do I have to pay social security for a nanny or housekeeper in Thailand?',
    answer: 'Not yet, but it is coming. Household staff have long been excluded from Thailand\u2019s compulsory social security system. On 25 August 2026 the Cabinet approved in principle a draft Royal Decree that removes that exclusion and brings nannies, housekeepers, cooks, gardeners and family drivers into Section 33 coverage, for Thai and foreign employees alike. It is not in force: the Council of State must complete its review, the decree must be published in the Royal Gazette and a 180-day transition period follows. Once it applies, the employer contributes 5 per cent of wages within the 1,650 to 17,500 THB band, which is roughly 9,000 THB a year on a 15,000 THB salary.',
  },
  {
    question: 'What are the penalties for employing a helper without a work permit in Thailand?',
    answer: 'Under the Royal Decree on Foreign Workers Management B.E. 2560, the employer faces 10,000 to 100,000 THB per worker, multiplied by the number of workers found, with heavier penalties and a three-year ban on hiring foreigners for repeat offences. The worker faces 5,000 to 50,000 THB, deportation and a two-year bar on reapplying for a work permit. The Labour Ministry ordered nationwide inspections in May 2026.',
  },
  {
    question: 'Does ThaiHelper check whether a helper has a valid work permit?',
    answer: 'No. ThaiHelper verifies email addresses, not documents. Helpers can state their own work-permit status on their profile and that is what you see — it is self-reported. Always ask to see the actual permit before hiring, and use the free Work Permit Wizard at thaihelper.app/work-permit-wizard to check which route applies to your candidate.',
  },
];

const T = {
  en: {
    page_title: 'Who Can Legally Work in a Thai Household? — Work Permit Rules 2026 | ThaiHelper',
    meta_desc: 'The honest answer on Thai work-permit rules for household staff: domestic work is NOT Thai-only — Myanmar, Laos and Cambodia have MOU routes. But for Filipino, Vietnamese and Western nationals no household permit exists, and driving is closed to every foreigner.',
    nav_employers: 'For Families',
    nav_browse_helpers: 'Browse Helpers',
    nav_about: 'About',
    nav_faq_link: 'FAQ',
    nav_blog: 'Blog',
    nav_login: 'Login',
    nav_resources: 'Resources',
    nav_cta: 'Register – Free',

    hero_eyebrow: 'Work Permit Rules',
    hero_h1: 'Who can legally work in a Thai household?',
    hero_sub: 'Two claims get made constantly, and both are wrong. Here is the actual rule, the law it comes from and what it means for your hire.',

    myths_title: 'The two things everybody gets wrong',
    myth1_label: 'Claim',
    myth1_q: '"Only Thai nationals may work as nannies, maids or carers. Anything else is illegal."',
    myth1_a: 'Wrong. Thailand runs bilateral labour MOUs with Myanmar, Laos and Cambodia, and household work is exactly what they cover — Myanmar and Laos are open to new workers today, Cambodia is not. Several hundred thousand migrant workers are employed in Thai households on valid MOU permits. A Burmese nanny with her permit in order is as lawful as a Thai one.',
    myth2_q: '"Any foreigner can get a nanny work permit — just use a visa agent."',
    myth2_a: 'Also wrong, and this is the more expensive mistake. Outside those three nationalities no household work permit can be issued to a private family. The Non-Immigrant B route people are sold requires a registered Thai company with 2 million THB of paid-up capital and four Thai employees per foreign hire. A household is not that, and no agent can make it one.',

    table_title: 'What applies to whom',
    table_intro: 'Three columns, because the answer differs by task as well as by nationality. "Household work" means nanny, housekeeper, cook, carer, gardener or pet care inside a private home.',
    th_nat: 'Nationality',
    th_household: 'Household work',
    th_driving: 'Driving',
    th_tutoring: 'Tutoring / teaching',
    rows: [
      {
        nat: 'Thai',
        household: { ok: 'yes', text: 'Yes — no work permit needed at all' },
        driving:   { ok: 'yes', text: 'Yes — a valid Thai driving licence is all you check' },
        tutoring:  { ok: 'yes', text: 'Yes' },
      },
      {
        nat: 'Myanmar, Laos',
        household: { ok: 'yes', text: 'Yes — through the MOU work permit. Roughly 15,000–50,000 THB all-in, 3–6 months for a first-time import' },
        driving:   { ok: 'no',  text: 'No — closed to every foreigner, even with a valid household permit' },
        tutoring:  { ok: 'partial', text: 'Only through an employing school, language centre or company' },
      },
      {
        nat: 'Cambodia',
        household: { ok: 'partial', text: 'The MOU covers household work, but no new Cambodian workers have been admitted since November 2025 and renewals are on hold. Someone already holding a valid permit may be employable until it expires; nobody new can enter' },
        driving:   { ok: 'no',  text: 'No' },
        tutoring:  { ok: 'partial', text: 'Only through an employing school, language centre or company' },
      },
      {
        nat: 'Philippines, Vietnam, India, Nepal, Sri Lanka',
        household: { ok: 'no', text: 'No permit can be issued to a private family — no MOU covers these nationalities' },
        driving:   { ok: 'no', text: 'No' },
        tutoring:  { ok: 'partial', text: 'Yes, but the permit is held by the school or company, never by the family' },
      },
      {
        nat: 'Western and all other nationalities',
        household: { ok: 'no', text: 'No permit can be issued to a private family' },
        driving:   { ok: 'no', text: 'No' },
        tutoring:  { ok: 'partial', text: 'Yes, but the permit is held by the school or company, never by the family' },
      },
    ],
    table_note: 'Narrow exceptions sit outside this table: diplomatic households are statutorily exempt, BOI-promoted employers have their own framework and a genuinely skilled tutor, governess or household-manager role can be sponsored by a registered Thai employer where the role matches the permit category in substance rather than only in wording. Those are conversations with an immigration lawyer, not shortcuts.',

    law_title: 'Where these rules come from',
    law1_h: 'The 2020 notification',
    law1_p: 'The Ministry of Labour notification of 1 April 2020, made under the Royal Decree on Foreign Workers Management B.E. 2560 (2017), replaced the old 39-item list from 1979 with 40 occupations across four lists. List 1 is reserved for Thai nationals absolutely. The list that covers household and manual work is open to foreigners only under a government-to-government MOU.',
    law2_h: 'The MOUs — and why Cambodia is now the exception',
    law2_p: 'Thailand signed bilateral labour MOUs with Laos (2002), Cambodia (2003) and Myanmar (2003), renewed in 2015–2016. These are what make a foreign household worker possible at all. Vietnam sits inside the wider CLMV framework but for fishery and construction, not household work. Cambodia is the case where the treaty text no longer gives the real answer: after a landmine injured a Thai soldier in November 2025 the government suspended the extension policy covering some 100,000 Cambodian workers, and in March 2026 the Ministry of Labour confirmed that no new Cambodian workers would be admitted and only existing permit holders managed. Renewals for Cambodians were put on hold while Lao, Myanmar and Vietnamese renewals continued, and the Cabinet extension of 14 July 2026 to 11 December 2027 covers those three countries but not Cambodia.',
    law3_h: 'Driving, specifically',
    law3_p: 'Driving a motor vehicle sits on List 1 — absolutely reserved, with the only carve-outs being international aircraft piloting and forklift operation. There is no permit, visa or MOU that opens it. Re-describing the job as "personal assistant" does not help: a work permit authorises the work actually performed, not the job title on the form.',
    law4_h: 'Enforcement in 2026',
    law4_p: 'After a raid on an unlicensed school in Koh Phangan on 1 May 2026, the Labour Minister ordered nationwide inspections of foreign-worker permits. Penalties under Section 102 of the Royal Decree: 10,000–100,000 THB per worker for the employer, multiplied by the number of workers found; 5,000–50,000 THB, deportation and a two-year bar for the worker.',

    law5_h: 'Sri Lanka, Nepal, Bangladesh — not a household route',
    law5_p: 'Thailand signed a labour MOU and an employment agreement with Sri Lanka on 14 September 2026 for an initial 10,000 workers on two-year contracts, and frameworks with Nepal and Bangladesh have been announced for 2027. This gets cited as evidence that Thailand is opening up to more nationalities, and for construction, manufacturing and agriculture it is. Household work is not among the announced sectors, so for a family hiring a nanny, housekeeper or carer nothing has changed. We will update this page if the implementing rules add domestic service.',

    law6_h: 'Coming separately: social security for household staff',
    law6_p: 'Not a work-permit question, but the other obligation families ask about. On 25 August 2026 the Cabinet approved in principle a draft Royal Decree bringing household staff — nanny, housekeeper, cook, gardener, family driver — into compulsory social security under Section 33, removing an exclusion that has stood for decades. It covers Thai and foreign employees alike, provided the worker holds valid documents. It is not in force: the Council of State must finish its review, it must be published in the Royal Gazette and a 180-day transition follows. When it does land, the employer contributes 5 % of wages within the 1,650–17,500 THB band, roughly 9,000 THB a year on a 15,000 THB salary.',

    law7_h: 'Proposed but not yet law: an extension to February 2029',
    law7_p: 'On 6 November 2026 the Committee on Foreign Worker Management Policy approved in principle extending the permits of more than 2.3 million migrant workers to 13 February 2029, together with one-year work rights for migrants currently without status. It has not gone to Cabinet, so none of it is law. It is worth keeping separate from the deadline families are actually facing: the proposal concerns permits expiring on 13 February and 31 March 2027, while workers whose permission ends on 11 December 2026 still have to have their renewal filed by that day. A proposal about 2029 changes nothing about this December.',

    fair_title: 'Who actually carries the risk',
    fair_p: 'Worth saying plainly, because it shapes the decision: the penalties are not symmetrical. A family that hires without permission pays a fine. The helper loses her livelihood, is deported and cannot reapply for a work permit for two years. If you are weighing whether to hire into the gap, that asymmetry belongs in the calculation.',

    us_title: 'What ThaiHelper does and does not do',
    us1_h: 'We list, we do not place',
    us1_p: 'ThaiHelper is a listings and messaging platform. We are not an agency and not a recruiter. We do not place workers, arrange permits or sign anything on either side.',
    us2_h: 'Work-permit status is self-reported',
    us2_p: 'Helpers state their own status on their profile. We verify email addresses, not documents — we have never claimed otherwise. Always ask to see the actual permit before you hire.',
    us3_h: 'Some listed helpers have no lawful route',
    us3_p: 'Our directory reflects the market, and the market includes people for whom no household permit exists. We would rather show you that and explain it than quietly pretend the problem is not there.',
    us4_h: 'Compliance is the employer\'s duty',
    us4_p: 'Under Thai law the obligation to check permission to work sits with the employer — the family. Nothing on this platform transfers that, and no platform could.',

    cta_h2: 'Check your specific candidate',
    cta_p: 'Five questions, no signup. The wizard tells you which route applies, what it costs and how long it takes.',
    cta_btn_wizard: 'Open the Work Permit Wizard',
    cta_btn_browse: 'Browse Thai helpers',
    cta_guide: 'Or read the full work-permit guide for families',

    faq_title: 'Frequently asked questions',

    footer_desc: 'ThaiHelper connects families and expats in Thailand with trusted household staff.',
    footer_product: 'Product', footer_employers: 'For Families', footer_hire: 'Categories',
    footer_company: 'Company', footer_contact: 'Contact', footer_about: 'About', footer_press: 'Press', footer_faq: 'FAQ',
    footer_legal: 'Legal', footer_privacy: 'Privacy Policy', footer_terms: 'Terms of Service',
    footer_disclaimer: 'ThaiHelper.app is free to use. We are not a recruitment agency and do not provide placement services. Compliance with Thai labour and immigration law is the sole responsibility of the user.',
  },

  th: {
    page_title: 'ใครทำงานบ้านในประเทศไทยได้บ้างตามกฎหมาย? — กฎใบอนุญาตทำงาน 2569 | ThaiHelper',
    meta_desc: 'คำตอบที่ตรงไปตรงมาเรื่องใบอนุญาตทำงานสำหรับงานบ้าน: งานบ้านไม่ได้สงวนไว้สำหรับคนไทยเท่านั้น — เมียนมา ลาว และกัมพูชามีช่องทาง MOU แต่สำหรับสัญชาติฟิลิปปินส์ เวียดนาม และชาติตะวันตกไม่มีใบอนุญาตงานบ้าน และงานขับรถปิดสำหรับคนต่างด้าวทุกคน',
    nav_employers: 'สำหรับครอบครัว',
    nav_browse_helpers: 'ดูผู้ช่วย',
    nav_about: 'เกี่ยวกับเรา',
    nav_faq_link: 'คำถามที่พบบ่อย',
    nav_blog: 'บล็อก',
    nav_login: 'เข้าสู่ระบบ',
    nav_resources: 'แหล่งข้อมูล',
    nav_cta: 'สมัคร – ฟรี',

    hero_eyebrow: 'กฎใบอนุญาตทำงาน',
    hero_h1: 'ใครทำงานบ้านในประเทศไทยได้บ้างตามกฎหมาย?',
    hero_sub: 'มีคำกล่าวอ้างสองข้อที่ได้ยินบ่อยมาก และทั้งสองข้อผิด นี่คือกฎที่แท้จริง ที่มาทางกฎหมาย และความหมายต่อการจ้างงานของคุณ',

    myths_title: 'สองเรื่องที่เข้าใจผิดกันมากที่สุด',
    myth1_label: 'คำกล่าวอ้าง',
    myth1_q: '"เฉพาะคนไทยเท่านั้นที่ทำงานพี่เลี้ยงเด็ก แม่บ้าน หรือผู้ดูแลได้ นอกนั้นผิดกฎหมายทั้งหมด"',
    myth1_a: 'ไม่ถูกต้อง ประเทศไทยมีบันทึกความเข้าใจ (MOU) ด้านแรงงานกับเมียนมา ลาว และกัมพูชา ซึ่งครอบคลุมงานบ้านโดยตรง โดยเมียนมาและลาวยังเปิดรับแรงงานใหม่ ส่วนกัมพูชาไม่เปิดแล้ว มีแรงงานข้ามชาติหลายแสนคนทำงานในครัวเรือนไทยด้วยใบอนุญาตตาม MOU ที่ถูกต้อง พี่เลี้ยงชาวเมียนมาที่มีใบอนุญาตครบถ้วนถูกกฎหมายเช่นเดียวกับคนไทย',
    myth2_q: '"คนต่างชาติคนไหนก็ขอใบอนุญาตทำงานพี่เลี้ยงได้ แค่ใช้บริการเอเจนซี่วีซ่า"',
    myth2_a: 'ก็ไม่ถูกต้องเช่นกัน และเป็นความเข้าใจผิดที่แพงกว่า นอกเหนือจากสามสัญชาตินั้น ไม่มีใบอนุญาตทำงานบ้านใดที่ออกให้ครอบครัวผู้ว่าจ้างได้ ช่องทาง Non-Immigrant B ที่มักถูกเสนอขายต้องมีบริษัทไทยจดทะเบียนที่มีทุนชำระแล้ว 2 ล้านบาท และลูกจ้างคนไทย 4 คนต่อคนต่างด้าว 1 คน ครอบครัวไม่เข้าเงื่อนไขนี้ และไม่มีเอเจนซี่ใดทำให้เข้าได้',

    table_title: 'ใครทำอะไรได้บ้าง',
    table_intro: 'แบ่งเป็นสามคอลัมน์ เพราะคำตอบขึ้นอยู่กับทั้งประเภทงานและสัญชาติ "งานบ้าน" หมายถึงพี่เลี้ยงเด็ก แม่บ้าน แม่ครัว ผู้ดูแล คนสวน หรือดูแลสัตว์เลี้ยงภายในบ้านส่วนตัว',
    th_nat: 'สัญชาติ',
    th_household: 'งานบ้าน',
    th_driving: 'งานขับรถ',
    th_tutoring: 'สอนพิเศษ / การสอน',
    rows: [
      {
        nat: 'ไทย',
        household: { ok: 'yes', text: 'ได้ — ไม่ต้องมีใบอนุญาตทำงาน' },
        driving:   { ok: 'yes', text: 'ได้ — ตรวจแค่ใบขับขี่ไทยที่ยังไม่หมดอายุ' },
        tutoring:  { ok: 'yes', text: 'ได้' },
      },
      {
        nat: 'เมียนมา ลาว',
        household: { ok: 'yes', text: 'ได้ — ผ่านใบอนุญาตทำงานระบบ MOU ประมาณ 15,000–50,000 บาทรวมทุกอย่าง ใช้เวลา 3–6 เดือนสำหรับการนำเข้าครั้งแรก' },
        driving:   { ok: 'no',  text: 'ไม่ได้ — ปิดสำหรับคนต่างด้าวทุกคน แม้มีใบอนุญาตทำงานบ้านที่ถูกต้อง' },
        tutoring:  { ok: 'partial', text: 'ได้เฉพาะผ่านโรงเรียน สถาบันสอนภาษา หรือบริษัทที่เป็นนายจ้าง' },
      },
      {
        nat: 'กัมพูชา',
        household: { ok: 'partial', text: 'MOU ครอบคลุมงานบ้าน แต่ไทยไม่รับแรงงานกัมพูชาเข้ามาใหม่ตั้งแต่พฤศจิกายน 2568 และการต่ออายุถูกพักไว้ ผู้ที่ถือใบอนุญาตที่ยังไม่หมดอายุอาจจ้างได้จนกว่าจะหมดอายุ แต่ไม่มีการรับคนใหม่' },
        driving:   { ok: 'no',  text: 'ไม่ได้' },
        tutoring:  { ok: 'partial', text: 'ได้เฉพาะผ่านโรงเรียน สถาบันสอนภาษา หรือบริษัทที่เป็นนายจ้าง' },
      },
      {
        nat: 'ฟิลิปปินส์ เวียดนาม อินเดีย เนปาล ศรีลังกา',
        household: { ok: 'no', text: 'ไม่ได้ — ไม่มี MOU ครอบคลุมสัญชาติเหล่านี้ ครอบครัวจึงขอใบอนุญาตให้ไม่ได้' },
        driving:   { ok: 'no', text: 'ไม่ได้' },
        tutoring:  { ok: 'partial', text: 'ได้ แต่ใบอนุญาตต้องออกให้โรงเรียนหรือบริษัท ไม่ใช่ครอบครัว' },
      },
      {
        nat: 'ชาติตะวันตกและสัญชาติอื่นทั้งหมด',
        household: { ok: 'no', text: 'ไม่ได้ — ครอบครัวขอใบอนุญาตให้ไม่ได้' },
        driving:   { ok: 'no', text: 'ไม่ได้' },
        tutoring:  { ok: 'partial', text: 'ได้ แต่ใบอนุญาตต้องออกให้โรงเรียนหรือบริษัท ไม่ใช่ครอบครัว' },
      },
    ],
    table_note: 'มีข้อยกเว้นแคบๆ ที่อยู่นอกตารางนี้ ได้แก่ ครัวเรือนของคณะทูตซึ่งได้รับการยกเว้นตามกฎหมาย นายจ้างที่ได้รับการส่งเสริมจาก BOI ซึ่งมีกรอบของตนเอง และตำแหน่งที่ใช้ทักษะจริง เช่น ครูสอนพิเศษ พี่เลี้ยงผู้มีวุฒิ หรือผู้จัดการครัวเรือน ที่มีนายจ้างเป็นนิติบุคคลไทยจดทะเบียน โดยลักษณะงานต้องตรงกับประเภทใบอนุญาตจริง ไม่ใช่เพียงถ้อยคำ กรณีเหล่านี้ควรปรึกษาทนายความด้านตรวจคนเข้าเมือง',

    law_title: 'ที่มาของกฎเหล่านี้',
    law1_h: 'ประกาศปี 2563',
    law1_p: 'ประกาศกระทรวงแรงงาน ลงวันที่ 1 เมษายน 2563 ออกตามพระราชกำหนดการบริหารจัดการการทำงานของคนต่างด้าว พ.ศ. 2560 แทนที่บัญชี 39 รายการเดิมจากปี 2522 ด้วย 40 อาชีพแบ่งเป็น 4 บัญชี บัญชี 1 สงวนไว้สำหรับคนไทยโดยเด็ดขาด ส่วนบัญชีที่ครอบคลุมงานบ้านและงานกรรมกรเปิดให้คนต่างด้าวเฉพาะภายใต้ MOU ระหว่างรัฐบาลเท่านั้น',
    law2_h: 'ข้อตกลง MOU — และเหตุใดกัมพูชาจึงเป็นข้อยกเว้นในขณะนี้',
    law2_p: 'ประเทศไทยลงนาม MOU ด้านแรงงานกับลาว (2545) กัมพูชา (2546) และเมียนมา (2546) ต่ออายุในปี 2558–2559 ข้อตกลงเหล่านี้คือสิ่งที่ทำให้การจ้างคนต่างด้าวทำงานบ้านเป็นไปได้ ส่วนเวียดนามอยู่ในกรอบแรงงาน CLMV แต่สำหรับงานประมงและก่อสร้าง ไม่ใช่งานบ้าน กรณีกัมพูชาคือกรณีที่ตัวบทข้อตกลงไม่ได้ให้คำตอบที่ตรงกับความเป็นจริงอีกต่อไป หลังเหตุทุ่นระเบิดทำให้ทหารไทยบาดเจ็บเมื่อพฤศจิกายน 2568 รัฐบาลระงับมาตรการขยายเวลาที่ครอบคลุมแรงงานกัมพูชาราว 100,000 คน และในเดือนมีนาคม 2569 กระทรวงแรงงานยืนยันว่าจะไม่รับแรงงานกัมพูชาเข้ามาใหม่ และบริหารจัดการเฉพาะผู้ถือใบอนุญาตเดิม การต่ออายุสำหรับคนกัมพูชาถูกพักไว้ ขณะที่ลาว พม่า และเวียดนามยังต่ออายุได้ และมติคณะรัฐมนตรีวันที่ 14 กรกฎาคม 2569 ที่ขยายถึง 11 ธันวาคม 2570 ครอบคลุมสามประเทศนั้นแต่ไม่รวมกัมพูชา',
    law3_h: 'เรื่องงานขับรถโดยเฉพาะ',
    law3_p: 'งานขับขี่ยานยนต์อยู่ในบัญชี 1 สงวนไว้โดยเด็ดขาด ยกเว้นเพียงการขับอากาศยานระหว่างประเทศและการขับรถยก ไม่มีใบอนุญาต วีซ่า หรือ MOU ใดเปิดช่องให้ การเปลี่ยนชื่อตำแหน่งเป็น "ผู้ช่วยส่วนตัว" ไม่ช่วย เพราะใบอนุญาตทำงานอนุญาตตามงานที่ทำจริง ไม่ใช่ตามชื่อตำแหน่งในเอกสาร',
    law4_h: 'การบังคับใช้ในปี 2569',
    law4_p: 'หลังการเข้าตรวจค้นโรงเรียนที่ไม่ได้รับอนุญาตบนเกาะพะงันเมื่อวันที่ 1 พฤษภาคม 2569 รัฐมนตรีว่าการกระทรวงแรงงานสั่งการให้ตรวจสอบใบอนุญาตทำงานของคนต่างด้าวทั่วประเทศ บทลงโทษตามมาตรา 102: นายจ้างปรับ 10,000–100,000 บาทต่อคนต่างด้าวหนึ่งคน คูณจำนวนคนที่พบ ส่วนลูกจ้างปรับ 5,000–50,000 บาท ถูกส่งกลับประเทศ และห้ามยื่นขอใบอนุญาตใหม่เป็นเวลา 2 ปี',

    law5_h: 'ศรีลังกา เนปาล บังกลาเทศ — ไม่ใช่ช่องทางสำหรับงานบ้าน',
    law5_p: 'ไทยลงนาม MOU ด้านแรงงานและข้อตกลงการจ้างงานกับศรีลังกาเมื่อวันที่ 14 กันยายน 2569 สำหรับแรงงานชุดแรก 10,000 คน สัญญา 2 ปี และมีกรอบความร่วมมือกับเนปาลและบังกลาเทศที่ประกาศไว้สำหรับปี 2570 เรื่องนี้ถูกยกมาอ้างว่าไทยกำลังเปิดรับสัญชาติมากขึ้น ซึ่งเป็นจริงสำหรับงานก่อสร้าง การผลิต และเกษตรกรรม แต่งานบ้านไม่อยู่ในสาขาที่ประกาศ สำหรับครอบครัวที่จะจ้างพี่เลี้ยงเด็ก แม่บ้าน หรือผู้ดูแล จึงไม่มีอะไรเปลี่ยนแปลง เราจะอัปเดตหน้านี้หากระเบียบปฏิบัติเพิ่มงานรับใช้ในบ้านเข้าไป',

    law6_h: 'อีกเรื่องที่กำลังจะมา: ประกันสังคมสำหรับลูกจ้างทำงานบ้าน',
    law6_p: 'ไม่ใช่เรื่องใบอนุญาตทำงาน แต่เป็นภาระหน้าที่อีกข้อที่ครอบครัวมักถาม เมื่อวันที่ 25 สิงหาคม 2569 คณะรัฐมนตรีเห็นชอบในหลักการร่างพระราชกฤษฎีกาที่นำลูกจ้างทำงานบ้าน ได้แก่ พี่เลี้ยงเด็ก แม่บ้าน แม่ครัว คนสวน และคนขับรถประจำบ้าน เข้าสู่ระบบประกันสังคมภาคบังคับตามมาตรา 33 ซึ่งยกเลิกข้อยกเว้นที่มีมานานหลายสิบปี ครอบคลุมทั้งลูกจ้างคนไทยและคนต่างด้าวที่มีเอกสารถูกต้อง ขณะนี้ยังไม่มีผลบังคับใช้ ต้องผ่านสำนักงานคณะกรรมการกฤษฎีกา ประกาศในราชกิจจานุเบกษา และมีระยะเปลี่ยนผ่าน 180 วัน เมื่อมีผลบังคับใช้ นายจ้างจ่ายสมทบร้อยละ 5 ของค่าจ้างในช่วง 1,650–17,500 บาท หรือราว 9,000 บาทต่อปีสำหรับค่าจ้าง 15,000 บาท',

    law7_h: 'ข้อเสนอที่ยังไม่เป็นกฎหมาย: ขยายถึงกุมภาพันธ์ 2572',
    law7_p: 'เมื่อวันที่ 6 พฤศจิกายน 2569 คณะกรรมการนโยบายการบริหารจัดการการทำงานของคนต่างด้าว เห็นชอบในหลักการให้ขยายใบอนุญาตของแรงงานข้ามชาติกว่า 2.3 ล้านคนถึงวันที่ 13 กุมภาพันธ์ 2572 พร้อมให้สิทธิทำงาน 1 ปีแก่แรงงานที่ยังไม่มีสถานะถูกต้อง เรื่องนี้ยังไม่เข้าคณะรัฐมนตรี จึงยังไม่เป็นกฎหมาย และควรแยกออกจากกำหนดเวลาที่ครอบครัวกำลังเผชิญจริง ข้อเสนอนี้เกี่ยวกับใบอนุญาตที่สิ้นสุดวันที่ 13 กุมภาพันธ์ และ 31 มีนาคม 2570 ส่วนแรงงานที่สิทธิทำงานสิ้นสุดวันที่ 11 ธันวาคม 2569 ยังต้องยื่นต่ออายุภายในวันนั้น ข้อเสนอเรื่องปี 2572 ไม่เปลี่ยนแปลงอะไรเกี่ยวกับเดือนธันวาคมนี้',

    fair_title: 'ใครเป็นผู้แบกรับความเสี่ยงจริง',
    fair_p: 'ควรพูดตรงๆ เพราะมีผลต่อการตัดสินใจ: บทลงโทษไม่เท่ากัน ครอบครัวที่จ้างโดยไม่มีใบอนุญาตเสียค่าปรับ แต่ผู้ช่วยสูญเสียอาชีพ ถูกส่งกลับประเทศ และยื่นขอใบอนุญาตทำงานใหม่ไม่ได้เป็นเวลา 2 ปี หากคุณกำลังชั่งใจว่าจะจ้างหรือไม่ ความไม่เท่ากันนี้ควรอยู่ในการคำนวณด้วย',

    us_title: 'ThaiHelper ทำอะไรและไม่ทำอะไร',
    us1_h: 'เราเป็นพื้นที่ลงประกาศ ไม่ใช่ผู้จัดหางาน',
    us1_p: 'ThaiHelper เป็นแพลตฟอร์มลงประกาศและส่งข้อความ เราไม่ใช่เอเจนซี่หรือผู้จัดหางาน เราไม่จัดหาคนงาน ไม่ดำเนินการขอใบอนุญาต และไม่ลงนามเอกสารแทนฝ่ายใด',
    us2_h: 'สถานะใบอนุญาตทำงานเป็นข้อมูลที่ผู้ช่วยแจ้งเอง',
    us2_p: 'ผู้ช่วยระบุสถานะของตนเองในโปรไฟล์ เรายืนยันเฉพาะอีเมล ไม่ได้ตรวจสอบเอกสาร และเราไม่เคยอ้างเป็นอย่างอื่น กรุณาขอดูใบอนุญาตตัวจริงก่อนจ้างเสมอ',
    us3_h: 'ผู้ช่วยบางคนในระบบไม่มีช่องทางที่ถูกกฎหมาย',
    us3_p: 'รายชื่อของเราสะท้อนตลาดจริง ซึ่งรวมถึงผู้ที่ไม่มีช่องทางขอใบอนุญาตงานบ้าน เราเลือกที่จะบอกและอธิบายให้ชัด ดีกว่าแกล้งทำเป็นว่าไม่มีปัญหานี้',
    us4_h: 'การปฏิบัติตามกฎหมายเป็นหน้าที่ของนายจ้าง',
    us4_p: 'ตามกฎหมายไทย หน้าที่ตรวจสอบสิทธิในการทำงานอยู่ที่นายจ้าง คือครอบครัว ไม่มีสิ่งใดในแพลตฟอร์มนี้ที่โอนหน้าที่ดังกล่าวได้ และไม่มีแพลตฟอร์มใดทำได้',

    cta_h2: 'ตรวจสอบผู้สมัครของคุณโดยเฉพาะ',
    cta_p: 'ห้าคำถาม ไม่ต้องสมัครสมาชิก ตัวช่วยจะบอกว่าช่องทางใดใช้ได้ ค่าใช้จ่ายเท่าไร และใช้เวลานานแค่ไหน',
    cta_btn_wizard: 'เปิดตัวช่วยใบอนุญาตทำงาน',
    cta_btn_browse: 'ดูผู้ช่วยคนไทย',
    cta_guide: 'หรืออ่านคู่มือใบอนุญาตทำงานฉบับเต็มสำหรับครอบครัว',

    faq_title: 'คำถามที่พบบ่อย',

    footer_desc: 'ThaiHelper เชื่อมโยงครอบครัวและชาวต่างชาติในประเทศไทยกับพนักงานในบ้านที่ไว้ใจได้',
    footer_product: 'ผลิตภัณฑ์', footer_employers: 'สำหรับครอบครัว', footer_hire: 'หมวดหมู่',
    footer_company: 'บริษัท', footer_contact: 'ติดต่อ', footer_about: 'เกี่ยวกับเรา', footer_press: 'สำหรับสื่อมวลชน', footer_faq: 'คำถามที่พบบ่อย',
    footer_legal: 'กฎหมาย', footer_privacy: 'นโยบายความเป็นส่วนตัว', footer_terms: 'ข้อกำหนดการให้บริการ',
    footer_disclaimer: 'ThaiHelper.app ใช้งานฟรี เราไม่ใช่บริษัทจัดหางานและไม่ได้ให้บริการจัดหางาน การปฏิบัติตามกฎหมายแรงงานและกฎหมายตรวจคนเข้าเมืองของไทยเป็นความรับผิดชอบของผู้ใช้แต่เพียงผู้เดียว',
  },
  my: {
    page_title: "ထိုင်းအိမ်ထောင်စုတွင် မည်သူများ တရားဝင်အလုပ်လုပ်နိုင်သနည်း။ — အလုပ်လုပ်ခွင့်စည်းမျဉ်းများ ၂၀၂၆ | ThaiHelper",
    meta_desc: "အိမ်ထောင်စုဝန်ထမ်းများအတွက် ထိုင်းနိုင်ငံ၏ အလုပ်လုပ်ခွင့်စည်းမျဉ်းများနှင့်ပတ်သက်သည့် ရိုးသားသောအဖြေ- အိမ်အကူအလုပ်သည် ထိုင်းနိုင်ငံသားများအတွက်သာ မဟုတ်ပါ။ မြန်မာ၊ လာအိုနှင့် ကမ္ဘောဒီးယားတို့တွင် MOU လမ်းကြောင်းများရှိသည်။ သို့သော် ဖိလစ်ပိုင်၊ ဗီယက်နမ်နှင့် အနောက်တိုင်းနိုင်ငံသားများအတွက် အိမ်ထောင်စုလိုင်စင်မရှိဘဲ နိုင်ငံခြားသားတိုင်း မောင်းနှင်ခွင့်ပိတ်ထားသည်။",
    nav_employers: "မိသားစုများအတွက်",
    nav_browse_helpers: "အကူအညီပေးသူများကို ကြည့်ရှုပါ",
    nav_about: "အကြောင်း",
    nav_faq_link: "အမြဲမေးလေ့ရှိသောမေးခွန်းများ",
    nav_blog: "ဘလော့ဂ်",
    nav_login: "လော့ဂ်အင်",
    nav_resources: "အရင်းအမြစ်များ",
    nav_cta: "မှတ်ပုံတင်ပါ - အခမဲ့",

    hero_eyebrow: "အလုပ်လုပ်ခွင့်ပါမစ်စည်းမျဉ်းများ",
    hero_h1: "ထိုင်းအိမ်ထောင်စုတစ်ခုမှာ ဘယ်သူတွေ တရားဝင်အလုပ်လုပ်နိုင်လဲ။",
    hero_sub: "တောင်းဆိုချက်နှစ်ခု အဆက်မပြတ်ထွက်ပေါ်နေပြီး နှစ်ခုစလုံး မှားနေပါတယ်။ ဒီမှာ တကယ့်စည်းမျဉ်း၊ ၎င်းရဲ့ဥပဒေနဲ့ သင့်ငှားရမ်းမှုအတွက် ဘာကိုဆိုလိုသလဲဆိုတာပါ။",

    myths_title: "လူတိုင်းမှားတတ်တဲ့အချက်နှစ်ချက်",
    myth1_label: "တောင်းဆိုမှု",
    myth1_q: "\"ထိုင်းနိုင်ငံသားများသာ အိမ်အကူ၊ အိမ်ဖော် သို့မဟုတ် ပြုစုစောင့်ရှောက်သူများအဖြစ် လုပ်ကိုင်ခွင့်ရှိသည်။ အခြားမည်သည့်အလုပ်မဆို တရားမဝင်ပါ။\"",
    myth1_a: "မှားပါတယ်။ ထိုင်းနိုင်ငံဟာ မြန်မာ၊ လာအိုနဲ့ ကမ္ဘောဒီးယားနိုင်ငံတွေနဲ့ နှစ်နိုင်ငံ အလုပ်သမား နားလည်မှုစာချွန်လွှာတွေ ချုပ်ဆိုထားပြီး အိမ်တွင်းအလုပ်က သူတို့အကျုံးဝင်တဲ့အရာပါ။ မြန်မာနဲ့ လာအိုနိုင်ငံတွေက ဒီနေ့ခေတ်မှာ အလုပ်သမားအသစ်တွေကို ကြိုဆိုပေမယ့် ကမ္ဘောဒီးယားကတော့ ကြိုဆိုခြင်း မရှိပါဘူး။ ထိုင်းအိမ်ထောင်စုတွေမှာ ရွှေ့ပြောင်းအလုပ်သမား သိန်းနဲ့ချီပြီး တရားဝင် MOU ခွင့်ပြုချက်တွေနဲ့ အလုပ်ခန့်ထားပါတယ်။ ခွင့်ပြုချက်ယူထားတဲ့ မြန်မာအိမ်ဖော်တစ်ယောက်ဟာ ထိုင်းအိမ်ဖော်လိုပဲ တရားဝင်ပါတယ်။",
    myth2_q: "\"ဘယ်နိုင်ငံခြားသားမဆို ကလေးထိန်းအလုပ်လုပ်ခွင့် ရနိုင်ပါတယ် — ဗီဇာအေးဂျင့်ကို အသုံးပြုလိုက်ရုံပါပဲ။\"",
    myth2_a: "ဒါ့အပြင် မှားပါတယ်၊ ဒါက ပိုစျေးကြီးတဲ့ အမှားပါ။ ဒီနိုင်ငံသားသုံးဦးမှလွဲရင် ပုဂ္ဂလိကမိသားစုတစ်စုကို အိမ်ထောင်စုအလုပ်လုပ်ခွင့် ထုတ်ပေးလို့မရပါဘူး။ ရွှေ့ပြောင်းနေထိုင်သူမဟုတ်တဲ့ B လမ်းကြောင်းမှာ နိုင်ငံခြားသားငှားရမ်းမှုတစ်ခုအတွက် မှတ်ပုံတင်ထားတဲ့ ထိုင်းကုမ္ပဏီတစ်ခုနဲ့ ပေးသွင်းပြီး ရင်းနှီးငွေ ဘတ် ၂ သန်းနဲ့ ထိုင်းဝန်ထမ်းလေးဦး လိုအပ်ပါတယ်။ အိမ်ထောင်စုတစ်စုဆိုတာ အဲဒီလိုမဟုတ်ပါဘူး၊ ဘယ်အေးဂျင့်မှလည်း ဒါကို ဖန်တီးပေးလို့မရပါဘူး။",

    table_title: "ဘယ်သူတွေနဲ့ သက်ဆိုင်သလဲ",
    table_intro: "ကော်လံသုံးခုပါ၊ အဘယ်ကြောင့်ဆိုသော် အဖြေသည် အလုပ်အလိုက်ရော နိုင်ငံသားအလိုက်ပါ မတူညီသောကြောင့်ဖြစ်သည်။ \"အိမ်မှုကိစ္စ\" ဆိုသည်မှာ ပုဂ္ဂလိကအိမ်တစ်လုံးအတွင်း၌ ကလေးထိန်း၊ အိမ်အကူ၊ ထမင်းချက်၊ ပြုစုစောင့်ရှောက်သူ၊ ဥယျာဉ်မှူး သို့မဟုတ် အိမ်မွေးတိရစ္ဆာန် ပြုစုစောင့်ရှောက်ခြင်းကို ဆိုလိုသည်။",
    th_nat: "နိုင်ငံသားဖြစ်မှု",
    th_household: "အိမ်မှုကိစ္စများ",
    th_driving: "မောင်းနှင်ခြင်း",
    th_tutoring: "ကျူရှင်/သင်ကြားခြင်း",
    rows: [
      {
        nat: "ထိုင်း",
        household: { ok: "ဟုတ်ကဲ့", text: "ဟုတ်ကဲ့ — အလုပ်လုပ်ခွင့်ပါမစ် လုံးဝမလိုအပ်ပါ။" },
        driving:   { ok: "ဟုတ်ကဲ့", text: "ဟုတ်ကဲ့ — တရားဝင် ထိုင်းယာဉ်မောင်းလိုင်စင်ရှိရုံနဲ့ စစ်ဆေးနိုင်ပါတယ်။" },
        tutoring:  { ok: "ဟုတ်ကဲ့", text: "ဟုတ်ကဲ့" },
      },
      {
        nat: "မြန်မာ၊ လာအို",
        household: { ok: "ဟုတ်ကဲ့", text: "ဟုတ်ကဲ့ — MOU အလုပ်လုပ်ခွင့်လက်မှတ်မှတစ်ဆင့်။ ပထမဆုံးအကြိမ်တင်သွင်းမှုအတွက် ၃ လမှ ၆ လအထိ စုစုပေါင်း ၁၅၀၀၀ မှ ၅၀၀၀၀ ဘတ်ခန့်" },
        driving:   { ok: "မဟုတ်ဘူး",  text: "မဟုတ်ပါ — တရားဝင် အိမ်ထောင်စုဝင်လက်မှတ်ရှိသော်လည်း နိုင်ငံခြားသားတိုင်းကို ဝင်ခွင့်ပိတ်ထားသည်" },
        tutoring:  { ok: "တစ်စိတ်တစ်ပိုင်း", text: "အလုပ်ခန့်ထားရေးကျောင်း၊ ဘာသာစကားစင်တာ သို့မဟုတ် ကုမ္ပဏီမှတစ်ဆင့်သာ" },
      },
      {
        nat: "ကမ္ဘောဒီးယား",
        household: { ok: "တစ်စိတ်တစ်ပိုင်း", text: "နားလည်မှုစာချွန်လွှာတွင် အိမ်တွင်းအလုပ်များ ပါဝင်သော်လည်း ၂၀၂၅ ခုနှစ် နိုဝင်ဘာလမှစ၍ ကမ္ဘောဒီးယားအလုပ်သမားအသစ်များကို လက်ခံခြင်းမရှိဘဲ သက်တမ်းတိုးခြင်းများကို ရပ်ဆိုင်းထားသည်။ တရားဝင်ခွင့်ပြုချက်ရှိသူသည် သက်တမ်းကုန်ဆုံးသည်အထိ အလုပ်ခန့်ထားနိုင်ပြီး မည်သူမျှ ဝင်ရောက်ခွင့်မရှိပါ။" },
        driving:   { ok: "မဟုတ်ဘူး",  text: "မဟုတ်ပါ" },
        tutoring:  { ok: "တစ်စိတ်တစ်ပိုင်း", text: "အလုပ်ခန့်ထားရေးကျောင်း၊ ဘာသာစကားစင်တာ သို့မဟုတ် ကုမ္ပဏီမှတစ်ဆင့်သာ" },
      },
      {
        nat: "ဖိလစ်ပိုင်၊ ဗီယက်နမ်၊ အိန္ဒိယ၊ နီပေါ၊ သီရိလင်္ကာ",
        household: { ok: "မဟုတ်ဘူး", text: "မိသားစုတစ်စုကို ခွင့်ပြုချက်ထုတ်ပေး၍မရပါ — မည်သည့် MOU မှ ဤနိုင်ငံသားဖြစ်မှုများကို မလွှမ်းခြုံပါ" },
        driving:   { ok: "မဟုတ်ဘူး", text: "မဟုတ်ပါ" },
        tutoring:  { ok: "တစ်စိတ်တစ်ပိုင်း", text: "ဟုတ်ကဲ့၊ ဒါပေမယ့် ခွင့်ပြုချက်ကို ကျောင်း ဒါမှမဟုတ် ကုမ္ပဏီက ကိုင်ဆောင်ထားပြီး မိသားစုက ဘယ်တော့မှ မယူပါဘူး။" },
      },
      {
        nat: "အနောက်တိုင်းနှင့် အခြားလူမျိုးအားလုံး",
        household: { ok: "မဟုတ်ဘူး", text: "ပုဂ္ဂလိကမိသားစုကို ခွင့်ပြုချက်ထုတ်ပေး၍မရပါ။" },
        driving:   { ok: "မဟုတ်ဘူး", text: "မဟုတ်ပါ" },
        tutoring:  { ok: "တစ်စိတ်တစ်ပိုင်း", text: "ဟုတ်ကဲ့၊ ဒါပေမယ့် ခွင့်ပြုချက်ကို ကျောင်း ဒါမှမဟုတ် ကုမ္ပဏီက ကိုင်ဆောင်ထားပြီး မိသားစုက ဘယ်တော့မှ မယူပါဘူး။" },
      },
    ],
    table_note: "ဤဇယား၏အပြင်ဘက်တွင် ကျဉ်းမြောင်းသောခြွင်းချက်များရှိသည်- သံတမန်အိမ်ထောင်စုများသည် ဥပဒေအရကင်းလွတ်ခွင့်ရှိပြီး BOI မှ ရာထူးတိုးမြှင့်ထားသော အလုပ်ရှင်များတွင် ၎င်းတို့၏ကိုယ်ပိုင်မူဘောင်ရှိပြီး အမှန်တကယ်ကျွမ်းကျင်သော ကျူရှင်ဆရာ၊ အုပ်ထိန်းသူ သို့မဟုတ် အိမ်ထောင်စုမန်နေဂျာရာထူးကို မှတ်ပုံတင်ထားသော ထိုင်းအလုပ်ရှင်တစ်ဦးက ကမကထပြုနိုင်ပြီး စကားလုံးအသုံးအနှုန်းအရသာမက ခွင့်ပြုချက်အမျိုးအစားနှင့် အနှစ်သာရအားဖြင့် ကိုက်ညီပါသည်။ ၎င်းတို့သည် ဖြတ်လမ်းမဟုတ်ဘဲ လူဝင်မှုကြီးကြပ်ရေးရှေ့နေနှင့် ဆွေးနွေးမှုများဖြစ်သည်။",

    law_title: "ဒီစည်းမျဉ်းတွေက ဘယ်ကလာတာလဲ",
    law1_h: "၂၀၂၀ ခုနှစ် အသိပေးချက်",
    law1_p: "၂၀၂၀ ခုနှစ်၊ ဧပြီလ ၁ ရက်နေ့စွဲပါ နိုင်ငံခြားသားလုပ်သားများ စီမံခန့်ခွဲမှုဆိုင်ရာ တော်ဝင်အမိန့် ၂၅၆၀ (၂၀၁၇) အရ ထုတ်ပြန်ခဲ့သော အလုပ်သမားဝန်ကြီးဌာန၏ အမိန့်ကြော်ငြာစာသည် ၁၉၇၉ ခုနှစ်မှ အချက် ၃၉ ချက်ပါ စာရင်းဟောင်းကို စာရင်းလေးခုတွင် အလုပ်အကိုင် ၄၀ ဖြင့် အစားထိုးခဲ့သည်။ စာရင်း ၁ သည် ထိုင်းနိုင်ငံသားများအတွက် လုံးဝသီးသန့်ဖြစ်သည်။ အိမ်တွင်းအလုပ်နှင့် လက်လုပ်လက်စားအလုပ်များကို အကျုံးဝင်သော စာရင်းသည် အစိုးရချင်း နားလည်မှုစာချွန်လွှာအောက်တွင်သာ နိုင်ငံခြားသားများအတွက် ဖွင့်လှစ်ထားသည်။",
    law2_h: "နားလည်မှုစာချွန်လွှာများ — နှင့် အဘယ်ကြောင့် ကမ္ဘောဒီးယားသည် ယခုအခါ ခြွင်းချက်ဖြစ်သနည်း။",
    law2_p: "ထိုင်းနိုင်ငံသည် လာအို (၂၀၀၂)၊ ကမ္ဘောဒီးယား (၂၀၀၃) နှင့် မြန်မာ (၂၀၀၃) တို့နှင့်အတူ နှစ်နိုင်ငံ အလုပ်သမား နားလည်မှုစာချွန်လွှာများ လက်မှတ်ရေးထိုးခဲ့ပြီး ၂၀၁၅-၂၀၁၆ ခုနှစ်တွင် သက်တမ်းတိုးခဲ့သည်။ ၎င်းတို့သည် နိုင်ငံခြားသား အိမ်ထောင်စုအလုပ်သမားများကို ဖြစ်နိုင်စေသော အရာများဖြစ်သည်။ ဗီယက်နမ်သည် အိမ်တွင်းအလုပ်မဟုတ်ဘဲ ငါးလုပ်ငန်းနှင့် ဆောက်လုပ်ရေးလုပ်ငန်းအတွက် ပိုမိုကျယ်ပြန့်သော CLMV မူဘောင်အတွင်းတွင် ရှိနေသည်။ ကမ္ဘောဒီးယားသည် စာချုပ်စာသားတွင် စစ်မှန်သောအဖြေကို မပေးတော့သည့် အခြေအနေဖြစ်သည်- ၂၀၂၅ ခုနှစ် နိုဝင်ဘာလတွင် မြေမြှုပ်မိုင်းကြောင့် ထိုင်းစစ်သားတစ်ဦး ဒဏ်ရာရရှိပြီးနောက် အစိုးရက ကမ္ဘောဒီးယားလုပ်သား ၁၀၀,၀၀၀ ခန့်ကို အကျုံးဝင်သည့် သက်တမ်းတိုးမူဝါဒကို ရပ်ဆိုင်းခဲ့ပြီး ၂၀၂၆ ခုနှစ် မတ်လတွင် အလုပ်သမားဝန်ကြီးဌာနက ကမ္ဘောဒီးယားလုပ်သားအသစ်များကို လက်ခံမည်မဟုတ်ကြောင်းနှင့် လက်ရှိခွင့်ပြုချက်ရှိသူများကိုသာ စီမံခန့်ခွဲမည်ဖြစ်ကြောင်း အတည်ပြုခဲ့သည်။ ကမ္ဘောဒီးယားနိုင်ငံသားများအတွက် သက်တမ်းတိုးမှုများကို ရပ်ဆိုင်းထားစဉ် လာအို၊ မြန်မာနှင့် ဗီယက်နမ်တို့၏ သက်တမ်းတိုးမှုများ ဆက်လက်ပြုလုပ်ခဲ့ပြီး ၂၀၂၆ ခုနှစ် ဇူလိုင်လ ၁၄ ရက်မှ ၂၀၂၇ ခုနှစ် ဒီဇင်ဘာလ ၁၁ ရက်အထိ အစိုးရအဖွဲ့၏ သက်တမ်းတိုးမှုတွင် ထိုနိုင်ငံသုံးနိုင်ငံကို လွှမ်းခြုံထားသော်လည်း ကမ္ဘောဒီးယားကို မလွှမ်းခြုံပါ။",
    law3_h: "အထူးသဖြင့် မောင်းနှင်ခြင်း၊",
    law3_p: "မော်တော်ယာဉ်မောင်းနှင်ခြင်းသည် စာရင်း ၁ တွင် ပါဝင်ပြီး လုံးဝကန့်သတ်ထားပြီး နိုင်ငံတကာလေယာဉ်မောင်းနှင်ခြင်းနှင့် forklift လည်ပတ်ခြင်းတို့သာ သီးသန့်ဖြစ်သည်။ ၎င်းကိုဖွင့်ရန် ခွင့်ပြုချက်၊ ဗီဇာ သို့မဟုတ် MOU မရှိပါ။ အလုပ်ကို \"ကိုယ်ရေးကိုယ်တာလက်ထောက်\" အဖြစ် ပြန်လည်ဖော်ပြခြင်းသည် အထောက်အကူမဖြစ်ပါ- အလုပ်လုပ်ခွင့်လက်မှတ်သည် ဖောင်ပေါ်ရှိ အလုပ်ရာထူးမဟုတ်ဘဲ အမှန်တကယ်လုပ်ဆောင်ခဲ့သောအလုပ်ကို ခွင့်ပြုသည်။",
    law4_h: "၂၀၂၆ ခုနှစ်တွင် ပြဋ္ဌာန်းခြင်း",
    law4_p: "၂၀၂၆ ခုနှစ် မေလ ၁ ရက်နေ့တွင် ခိုဖန်ဂန်ရှိ လိုင်စင်မဲ့ကျောင်းတစ်ကျောင်းကို ဝင်ရောက်စီးနင်းပြီးနောက် အလုပ်သမားဝန်ကြီးသည် နိုင်ငံခြားသားအလုပ်သမားပါမစ်များကို တစ်နိုင်ငံလုံးစစ်ဆေးရန် အမိန့်ပေးခဲ့သည်။ တော်ဝင်အမိန့် ပုဒ်မ ၁၀၂ အရ ပြစ်ဒဏ်များ- အလုပ်ရှင်တစ်ဦးလျှင် အလုပ်သမား ဘတ် ၁၀,၀၀၀ မှ ၁၀၀,၀၀၀ အထိ (တွေ့ရှိသော အလုပ်သမားအရေအတွက်နှင့် မြှောက်ပါက)၊ ဘတ် ၅,၀၀၀ မှ ၅၀,၀၀၀ အထိ၊ နိုင်ငံမှ နှင်ထုတ်ခြင်းနှင့် အလုပ်သမားအတွက် နှစ်နှစ်တာ အလုပ်မှထုတ်ပယ်ခြင်းခံရမည်ဖြစ်သည်။",

    law5_h: "သီရိလင်္ကာ၊ နီပေါ၊ ဘင်္ဂလားဒေ့ရှ် — အိမ်သုံးလမ်းကြောင်းမဟုတ်ပါ",
    law5_p: "ထိုင်းနိုင်ငံသည် ၂၀၂၆ ခုနှစ်၊ စက်တင်ဘာလ ၁၄ ရက်နေ့တွင် သီရိလင်္ကာနိုင်ငံနှင့် အလုပ်သမား နားလည်မှုစာချွန်လွှာနှင့် အလုပ်အကိုင်သဘောတူညီချက်ကို လက်မှတ်ရေးထိုးခဲ့ပြီး နှစ်နှစ်စာချုပ်ဖြင့် ကနဦး အလုပ်သမား ၁၀,၀၀၀ အတွက် နီပေါနှင့် ဘင်္ဂလားဒေ့ရှ်နိုင်ငံတို့နှင့် ၂၀၂၇ ခုနှစ်အတွက် မူဘောင်များကို ကြေညာခဲ့သည်။ ဤသည်မှာ ထိုင်းနိုင်ငံသည် နိုင်ငံသားများအတွက် ပိုမိုပွင့်လင်းလာကြောင်းနှင့် ဆောက်လုပ်ရေး၊ ထုတ်လုပ်ရေးနှင့် စိုက်ပျိုးရေးလုပ်ငန်းများအတွက်ပါ ပွင့်လင်းလာကြောင်း သက်သေအဖြစ် ကိုးကားဖော်ပြထားသည်။ အိမ်တွင်းအလုပ်သည် ကြေညာထားသော ကဏ္ဍများထဲတွင် မပါဝင်သောကြောင့် ကလေးထိန်း၊ အိမ်အကူ သို့မဟုတ် ပြုစုစောင့်ရှောက်သူကို ငှားရမ်းနေသော မိသားစုအတွက် ဘာမှမပြောင်းလဲပါ။ အကောင်အထည်ဖော်သည့် စည်းမျဉ်းများတွင် အိမ်တွင်းဝန်ဆောင်မှုကို ထည့်သွင်းပါက ဤစာမျက်နှာကို ကျွန်ုပ်တို့ အပ်ဒိတ်လုပ်ပါမည်။",

    law6_h: "သီးခြားစီလာမည်- အိမ်ထောင်စုဝန်ထမ်းများအတွက် လူမှုဖူလုံရေး",
    law6_p: "အလုပ်လုပ်ခွင့်မေးခွန်းမဟုတ်ဘဲ မိသားစုများက မေးလေ့ရှိသော အခြားတာဝန်ဝတ္တရားများဖြစ်သည်။ ၂၀၂၆ ခုနှစ် ဩဂုတ်လ ၂၅ ရက်နေ့တွင် အစိုးရအဖွဲ့သည် အိမ်ထောင်စုဝန်ထမ်းများ - ကလေးထိန်း၊ အိမ်အကူ၊ စားဖိုမှူး၊ ဥယျာဉ်မှူး၊ မိသားစုယာဉ်မောင်း - အား ပုဒ်မ ၃၃ အရ မဖြစ်မနေ လူမှုဖူလုံရေးတွင် ထည့်သွင်းရန် တော်ဝင်အမိန့်မူကြမ်းကို မူအားဖြင့် အတည်ပြုခဲ့ပြီး ဆယ်စုနှစ်များစွာ တည်ရှိခဲ့သော ခြွင်းချက်တစ်ခုကို ဖယ်ရှားပေးခဲ့သည်။ အလုပ်သမားသည် တရားဝင်စာရွက်စာတမ်းများ ရှိပါက ထိုင်းနှင့် နိုင်ငံခြားသားဝန်ထမ်းများအားလုံးကို အကျုံးဝင်သည်။ ၎င်းသည် အသက်မဝင်ပါ။ နိုင်ငံတော်ကောင်စီသည် ၎င်း၏ပြန်လည်သုံးသပ်မှုကို အပြီးသတ်ရမည်ဖြစ်ပြီး တော်ဝင်ဂေဇက်တွင် ထုတ်ပြန်ရမည်ဖြစ်ပြီး ၁၈၀ ရက်ကြာ အကူးအပြောင်းကာလ ဖြစ်ပေါ်လာမည်ဖြစ်သည်။ ၎င်းရောက်ရှိလာသောအခါ အလုပ်ရှင်သည် လုပ်ခလစာ၏ ၅% ကို ဘတ် ၁၆၅၀ မှ ၁၇၅၀၀ အတွင်း ထည့်ဝင်ရမည်ဖြစ်ပြီး ဘတ် ၁၅၀၀၀ လစာဖြင့် တစ်နှစ်လျှင် ဘတ် ၉၀၀၀ ခန့်ဖြစ်သည်။",

    law7_h: "အဆိုပြုထားသော်လည်း မရှိသေးသော ဥပဒေ- ၂၀၂၉ ခုနှစ် ဖေဖော်ဝါရီလအထိ တိုးချဲ့ခြင်း",
    law7_p: "၂၀၂၆ ခုနှစ်၊ နိုဝင်ဘာလ ၆ ရက်နေ့တွင် နိုင်ငံခြားအလုပ်သမားစီမံခန့်ခွဲမှုမူဝါဒကော်မတီသည် ရွှေ့ပြောင်းအလုပ်သမား ၂.၃ သန်းကျော်၏ ခွင့်ပြုချက်များကို ၂၀၂၉ ခုနှစ်၊ ဖေဖော်ဝါရီလ ၁၃ ရက်နေ့အထိ သက်တမ်းတိုးပေးခဲ့ပြီး လက်ရှိတွင် အလုပ်အကိုင်အခွင့်အလမ်းမရှိသော ရွှေ့ပြောင်းအလုပ်သမားများအတွက် တစ်နှစ်တာအလုပ်လုပ်ခွင့်ကိုလည်း မူအရ အတည်ပြုခဲ့သည်။ ၎င်းသည် အစိုးရအဖွဲ့သို့ မရောက်ရှိသေးသောကြောင့် မည်သည့်အရာမျှ ဥပဒေမဟုတ်ပါ။ မိသားစုများ အမှန်တကယ်ရင်ဆိုင်နေရသည့် နောက်ဆုံးရက်နှင့် သီးခြားထားရှိသင့်သည်- အဆိုပြုချက်သည် ၂၀၂၇ ခုနှစ်၊ ဖေဖော်ဝါရီလ ၁၃ ရက်နှင့် မတ်လ ၃၁ ရက်နေ့တွင် သက်တမ်းကုန်ဆုံးမည့် ခွင့်ပြုချက်များနှင့်သက်ဆိုင်ပြီး ၂၀၂၆ ခုနှစ်၊ ဒီဇင်ဘာလ ၁၁ ရက်နေ့တွင် ခွင့်ပြုချက်သက်တမ်းကုန်ဆုံးမည့် အလုပ်သမားများသည် ထိုနေ့တွင် သက်တမ်းတိုးရန် တင်သွင်းရမည်ဖြစ်သည်။ ၂၀၂၉ ခုနှစ်နှင့်ပတ်သက်သည့် အဆိုပြုချက်သည် ယခုဒီဇင်ဘာလနှင့်ပတ်သက်သည့် မည်သည့်အရာကိုမျှ မပြောင်းလဲစေပါ။",

    fair_title: "တကယ်တမ်း ဘယ်သူက အန္တရာယ်ကို သယ်ဆောင်နေတာလဲ",
    fair_p: "ရှင်းရှင်းလင်းလင်းပြောသင့်တာက ဆုံးဖြတ်ချက်ကို ပုံဖော်ပေးလို့ပါ။ ပြစ်ဒဏ်တွေက မျှတမှုမရှိပါဘူး။ ခွင့်ပြုချက်မရှိဘဲ အလုပ်ခန့်ထားတဲ့ မိသားစုက ဒဏ်ကြေးပေးဆောင်ရပါတယ်။ အိမ်အကူဟာ သူ့ရဲ့ အသက်မွေးဝမ်းကျောင်းလုပ်ငန်း ဆုံးရှုံးပြီး နှင်ထုတ်ခံရကာ နှစ်နှစ်ကြာ အလုပ်လုပ်ခွင့် ပြန်လည်လျှောက်ထားလို့ မရပါဘူး။ ကွာဟချက်ထဲကို အလုပ်ခန့်ရမလားဆိုတာ ချိန်ဆနေတယ်ဆိုရင် အဲဒီမျှတမှု မညီမျှမှုက တွက်ချက်မှုမှာ ပါဝင်ပါတယ်။",

    us_title: "ThaiHelper က ဘာတွေလုပ်လဲ၊ ဘာတွေမလုပ်ဘူးလဲ",
    us1_h: "ကျွန်တော်တို့ စာရင်းပြုစုပါတယ်၊ နေရာမပေးပါဘူး",
    us1_p: "ThaiHelper သည် စာရင်းများနှင့် မက်ဆေ့ချ်ပို့ခြင်းပလက်ဖောင်းတစ်ခုဖြစ်သည်။ ကျွန်ုပ်တို့သည် အေဂျင်စီတစ်ခုမဟုတ်သလို အလုပ်ခန့်အပ်သူလည်းမဟုတ်ပါ။ ကျွန်ုပ်တို့သည် အလုပ်သမားများကို နေရာချထားခြင်း၊ ခွင့်ပြုချက်များစီစဉ်ခြင်း သို့မဟုတ် နှစ်ဖက်စလုံးတွင် မည်သည့်အရာကိုမျှ လက်မှတ်ရေးထိုးခြင်းမပြုပါ။",
    us2_h: "အလုပ်လုပ်ခွင့် အခြေအနေကို ကိုယ်တိုင် အစီရင်ခံတင်ပြပါသည်။",
    us2_p: "အကူအညီပေးသူများသည် ၎င်းတို့၏ကိုယ်ပိုင်အခြေအနေကို ၎င်းတို့၏ပရိုဖိုင်တွင် ဖော်ပြထားသည်။ ကျွန်ုပ်တို့သည် စာရွက်စာတမ်းများကိုမဟုတ်ဘဲ အီးမေးလ်လိပ်စာများကို အတည်ပြုပါသည် - ကျွန်ုပ်တို့သည် အခြားနည်းဖြင့် ဘယ်သောအခါမှ ပြောဆိုခဲ့ခြင်းမရှိပါ။ သင်ငှားရမ်းခြင်းမပြုမီ တကယ့်ခွင့်ပြုချက်ကို အမြဲမေးပါ။",
    us3_h: "စာရင်းပြုစုထားသော အကူအညီပေးသူအချို့တွင် တရားဝင်လမ်းကြောင်းမရှိပါ",
    us3_p: "ကျွန်ုပ်တို့ရဲ့ လမ်းညွှန်စာအုပ်က ဈေးကွက်ကို ထင်ဟပ်စေပြီး ဈေးကွက်မှာ အိမ်ထောင်စုမှတ်ပုံတင်ခွင့် မရှိတဲ့ လူတွေ ပါဝင်ပါတယ်။ ပြဿနာမရှိဘူးလို့ တိတ်တိတ်လေး ဟန်ဆောင်မယ့်အစား အဲဒါကို ပြသပြီး ရှင်းပြပေးချင်ပါတယ်။",
    us4_h: "လိုက်နာမှုသည် အလုပ်ရှင်၏ တာဝန်ဖြစ်သည်",
    us4_p: "ထိုင်းဥပဒေအရ အလုပ်လုပ်ခွင့်ကို စစ်ဆေးရန် တာဝန်သည် အလုပ်ရှင် — မိသားစုထံတွင် ရှိသည်။ ဤပလက်ဖောင်းပေါ်ရှိ မည်သည့်အရာကမျှ ထိုအရာကို မလွှဲပြောင်းနိုင်ပါ။",

    cta_h2: "သင့်ရဲ့ တိကျတဲ့ ကိုယ်စားလှယ်လောင်းကို စစ်ဆေးပါ",
    cta_p: "မေးခွန်းငါးခု၊ စာရင်းသွင်းရန်မလိုအပ်ပါ။ မည်သည့်လမ်းကြောင်းသည် အကျုံးဝင်သည်၊ ကုန်ကျစရိတ်နှင့် အချိန်မည်မျှကြာသည်ကို wizard မှ သင့်အား ပြောပြပါသည်။",
    cta_btn_wizard: "အလုပ်လုပ်ခွင့်ပါမစ် Wizard ကိုဖွင့်ပါ",
    cta_btn_browse: "ထိုင်းအိမ်အကူများကို ကြည့်ရှုပါ",
    cta_guide: "သို့မဟုတ် မိသားစုများအတွက် အလုပ်လုပ်ခွင့်လမ်းညွှန်အပြည့်အစုံကို ဖတ်ရှုပါ။",

    faq_title: "မကြာခဏမေးလေ့ရှိသောမေးခွန်းများ",

    footer_desc: "ThaiHelper သည် ထိုင်းနိုင်ငံရှိ မိသားစုများနှင့် နိုင်ငံခြားသားများကို ယုံကြည်စိတ်ချရသော အိမ်ထောင်စုဝန်ထမ်းများနှင့် ချိတ်ဆက်ပေးသည်။",
    footer_product: "ထုတ်ကုန်", footer_employers: "မိသားစုများအတွက်", footer_hire: "အမျိုးအစားများ",
    footer_company: "ကုမ္ပဏီ", footer_contact: "ဆက်သွယ်ရန်", footer_about: "အကြောင်း", footer_press: "သတင်းစာ", footer_faq: "အမြဲမေးလေ့ရှိသောမေးခွန်းများ",
    footer_legal: "ဥပဒေရေးရာ", footer_privacy: "ကိုယ်ရေးအချက်အလက်မူဝါဒ", footer_terms: "ဝန်ဆောင်မှုစည်းကမ်းချက်များ",
    footer_disclaimer: "ThaiHelper.app ကို အခမဲ့အသုံးပြုနိုင်ပါသည်။ ကျွန်ုပ်တို့သည် အလုပ်ခန့်ထားရေးအေဂျင်စီမဟုတ်သလို အလုပ်ခန့်ထားရေးဝန်ဆောင်မှုများကိုလည်း မပေးဆောင်ပါ။ ထိုင်းအလုပ်သမားနှင့် လူဝင်မှုကြီးကြပ်ရေးဥပဒေကို လိုက်နာခြင်းသည် အသုံးပြုသူ၏ တစ်ဦးတည်းသောတာဝန်ဖြစ်သည်။",
  },
};

// Cell rendering for the eligibility table — the icon carries the answer,
// the text carries the caveat.
const CELL = {
  yes:     { Icon: CheckCircle2,  cls: 'text-primary' },
  no:      { Icon: XCircle,       cls: 'text-red-600' },
  partial: { Icon: AlertTriangle, cls: 'text-amber-600' },
};

function Cell({ value }) {
  const { Icon, cls } = CELL[value.ok] || CELL.partial;
  return (
    <td className="px-4 py-3 align-top text-on-surface-variant">
      <div className="flex gap-2">
        <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${cls}`} />
        <span>{value.text}</span>
      </div>
    </td>
  );
}

export default function Legal() {
  const { lang } = useLang();
  const t = T[lang] || T.en;

  return (
    <>
      <SEOHead
        title={t.page_title}
        description={t.meta_desc}
        path="/legal"
        lang={lang}
        jsonLd={[
          getBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Work Permit Rules', path: '/legal' },
          ]),
          getFAQSchema(FAQS),
          getSpeakableSchema('/legal'),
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
              {t.nav_browse_helpers} →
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
              { href: '/employers',          label: t.nav_employers },
              { href: '/helpers',            label: t.nav_browse_helpers },
              { href: '/work-permit-wizard', label: lang === 'th' ? 'ตัวช่วยใบอนุญาตทำงาน' : 'Work Permit Wizard' },
              { href: '/about',              label: t.nav_about },
              { href: '/faq',                label: t.nav_faq_link },
              { href: '/blog',               label: t.nav_blog },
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
                <Scale className="w-4 h-4" />
                {t.hero_eyebrow}
              </span>
              <h1 className="text-3xl md:text-5xl font-extrabold font-headline text-on-background mb-4 leading-tight">
                {t.hero_h1}
              </h1>
              <p className="hero-description text-base md:text-xl text-on-surface-variant max-w-2xl mx-auto leading-relaxed">
                {t.hero_sub}
              </p>
            </div>
          </section>

          {/* THE TWO MYTHS */}
          <section className="px-6 py-12 bg-surface-container-low">
            <div className="max-w-4xl mx-auto">
              <h2 className="text-2xl md:text-3xl font-extrabold font-headline text-center mb-10">
                {t.myths_title}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[{ q: t.myth1_q, a: t.myth1_a }, { q: t.myth2_q, a: t.myth2_a }].map((m, i) => (
                  <div key={i} className="bg-white rounded-2xl border border-slate-200 p-6 md:p-7">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-red-600 mb-3">
                      <XCircle className="w-4 h-4" />
                      {t.myth1_label}
                    </div>
                    <p className="text-base md:text-lg font-semibold text-on-background mb-4 leading-snug">{m.q}</p>
                    <p className="faq-answer text-sm md:text-base text-on-surface-variant leading-relaxed">{m.a}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ELIGIBILITY TABLE */}
          <section className="px-6 py-16 bg-white">
            <div className="max-w-5xl mx-auto">
              <h2 className="text-2xl md:text-3xl font-extrabold font-headline mb-3">{t.table_title}</h2>
              <p className="text-on-surface-variant mb-8 max-w-3xl">{t.table_intro}</p>

              <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-sm">
                <table className="w-full text-sm min-w-[720px]">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="text-left px-4 py-3 font-bold text-on-background w-1/5">{t.th_nat}</th>
                      <th className="text-left px-4 py-3 font-bold text-on-background">{t.th_household}</th>
                      <th className="text-left px-4 py-3 font-bold text-on-background">{t.th_driving}</th>
                      <th className="text-left px-4 py-3 font-bold text-on-background">{t.th_tutoring}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {t.rows.map((row, i) => (
                      <tr key={i} className={i % 2 ? 'bg-slate-50/50' : 'bg-white'}>
                        <td className="px-4 py-3 font-semibold text-on-background align-top">{row.nat}</td>
                        <Cell value={row.household} />
                        <Cell value={row.driving} />
                        <Cell value={row.tutoring} />
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-sm text-on-surface-variant mt-5 max-w-3xl leading-relaxed">{t.table_note}</p>
            </div>
          </section>

          {/* THE LAW */}
          <section className="px-6 py-16 bg-surface-container-low">
            <div className="max-w-5xl mx-auto">
              <div className="flex items-center gap-3 mb-8">
                <FileText className="w-6 h-6 text-primary" />
                <h2 className="text-2xl md:text-3xl font-extrabold font-headline">{t.law_title}</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[
                  { h: t.law1_h, p: t.law1_p },
                  { h: t.law2_h, p: t.law2_p },
                  { h: t.law3_h, p: t.law3_p },
                  { h: t.law4_h, p: t.law4_p },
                  { h: t.law5_h, p: t.law5_p },
                  { h: t.law6_h, p: t.law6_p },
                  { h: t.law7_h, p: t.law7_p },
                ].map((c, i) => (
                  <div key={i} className="bg-white rounded-2xl border border-slate-200 p-6">
                    <h3 className="text-lg font-bold font-headline text-on-background mb-2">{c.h}</h3>
                    <p className="text-sm md:text-base text-on-surface-variant leading-relaxed">{c.p}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ASYMMETRY OF RISK */}
          <section className="px-6 py-14 bg-white">
            <div className="max-w-3xl mx-auto">
              <div className="rounded-2xl border-l-4 border-gold bg-amber-50/60 p-6 md:p-8">
                <h2 className="text-xl md:text-2xl font-extrabold font-headline mb-3">{t.fair_title}</h2>
                <p className="text-sm md:text-base text-on-surface-variant leading-relaxed">{t.fair_p}</p>
              </div>
            </div>
          </section>

          {/* WHAT WE DO / DON'T */}
          <section className="px-6 py-16 bg-surface-container-low">
            <div className="max-w-5xl mx-auto">
              <h2 className="text-2xl md:text-3xl font-extrabold font-headline text-center mb-10">{t.us_title}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[
                  { h: t.us1_h, p: t.us1_p },
                  { h: t.us2_h, p: t.us2_p },
                  { h: t.us3_h, p: t.us3_p },
                  { h: t.us4_h, p: t.us4_p },
                ].map((c, i) => (
                  <div key={i} className="bg-white rounded-2xl border border-slate-200 p-6">
                    <h3 className="text-lg font-bold font-headline text-on-background mb-2">{c.h}</h3>
                    <p className="text-sm md:text-base text-on-surface-variant leading-relaxed">{c.p}</p>
                  </div>
                ))}
              </div>
              <div className="max-w-3xl mx-auto">
                <LegalDisclaimer lang={lang} />
              </div>
            </div>
          </section>

          {/* FAQ */}
          <section className="px-6 py-16 bg-white">
            <div className="max-w-3xl mx-auto">
              <h2 className="text-2xl md:text-3xl font-extrabold font-headline text-center mb-10">{t.faq_title}</h2>
              <div className="space-y-3">
                {FAQS.map((faq, i) => (
                  <details key={i} className="group bg-white rounded-xl border border-slate-200 p-5 open:shadow-md transition-all">
                    <summary className="font-bold text-on-background cursor-pointer list-none flex justify-between items-center gap-3">
                      <span>{faq.question}</span>
                      <span className="text-primary text-xl shrink-0 group-open:rotate-45 transition-transform">+</span>
                    </summary>
                    <p className="faq-answer mt-3 text-sm md:text-base text-on-surface-variant leading-relaxed">{faq.answer}</p>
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
                  href="/work-permit-wizard"
                  className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-gradient-to-br from-primary to-primary-container text-white font-bold text-base shadow-xl shadow-primary/20 hover:scale-105 transition-transform"
                >
                  {t.cta_btn_wizard} <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/helpers?nationality=thai"
                  className="inline-block px-8 py-3.5 rounded-2xl bg-white border-2 border-primary text-primary font-bold text-base hover:bg-primary/5 transition-colors"
                >
                  {t.cta_btn_browse}
                </Link>
              </div>
              <p className="mt-6 text-sm">
                <Link href="/blog/work-permits-foreign-helpers-thailand" className="text-primary font-semibold underline">
                  {t.cta_guide} →
                </Link>
              </p>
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
                    <li><Link className="text-slate-500 hover:text-primary text-sm" href="/#categories">{t.footer_hire}</Link></li>
                    <li><Link className="text-slate-500 hover:text-primary text-sm" href="/employers">{t.footer_employers}</Link></li>
                    <li><Link className="text-slate-500 hover:text-primary text-sm" href="/work-permit-wizard">Work Permit Wizard</Link></li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-bold text-slate-700 mb-4 text-sm uppercase tracking-widest font-headline whitespace-nowrap">{t.footer_company}</h4>
                  <ul className="space-y-3">
                    <li><a className="text-slate-500 hover:text-primary text-sm" href="mailto:support@thaihelper.app">{t.footer_contact}</a></li>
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
