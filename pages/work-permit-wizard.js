/**
 * /work-permit-wizard
 *
 * 5-question interactive wizard that helps families understand whether
 * they need a work permit for their helper, and what the realistic
 * cost/time tradeoffs are. Routes the user to one of four flows:
 *
 *   no_wp_needed       — Thai national, no WP required
 *   not_worth_it       — too short to amortise WP cost/time
 *   worth_it_but_slow  — bridge with a Thai helper while WP processes
 *   worth_it           — full WP track (MOU or Non-B)
 *
 * Logic lives in lib/wizard-logic.js so it can be tested independently
 * and reused by the cost calculator (Phase 2).
 */

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import SEOHead, { getBreadcrumbSchema } from '@/components/SEOHead';
import LangSwitcher from '@/components/LangSwitcher';
import { MobileMenu, ResourcesDropdown } from '@/components/MobileMenu';
import LegalDisclaimer from '@/components/LegalDisclaimer';
import { useLang } from './_app';
import { CITY_OPTIONS } from '@/lib/constants/cities';
import {
  NATIONALITY_OPTIONS,
  HELPER_STATUS_OPTIONS,
  VISA_TYPE_OPTIONS,
  DURATION_OPTIONS,
  MOU_DW_NATIONALITIES,
  getWizardResult,
} from '@/lib/wizard-logic';

// ─── TRANSLATIONS ─────────────────────────────────────────────────────────────
const T = {
  en: {
    page_title: 'Hire a non-Thai helper legally — Work Permit Wizard | ThaiHelper',
    meta_desc: 'Every non-Thai worker in Thailand needs a work permit. This free 5-step wizard tells you whether starting the WP process for your candidate is worth it, what it costs, how long it takes and what to do next.',
    nav_employers: 'For Families',
    nav_helpers: 'For Helpers',
    nav_employers: 'For Families',
    nav_blog: 'Blog',
    nav_login: 'Login',
    nav_cta: 'Register – Free',
    nav_resources: 'Resources',
    nav_browse_helpers: 'Browse Helpers',
    nav_directory: 'Expert Directory',
    nav_legal: 'Work Permit Rules',
    rule_more: 'Which nationalities may do which work — the full rules →',
    nav_about: 'About',
    nav_faq: 'FAQ',

    hero_eyebrow: 'Work Permit Wizard',
    hero_h1: 'Hiring a non-Thai helper? Let\'s make it legal.',
    hero_sub: 'Five quick questions, no signup. The wizard tells you whether starting the work permit process for your specific candidate is worth it — and exactly what to do next.',
    rule_label: 'The basic rule',
    rule_text: 'In Thailand, every non-Thai worker needs a work permit — no exceptions, not even on a tourist, retirement, dependent or education visa. The only people who can work without one are Thai nationals. And needing a permit is not the same as being able to get one: for household work, permits are issued only to nationals of Myanmar, Laos and Cambodia under Thailand\'s labour MOUs, while driving is closed to every foreigner outright. This wizard tells you which case your candidate falls into, and whether the process is worth it given the cost and timeline.',

    ssf_label: '💼 Coming: social security for household staff',
    ssf_text: 'Separate from the work permit, and it applies whether your helper is Thai or foreign. On 25 August 2026 the Cabinet approved in principle a draft Royal Decree bringing household staff — nanny, housekeeper, cook, gardener, family driver — into compulsory social security under Section 33, removing an exclusion that has stood for decades. It is not in force yet: the Council of State has to finish its review, it must be published in the Royal Gazette and a 180-day transition follows. When it lands, the employer contribution is 5 % of wages within the 1,650–17,500 THB band — roughly 9,000 THB a year on a 15,000 THB salary. Worth building into your budget now rather than being surprised by it.',

    deadline_label: '⏳ If your helper already has a permit: 11 December 2026',
    deadline_soon: 'Only {n} days left to file. If you employ an MOU helper and nobody has confirmed who is submitting the renewal, this is the week to find out.',
    deadline_text: 'This one is a date, not a rule. Lao, Myanmar and Vietnamese workers whose permission to work ends on 11 December 2026 have to have their renewal filed by that day — the e-WorkPermit window opened on 8 September 2026 and closes at 16:30 on 11 December, fee 1,000 THB. Filed in time, the worker is covered to 11 December 2027. Missed, the worker is undocumented and you are employing someone without valid permission. If you already employ an MOU helper, check now whose job it is to file — yours, theirs or an agent\'s — rather than assuming it is handled.',

    newmou_label: '🆕 New source countries — does this change anything?',
    newmou_text: 'Thailand signed a labour MOU and an employment agreement with Sri Lanka on 14 September 2026, covering an initial 10,000 workers on two-year contracts, with frameworks for Nepal and Bangladesh announced for 2027. Worth knowing, because it gets quoted as proof that Thailand is opening up: the announced sectors are construction, manufacturing and agriculture, and household work is not among them. For a family hiring a nanny, housekeeper or carer, nothing has changed. We will update this page if the implementing rules add domestic service.',

    enforcement_label: '🚨 Active enforcement — May 2026, sharpened Aug 2026',
    enforcement_text: 'After a 1 May 2026 raid on an unlicensed school in Koh Phangan (9 arrests), Labour Minister Julapun Amornvivat ordered nationwide inspections under the Trai Thep Phithak task force. FY2026 tally to date: 74,000+ businesses checked, 1,700+ foreigners caught in reserved occupations. Statutory penalties (Royal Decree on Foreign Workers Management B.E. 2560, as amended 2018) for employing a worker without a valid work permit: 10,000–100,000 THB per worker for the employer; repeat offences add 50,000–200,000 THB per worker, up to 1 year prison and a 3-year ban on hiring foreigners. The worker faces 5,000–50,000 THB, deportation and a 2-year bar on reapplying for a work permit. Since 28 August 2026, the new PM Office Regulation on Deportation B.E. 2569 adds a formal deportation procedure with a re-entry ban. High-profile fines like the 800,000 THB Phuket villa case are 100k × 8 workers — not 800k per person.',

    step_label: 'Step {n} of 5',
    btn_back: '← Back',
    btn_next: 'Next →',
    btn_restart: 'Start over',

    q1_title: 'Where do you live in Thailand?',
    q1_sub: 'Your city affects which immigration office handles the paperwork and how long it usually takes.',
    q1_placeholder: '— Select your city —',

    q2_title: 'What is your helper\'s nationality?',
    q2_sub: 'Thailand\'s bilateral labour MOUs (Cambodia 2003, Laos 2002, Myanmar 2003 — renewed 2015–2016) cover the household-worker permit category for those three nationalities only — and of those, only Myanmar and Laos are open to new workers today; Cambodia has been closed to new admissions since late 2025. Filipino, Vietnamese, Western and other workers cannot be hired by a private family under a domestic-worker WP at all.',

    q3_title: 'What is your helper\'s current status?',
    q3_sub: 'Already-employed helpers can often follow a faster transfer path; brand-new hires take longer.',

    q4_title: 'What visa does your helper currently hold?',
    q4_sub: 'Only relevant if they\'re already in Thailand. Pick the closest match.',

    q5_title: 'How long do you plan to employ this helper?',
    q5_sub: 'Work permits cost time and money up front, so the longer the relationship, the more they make sense.',

    // Results — common
    result_disclaimer_title: 'Before you continue',
    result_disclaimer: 'I understand this is general information, not legal advice.',
    result_label_track_mou: 'MOU process (Myanmar / Laos)',
    result_estimated_cost: 'Estimated cost',
    result_estimated_time: 'Estimated time',
    result_thb: 'THB',

    // Myanmar-specific 2026 compliance notice — shown on every MOU result
    // where the helper is Myanmar.
    myanmar_notice_title: '📌 2026 status notes for Myanmar workers',
    myanmar_notice_b1: 'Myanmar-side paperwork: workers typically need a valid Myanmar passport, CI (Certificate of Identity) or PJ (Passport for Job), plus their original Myanmar NRC and household register for the embassy/CI steps. This is a Myanmar-side requirement, not a Thai DoE checklist, and it is where most of the delay sits.',
    myanmar_notice_b2: 'Renewal cycle: workers who renewed successfully hold temporary stay and work authorisation to 11 December 2027 under the Cabinet resolution of 14 July 2026 — roughly 770,000 Lao, Myanmar and Vietnamese workers in total. The renewal application itself has to be filed by 11 December 2026, so check where your candidate sits in that cycle rather than assuming the 2027 date applies to them.',
    myanmar_notice_b3: 'Two-part status: (a) workers who missed the 31 March 2026 submission deadline are currently undocumented — verify the permit itself rather than taking a candidate\'s word for it. (b) Those who did renew have a 60-day window (previously 30) to find a new employer if they leave a job. For a fresh import, expect the bottleneck on the Myanmar side: departures for MOU recruitment have been disrupted repeatedly since 2024, and processing runs around 90 days even when it is moving.',

    // Result: not legally allowed for domestic work
    nla_h2: 'Domestic-worker permits aren\'t available for this nationality.',
    nla_p: 'Thailand\'s bilateral labour MOUs (Cambodia 2003, Laos 2002, Myanmar 2003 — renewed 2015–2016) are the only pathway to a work permit in the "domestic worker" category — and of those only Myanmar and Laos are open to new workers today, Cambodia having been closed to new admissions since late 2025. Vietnamese workers are in the wider CLMV MOU but only for fishery/construction, not household work. A private family cannot sponsor a household-worker WP for a Filipino, Indonesian, Western or other non-MOU3 helper. In practice you may see Filipinas working in Thai homes on company-sponsored Non-B permits in a skilled category (private tutor, governess, childcare specialist, household manager) arranged by nanny agencies like Madawa, Ayasan or Care Nest, or a family-owned Thai company. This route exists but is legally fragile: if a Labour inspector finds the daily role is actually domestic rather than the permitted skilled category, the permit is revoked, the sponsoring company/family is fined 10,000–100,000 THB per worker (Section 102, Royal Decree 2017), and since 28 August 2026 the worker faces formal deportation + re-entry ban under the new PM Office Regulation on Deportation.',
    nla_alt_title: 'Legal alternatives:',
    nla_alt1_h: 'Hire a Thai national',
    nla_alt1_p: 'No work permit required. Largest pool, fastest to start.',
    nla_alt1_cta: 'Browse Thai helpers',
    nla_alt2_h: 'Hire from Myanmar or Laos',
    nla_alt2_p: 'The nationalities for which a household-worker WP can actually be issued today. Process takes 3–6 months. Cambodia is on the treaty list but closed to new workers.',
    nla_alt2_cta: 'Browse MOU helpers',
    nla_alt3_h: 'Talk to an immigration lawyer',
    nla_alt3_p: 'Narrow legal pathways: (1) diplomatic households — statutorily exempt under the Alien Working Act; (2) Non-B permits for genuinely skilled roles (private tutor, governess, childcare specialist, household manager) sponsored by a registered Thai employer — schools, licensed nanny agencies (Madawa, Ayasan, Care Nest and similar) or a family-owned Thai company. The role performed must actually match the WP category, not just on paper — Feb 2025 Bangkok language-school raids and the ongoing Trai Thep Phithak task force do inspect. Get qualified advice before relying on this.',
    nla_alt3_cta: 'Find experts in your city',

    // Result: Cambodia — MOU intact on paper, admissions shut in practice
    cam_h2: 'Cambodia: no new work permits are being issued.',
    cam_p_lead: 'Cambodia is one of the three countries whose labour MOU with Thailand covers household work, so on paper this looks like an ordinary MOU hire. In practice it has not been one for about a year, and the treaty text is not the operative answer here.',
    cam_p_facts: 'After a landmine injured a Thai soldier in November 2025, the government suspended the extension policy covering roughly 100,000 Cambodian workers. On 9 March 2026 the Ministry of Labour set out five measures, the second of them explicit: no new Cambodian workers will be admitted, and only those already holding valid permits will be managed. The Ministry has said repeatedly since that there is no policy to reopen the border, despite sustained pressure from Thai business groups. Renewals for Cambodian nationals were put on hold while Lao, Myanmar and Vietnamese renewals carried on — and the Cabinet extension of 14 July 2026, which runs to 11 December 2027, covers those three countries and pointedly leaves Cambodia out.',
    cam_new_h: 'If your candidate is not yet in Thailand',
    cam_new_p: 'There is no route at all at the moment. No new Cambodian worker can be brought in under the MOU, whatever an agent offers you. Treat anyone promising a fresh Cambodian household permit as a warning sign rather than an opportunity — this is exactly the gap that recruitment scams fill.',
    cam_here_h: 'If your candidate is already in Thailand',
    cam_here_p: 'It may still be possible, but it is time-limited and nothing should be assumed. Ask to see the permit itself and check the expiry date before agreeing anything. The bulk of Cambodian MOU workers were on four-year terms that expired between November 2025 and December 2026, so by now many permits have simply run out. The group still covered is those who renewed after 13 February 2025: they are authorised to stay and work until 13 February 2027, with one further renewal available to 13 February 2029. Anything outside that is almost certainly expired. Whether a transfer to a new employer can actually be processed is the open question, since the renewal track for Cambodians was suspended — confirm with the Department of Employment or a licensed agent before either of you relies on it.',
    cam_alt_title: 'What works instead:',

    // Result: no WP needed
    no_wp_h2: 'Good news — no work permit needed.',
    no_wp_p: 'Thai nationals can work for any household in Thailand without a separate work permit. You can hire directly and pay social-security contributions if the engagement is regular.',
    no_wp_cta_browse: 'Browse Thai helpers',

    // Result: not worth it
    nw_h2: 'A work permit is probably not worth it for this engagement.',
    nw_p: 'Work-permit fees and processing time usually only pay off if you employ someone for at least 6 months. Here\'s what we\'d suggest instead:',
    nw_rec1_h: 'Hire a Thai helper',
    nw_rec1_p: 'Thai nationals don\'t need a work permit. Browse profiles in your city.',
    nw_rec1_cta: 'See Thai helpers',
    nw_rec2_h: 'Message a helper and ask',
    nw_rec2_p: 'Some helpers already have a valid work permit from a previous employer. Ask before assuming.',
    nw_rec2_cta: 'Browse all helpers',
    nw_rec3_h: 'Talk to a licensed agency',
    nw_rec3_p: 'For very short jobs (one-off events, short-term care) a licensed agency can supply a helper who is already work-permit-covered through them.',

    // Result: worth it but slow
    ws_h2: 'A work permit is worth it — but the process takes time.',
    ws_p: 'For 3–6 month engagements, the maths usually works, but the paperwork can take longer than the job itself. The pragmatic approach is to bridge.',
    ws_rec1_h: 'Hire a Thai helper as a bridge',
    ws_rec1_p: 'Get someone who can start immediately while you sort out the WP for your preferred candidate.',
    ws_rec1_cta: 'Browse Thai helpers',
    ws_rec2_h: 'Find a helper with a valid work permit',
    ws_rec2_p: 'Some helpers already have a valid WP — fastest route, no waiting.',
    ws_rec2_cta: 'See helpers with WP',
    ws_rec3_h: 'Get expert help',
    ws_rec3_p: 'An immigration lawyer or licensed agency can run the WP application in parallel.',
    ws_rec3_cta: 'Find experts in your city',

    // Result: worth it
    wi_h2: 'A work permit makes sense for this engagement.',
    wi_p_long: 'For a long-term arrangement, the upfront cost amortises well. Here\'s a practical plan:',
    wi_step1_h: 'Confirm the candidate',
    wi_step1_p: 'Pick your helper before you start any paperwork — the application is tied to one specific employer/employee pair.',
    wi_step2_h: 'Engage an expert',
    wi_step2_p: 'A lawyer or licensed visa agent will run the application end-to-end. Doing this yourself is technically possible but slow and error-prone.',
    wi_step3_h: 'Plan a bridge',
    wi_step3_p: 'Hire a Thai helper short-term while paperwork is being processed.',
    wi_transfer: 'Because the helper is already employed (or already on a Non-B), a transfer is usually faster than starting fresh.',
    wi_cta_experts: 'Find experts in your city',
    wi_cta_bridge: 'Browse Thai helpers (bridge)',

    // Footer
    footer_desc: 'ThaiHelper connects families and expats in Thailand with trusted household staff.',
    footer_product: 'Product', footer_pricing: 'Pricing', footer_employers: 'For Families',
    footer_company: 'Company', footer_contact: 'Contact', footer_about: 'About', footer_faq: 'FAQ',
    footer_legal: 'Legal', footer_privacy: 'Privacy Policy', footer_terms: 'Terms of Service',
  },
  th: {
    page_title: 'จ้างผู้ช่วยที่ไม่ใช่คนไทยอย่างถูกกฎหมาย — ตัวช่วยใบอนุญาตทำงาน | ThaiHelper',
    meta_desc: 'คนต่างชาติทุกคนที่ทำงานในประเทศไทยต้องมีใบอนุญาตทำงาน แบบสอบถามฟรี 5 ขั้นตอนนี้จะบอกคุณว่าควรเริ่มกระบวนการ WP สำหรับผู้สมัครของคุณหรือไม่ ค่าใช้จ่าย ระยะเวลา และขั้นตอนถัดไป',
    nav_employers: 'สำหรับครอบครัว',
    nav_helpers: 'สำหรับผู้ช่วย',
    nav_employers: 'สำหรับครอบครัว',
    nav_blog: 'บล็อก',
    nav_login: 'เข้าสู่ระบบ',
    nav_cta: 'สมัคร – ฟรี',
    nav_resources: 'แหล่งข้อมูล',
    nav_browse_helpers: 'ดูผู้ช่วย',
    nav_directory: 'รายชื่อผู้เชี่ยวชาญ',
    nav_legal: 'กฎใบอนุญาตทำงาน',
    rule_more: 'สัญชาติใดทำงานประเภทใดได้บ้าง — ดูกฎฉบับเต็ม →',
    nav_about: 'เกี่ยวกับเรา',
    nav_faq: 'คำถามที่พบบ่อย',

    hero_eyebrow: 'ตัวช่วยใบอนุญาตทำงาน',
    hero_h1: 'จ้างผู้ช่วยที่ไม่ใช่คนไทย? มาทำให้ถูกกฎหมายกัน',
    hero_sub: 'ห้าคำถามสั้นๆ ไม่ต้องสมัครสมาชิก แบบสอบถามจะบอกคุณว่าการเริ่มกระบวนการขอใบอนุญาตทำงานสำหรับผู้สมัครของคุณคุ้มค่าหรือไม่ และต้องทำอะไรต่อไป',
    rule_label: 'กฎพื้นฐาน',
    rule_text: 'ในประเทศไทย คนต่างชาติทุกคนที่ทำงานต้องมีใบอนุญาตทำงาน ไม่มีข้อยกเว้น แม้จะอยู่ด้วยวีซ่าท่องเที่ยว เกษียณอายุ ผู้ติดตาม หรือนักเรียน เฉพาะคนไทยเท่านั้นที่ทำงานได้โดยไม่ต้องมีใบอนุญาต และการที่ต้องมีใบอนุญาตไม่ได้แปลว่าจะขอได้ สำหรับงานบ้าน ใบอนุญาตออกให้เฉพาะคนสัญชาติเมียนมา ลาว และกัมพูชา ภายใต้ MOU ด้านแรงงานเท่านั้น ส่วนงานขับรถปิดสำหรับคนต่างด้าวทุกคน แบบสอบถามนี้จะบอกว่าผู้สมัครของคุณอยู่ในกรณีใด และกระบวนการคุ้มค่าหรือไม่เมื่อพิจารณาค่าใช้จ่ายและระยะเวลา',

    enforcement_label: '🚨 การบังคับใช้กฎหมายเข้มข้น — เริ่ม พ.ค. 2569, เข้มขึ้น ส.ค. 2569',
    enforcement_text: 'หลังเหตุการณ์บุกค้นโรงเรียนผิดกฎหมายที่เกาะพะงัน 1 พ.ค. 2569 (จับกุม 9 คน) รมว.แรงงาน จุลพันธ์ อมรวิวัฒน์ สั่งตรวจสอบทั่วประเทศผ่านชุดเฉพาะกิจไตรเทพพิทักษ์ ยอดปีงบ 2569 ถึงปัจจุบัน: ตรวจสอบสถานประกอบการกว่า 74,000 แห่ง พบชาวต่างชาติทำงานในอาชีพสงวนกว่า 1,700 ราย ค่าปรับตามกฎหมาย (พ.ร.ก.การบริหารจัดการการทำงานของคนต่างด้าว พ.ศ. 2560 แก้ไขเพิ่มเติม 2561) สำหรับนายจ้างที่จ้างแรงงานต่างชาติไม่มี WP: 10,000–100,000 บาท ต่อคน ผู้กระทำผิดซ้ำเพิ่มอีก 50,000–200,000 บาท ต่อคน จำคุกสูงสุด 1 ปี และห้ามจ้างแรงงานต่างชาติ 3 ปี ลูกจ้างถูกปรับ 5,000–50,000 บาท ถูกส่งกลับ และห้ามขอ WP ใหม่ 2 ปี ตั้งแต่ 28 ส.ค. 2569 ระเบียบสำนักนายกรัฐมนตรีว่าด้วยการเนรเทศ พ.ศ. 2569 เพิ่มขั้นตอนเนรเทศอย่างเป็นทางการพร้อมห้ามกลับเข้าประเทศ กรณีฟูเก็ตที่ปรับ 800,000 บาทเป็นการคำนวณ 100,000 บาท × 8 คน ไม่ใช่ 800,000 บาทต่อคน',

    step_label: 'ขั้นตอนที่ {n} จาก 5',
    btn_back: '← ย้อนกลับ',
    btn_next: 'ถัดไป →',
    btn_restart: 'เริ่มใหม่',

    q1_title: 'คุณอาศัยอยู่ที่ไหนในประเทศไทย?',
    q1_sub: 'เมืองของคุณส่งผลต่อสำนักงานตรวจคนเข้าเมืองและระยะเวลาดำเนินการ',
    q1_placeholder: '— เลือกเมืองของคุณ —',

    q2_title: 'ผู้ช่วยของคุณสัญชาติอะไร?',
    q2_sub: 'MOU แรงงานทวิภาคีของไทย (กัมพูชา 2546, ลาว 2545, พม่า 2546 — ต่ออายุ 2558–2559) ครอบคลุมใบอนุญาตทำงานประเภทงานบ้านเฉพาะสามสัญชาตินี้เท่านั้น คนฟิลิปปินส์ เวียดนาม ตะวันตก และสัญชาติอื่นๆ ไม่สามารถถูกจ้างโดยครอบครัวเอกชนภายใต้ WP งานบ้านได้',

    q3_title: 'สถานะปัจจุบันของผู้ช่วยคุณคืออะไร?',
    q3_sub: 'ผู้ช่วยที่ทำงานอยู่แล้วมักจะใช้เส้นทางการโอนย้ายที่เร็วกว่า การจ้างใหม่ใช้เวลานานกว่า',

    q4_title: 'ผู้ช่วยของคุณถือวีซ่าประเภทใดในปัจจุบัน?',
    q4_sub: 'เกี่ยวข้องเฉพาะเมื่อพวกเขาอยู่ในประเทศไทยแล้ว',

    q5_title: 'คุณวางแผนจ้างผู้ช่วยคนนี้นานเท่าไหร่?',
    q5_sub: 'ใบอนุญาตทำงานมีต้นทุนเวลาและเงินล่วงหน้า ยิ่งความสัมพันธ์ยาวนานเท่าไหร่ก็ยิ่งคุ้มค่า',

    result_disclaimer_title: 'ก่อนคุณดำเนินการต่อ',
    result_disclaimer: 'ฉันเข้าใจว่านี่เป็นข้อมูลทั่วไปไม่ใช่คำแนะนำทางกฎหมาย',
    result_label_track_mou: 'กระบวนการ MOU (พม่า / ลาว)',
    result_estimated_cost: 'ค่าใช้จ่ายโดยประมาณ',
    result_estimated_time: 'เวลาโดยประมาณ',
    result_thb: 'บาท',

    // ข้อกำหนดปี 2026 เฉพาะแรงงานพม่า — แสดงเมื่อสัญชาติ = พม่า + MOU
    ssf_label: '💼 กำลังจะมา: ประกันสังคมสำหรับลูกจ้างทำงานบ้าน',
    ssf_text: 'เรื่องนี้แยกจากใบอนุญาตทำงาน และใช้กับลูกจ้างทั้งคนไทยและคนต่างด้าว เมื่อวันที่ 25 สิงหาคม 2569 คณะรัฐมนตรีเห็นชอบในหลักการร่างพระราชกฤษฎีกาที่นำลูกจ้างทำงานบ้าน ได้แก่ พี่เลี้ยงเด็ก แม่บ้าน แม่ครัว คนสวน และคนขับรถประจำบ้าน เข้าสู่ระบบประกันสังคมภาคบังคับตามมาตรา 33 ซึ่งยกเลิกข้อยกเว้นที่มีมานานหลายสิบปี ขณะนี้ยังไม่มีผลบังคับใช้ ต้องผ่านการตรวจพิจารณาของสำนักงานคณะกรรมการกฤษฎีกา ประกาศในราชกิจจานุเบกษา และมีระยะเปลี่ยนผ่าน 180 วัน เมื่อมีผลบังคับใช้ นายจ้างจ่ายสมทบร้อยละ 5 ของค่าจ้างในช่วง 1,650–17,500 บาท หรือราว 9,000 บาทต่อปีสำหรับค่าจ้าง 15,000 บาท ควรเผื่อไว้ในงบประมาณตั้งแต่ตอนนี้',

    deadline_label: '⏳ หากผู้ช่วยของคุณมีใบอนุญาตอยู่แล้ว: 11 ธันวาคม 2569',
    deadline_soon: 'เหลือเวลายื่นอีกเพียง {n} วัน หากคุณจ้างผู้ช่วยระบบ MOU อยู่ และยังไม่มีใครยืนยันว่าใครเป็นผู้ยื่นต่ออายุ สัปดาห์นี้คือเวลาที่ต้องตรวจสอบ',
    deadline_text: 'ข้อนี้เป็นกำหนดวัน ไม่ใช่กฎเกณฑ์ แรงงานลาว เมียนมา และเวียดนามที่สิทธิทำงานสิ้นสุดวันที่ 11 ธันวาคม 2569 ต้องยื่นต่ออายุภายในวันดังกล่าว ระบบ e-WorkPermit เปิดตั้งแต่วันที่ 8 กันยายน 2569 และปิดเวลา 16:30 น. ของวันที่ 11 ธันวาคม ค่าธรรมเนียม 1,000 บาท หากยื่นทัน แรงงานจะได้รับความคุ้มครองถึงวันที่ 11 ธันวาคม 2570 หากพลาด แรงงานจะไม่มีเอกสารถูกต้อง และคุณกำลังจ้างผู้ที่ไม่มีสิทธิทำงาน หากคุณจ้างผู้ช่วยระบบ MOU อยู่แล้ว ควรตรวจสอบตอนนี้ว่าใครเป็นผู้ยื่น คุณ ลูกจ้าง หรือตัวแทน แทนที่จะคิดว่ามีคนจัดการให้แล้ว',

    newmou_label: '🆕 ประเทศต้นทางใหม่ — เปลี่ยนอะไรหรือไม่?',
    newmou_text: 'ไทยลงนาม MOU ด้านแรงงานและข้อตกลงการจ้างงานกับศรีลังกาเมื่อวันที่ 14 กันยายน 2569 ครอบคลุมแรงงานชุดแรก 10,000 คน สัญญา 2 ปี และมีกรอบความร่วมมือกับเนปาลและบังกลาเทศที่ประกาศไว้สำหรับปี 2570 เรื่องนี้ถูกยกมาอ้างบ่อยว่าไทยกำลังเปิดรับมากขึ้น แต่สาขาที่ประกาศคือก่อสร้าง การผลิต และเกษตรกรรม ไม่รวมงานบ้าน สำหรับครอบครัวที่ต้องการจ้างพี่เลี้ยงเด็ก แม่บ้าน หรือผู้ดูแล จึงไม่มีอะไรเปลี่ยนแปลง เราจะอัปเดตหน้านี้หากระเบียบปฏิบัติเพิ่มงานรับใช้ในบ้านเข้าไป',

    // ผลลัพธ์: กัมพูชา — MOU ยังอยู่บนกระดาษ แต่ปิดรับคนใหม่
    cam_h2: 'กัมพูชา: ขณะนี้ไม่มีการออกใบอนุญาตทำงานใหม่',
    cam_p_lead: 'กัมพูชาเป็นหนึ่งในสามประเทศที่ MOU ด้านแรงงานกับไทยครอบคลุมงานบ้าน บนกระดาษจึงดูเหมือนการจ้างผ่าน MOU ตามปกติ แต่ในทางปฏิบัติไม่ได้เป็นเช่นนั้นมาประมาณหนึ่งปีแล้ว ตัวบทข้อตกลงจึงไม่ใช่คำตอบที่ใช้ได้จริงในกรณีนี้',
    cam_p_facts: 'หลังเหตุทุ่นระเบิดทำให้ทหารไทยบาดเจ็บเมื่อเดือนพฤศจิกายน 2568 รัฐบาลระงับมาตรการขยายเวลาที่ครอบคลุมแรงงานกัมพูชาราว 100,000 คน ต่อมาวันที่ 9 มีนาคม 2569 กระทรวงแรงงานประกาศมาตรการ 5 ข้อ โดยข้อที่สองระบุชัดว่าจะไม่รับแรงงานกัมพูชาเข้ามาใหม่ และจะบริหารจัดการเฉพาะผู้ที่ถือใบอนุญาตทำงานที่ยังไม่หมดอายุเท่านั้น กระทรวงยืนยันหลายครั้งว่าไม่มีนโยบายเปิดด่านอีก แม้ภาคธุรกิจไทยจะกดดันอย่างต่อเนื่อง การต่ออายุสำหรับคนสัญชาติกัมพูชาถูกพักไว้ ขณะที่ลาว พม่า และเวียดนามยังต่ออายุได้ตามปกติ และมติคณะรัฐมนตรีวันที่ 14 กรกฎาคม 2569 ที่ขยายถึงวันที่ 11 ธันวาคม 2570 ครอบคลุมสามประเทศนั้น โดยไม่รวมกัมพูชา',
    cam_new_h: 'หากผู้สมัครยังไม่ได้อยู่ในประเทศไทย',
    cam_new_p: 'ขณะนี้ไม่มีช่องทางใดเลย ไม่สามารถนำแรงงานกัมพูชาเข้ามาใหม่ภายใต้ MOU ได้ ไม่ว่านายหน้าจะเสนออะไรก็ตาม หากมีผู้รับปากว่าจะทำใบอนุญาตทำงานบ้านให้คนกัมพูชาใหม่ ให้ถือเป็นสัญญาณอันตราย ไม่ใช่โอกาส เพราะช่องว่างนี้คือจุดที่มิจฉาชีพด้านการจัดหางานเข้ามา',
    cam_here_h: 'หากผู้สมัครอยู่ในประเทศไทยแล้ว',
    cam_here_p: 'อาจยังเป็นไปได้ แต่มีกรอบเวลาจำกัดและไม่ควรคาดเดา ขอดูใบอนุญาตตัวจริงและตรวจวันหมดอายุก่อนตกลงใดๆ แรงงานกัมพูชาภายใต้ MOU ส่วนใหญ่อยู่ในวาระสี่ปีที่สิ้นสุดระหว่างเดือนพฤศจิกายน 2568 ถึงธันวาคม 2569 ดังนั้นถึงตอนนี้ใบอนุญาตจำนวนมากหมดอายุไปแล้ว กลุ่มที่ยังได้รับความคุ้มครองคือผู้ที่ต่ออายุหลังวันที่ 13 กุมภาพันธ์ 2568 ซึ่งได้รับอนุญาตให้อยู่และทำงานถึงวันที่ 13 กุมภาพันธ์ 2570 และต่ออายุได้อีกครั้งถึงวันที่ 13 กุมภาพันธ์ 2572 นอกเหนือจากนั้นแทบจะหมดอายุแล้วทั้งหมด ประเด็นที่ยังไม่ชัดคือการโอนย้ายไปนายจ้างใหม่จะดำเนินการได้จริงหรือไม่ เพราะการต่ออายุสำหรับคนกัมพูชาถูกพักไว้ ควรยืนยันกับกรมการจัดหางานหรือตัวแทนที่ได้รับอนุญาตก่อนที่ทั้งสองฝ่ายจะยึดถือเป็นแผน',
    cam_alt_title: 'ทางเลือกที่ใช้ได้จริง:',

    myanmar_notice_title: '📌 สถานะปี 2026 สำหรับแรงงานพม่า',
    myanmar_notice_b1: 'ฝั่งพม่า: ขั้นตอนที่สถานทูตและสถานกงสุลพม่าเข้มงวดขึ้นตั้งแต่ปี 2024 แรงงานต้องมีหนังสือเดินทางพม่า CI หรือ PJ ที่ใช้ได้ พร้อม NRC ตัวจริงและสำเนาทะเบียนบ้านพม่า (Form 10) สำหรับขั้นตอนสถานทูต/CI ตั้งแต่ ม.ค. 2569 มีความล่าช้าจากการอนุมัติก่อนเดินทางของรัฐบาลทหารพม่า เป็นข้อกำหนดฝั่งพม่า ไม่ใช่ของกรมการจัดหางานไทย',
    myanmar_notice_b2: 'ขยายเวลาศูนย์ CI: ศูนย์บริการ CI ของพม่าในไทยเปิดถึง 17 ส.ค. 2569 เฉพาะแรงงานที่อยู่ในกลุ่ม มติคณะรัฐมนตรี ก.ย. 2567 ซึ่ง WP หมดอายุ 31 มี.ค. 2569 และยังต้องดำเนินการ CI ไม่ใช่การขยายเส้นตาย WP ฝั่งไทยทั่วไป',
    myanmar_notice_b3: 'สถานะสองส่วน: (ก) แรงงานที่พลาดเส้นตายยื่นต่ออายุ 31 มี.ค. 2569 (ประมาณ 375,000 จาก 890,000 คน CLMV ตามข้อมูลกระทรวงแรงงาน) ปัจจุบันอยู่ในสถานะไม่ถูกต้อง — โปรดตรวจสอบสถานะ WP ของผู้สมัครก่อนตัดสินใจจ้าง (ข) แรงงานที่ต่ออายุสำเร็จได้รับการขยายเวลาพำนักและใบอนุญาตทำงานถึง 11 ธ.ค. 2570 (มติคณะรัฐมนตรี 14 ก.ค. 2569) พร้อมช่วงเวลา 60 วัน (เพิ่มจาก 30 วัน) เพื่อหางานใหม่หากลาออกจากงานเดิม',

    // ผลลัพธ์: ไม่อนุญาตทางกฎหมายสำหรับงานในบ้าน
    nla_h2: 'ใบอนุญาตทำงานประเภทแรงงานในบ้านไม่มีสำหรับสัญชาตินี้',
    nla_p: 'MOU แรงงานทวิภาคีของไทย (กัมพูชา 2546, ลาว 2545, พม่า 2546 — ต่ออายุ 2558–2559) เป็นเส้นทางเดียวสู่ใบอนุญาตทำงานประเภท "แรงงานในบ้าน" คนเวียดนามอยู่ใน MOU CLMV กว้างกว่า แต่เฉพาะประมง/ก่อสร้าง ไม่ใช่งานบ้าน ครอบครัวเอกชนไม่สามารถสนับสนุน WP งานบ้านสำหรับคนฟิลิปปินส์ อินโดนีเซีย ตะวันตก หรือสัญชาติอื่นๆ ได้ ในทางปฏิบัติคุณอาจเห็นฟิลิปปินส์ทำงานในบ้านคนไทยด้วย Non-B WP ที่บริษัทสนับสนุนในหมวดหมู่เฉพาะทาง (ครูสอนส่วนตัว พี่เลี้ยงเด็ก นักดูแลเด็ก ผู้จัดการบ้าน) จัดการโดยเอเจนซี่พี่เลี้ยงเช่น Madawa, Ayasan หรือ Care Nest หรือบริษัทไทยของครอบครัวเอง เส้นทางนี้มีอยู่จริง แต่มีความเปราะบางทางกฎหมาย: หากผู้ตรวจสอบแรงงานพบว่าหน้าที่จริงเป็นงานบ้านไม่ใช่หมวดหมู่ที่อนุญาต WP จะถูกเพิกถอน บริษัท/ครอบครัวผู้สนับสนุนถูกปรับ 10,000–100,000 บาท ต่อคน (มาตรา 102 พ.ร.ก. 2560) และตั้งแต่ 28 ส.ค. 2569 ลูกจ้างเผชิญการเนรเทศอย่างเป็นทางการและห้ามกลับเข้าประเทศตามระเบียบสำนักนายกฯ ใหม่',
    nla_alt_title: 'ทางเลือกที่ถูกกฎหมาย:',
    nla_alt1_h: 'จ้างคนไทย',
    nla_alt1_p: 'ไม่ต้องมีใบอนุญาตทำงาน กลุ่มใหญ่ที่สุด เริ่มงานได้เร็วที่สุด',
    nla_alt1_cta: 'ดูผู้ช่วยคนไทย',
    nla_alt2_h: 'จ้างจากพม่าหรือลาว',
    nla_alt2_p: 'สัญชาติที่ออกใบอนุญาตทำงานบ้านได้จริงในปัจจุบัน กระบวนการใช้เวลา 3–6 เดือน ส่วนกัมพูชาอยู่ในรายชื่อข้อตกลงแต่ปิดรับแรงงานใหม่',
    nla_alt2_cta: 'ดูผู้ช่วย MOU',
    nla_alt3_h: 'ปรึกษาทนายความตรวจคนเข้าเมือง',
    nla_alt3_p: 'ทางเลือกทางกฎหมายที่แคบ: (1) ครัวเรือนทูต — ได้รับยกเว้นตามพระราชบัญญัติการทำงานของคนต่างด้าว (2) Non-B WP สำหรับบทบาทเฉพาะทางที่แท้จริง (ครูสอนส่วนตัว พี่เลี้ยงเด็ก นักดูแลเด็ก ผู้จัดการบ้าน) โดยมีนายจ้างไทยที่จดทะเบียนเป็นผู้สนับสนุน — โรงเรียน เอเจนซี่พี่เลี้ยงที่ได้รับอนุญาต (Madawa, Ayasan, Care Nest และอื่นๆ) หรือบริษัทไทยของครอบครัวเอง บทบาทที่ทำจริงต้องสอดคล้องกับประเภท WP ไม่ใช่เพียงในนาม — การบุกโรงเรียนสอนภาษาในกรุงเทพฯ ก.พ. 2568 และชุดเฉพาะกิจไตรเทพพิทักษ์ที่ยังปฏิบัติหน้าที่มีการตรวจสอบจริง ขอคำปรึกษาผู้เชี่ยวชาญก่อนตัดสินใจ',
    nla_alt3_cta: 'หาผู้เชี่ยวชาญในเมืองของคุณ',

    no_wp_h2: 'ข่าวดี — ไม่ต้องมีใบอนุญาตทำงาน',
    no_wp_p: 'คนไทยสามารถทำงานในครัวเรือนในประเทศไทยได้โดยไม่ต้องมีใบอนุญาตทำงานแยกต่างหาก คุณสามารถจ้างได้โดยตรงและจ่ายเงินสมทบประกันสังคมหากการจ้างงานเป็นประจำ',
    no_wp_cta_browse: 'ดูผู้ช่วยคนไทย',

    nw_h2: 'ใบอนุญาตทำงานอาจไม่คุ้มค่าสำหรับการจ้างงานนี้',
    nw_p: 'ค่าธรรมเนียมและเวลาดำเนินการของใบอนุญาตทำงานมักจะคุ้มค่าก็ต่อเมื่อคุณจ้างใครสักคนนานอย่างน้อย 6 เดือน นี่คือคำแนะนำของเรา:',
    nw_rec1_h: 'จ้างผู้ช่วยคนไทย',
    nw_rec1_p: 'คนไทยไม่ต้องมีใบอนุญาตทำงาน ดูโปรไฟล์ในเมืองของคุณ',
    nw_rec1_cta: 'ดูผู้ช่วยคนไทย',
    nw_rec2_h: 'ส่งข้อความหาผู้ช่วยและสอบถาม',
    nw_rec2_p: 'ผู้ช่วยบางคนมีใบอนุญาตทำงานที่ถูกต้องจากนายจ้างก่อนหน้า ถามก่อนสันนิษฐาน',
    nw_rec2_cta: 'ดูผู้ช่วยทั้งหมด',
    nw_rec3_h: 'พูดคุยกับเอเจนซี่ที่ได้รับใบอนุญาต',
    nw_rec3_p: 'สำหรับงานสั้นมาก เอเจนซี่ที่ได้รับใบอนุญาตสามารถจัดหาผู้ช่วยที่มีใบอนุญาตทำงานครอบคลุมแล้ว',

    ws_h2: 'ใบอนุญาตทำงานคุ้มค่า — แต่กระบวนการใช้เวลา',
    ws_p: 'สำหรับการจ้างงาน 3–6 เดือน คณิตศาสตร์มักจะใช้ได้ผล แต่เอกสารอาจใช้เวลานานกว่างานเอง วิธีที่ปฏิบัติได้คือใช้สะพานเชื่อม',
    ws_rec1_h: 'จ้างผู้ช่วยคนไทยเป็นสะพานเชื่อม',
    ws_rec1_p: 'หาคนที่สามารถเริ่มงานได้ทันทีในขณะที่คุณจัดการ WP สำหรับผู้สมัครที่คุณต้องการ',
    ws_rec1_cta: 'ดูผู้ช่วยคนไทย',
    ws_rec2_h: 'หาผู้ช่วยที่มีใบอนุญาตทำงาน',
    ws_rec2_p: 'ผู้ช่วยบางคนมี WP ที่ถูกต้องอยู่แล้ว — เส้นทางที่เร็วที่สุด ไม่ต้องรอ',
    ws_rec2_cta: 'ดูผู้ช่วยที่มี WP',
    ws_rec3_h: 'ขอความช่วยเหลือจากผู้เชี่ยวชาญ',
    ws_rec3_p: 'ทนายความตรวจคนเข้าเมืองหรือเอเจนซี่วีซ่าสามารถดำเนินการขอ WP คู่ขนานได้',
    ws_rec3_cta: 'หาผู้เชี่ยวชาญในเมืองของคุณ',

    wi_h2: 'ใบอนุญาตทำงานสมเหตุสมผลสำหรับการจ้างงานนี้',
    wi_p_long: 'สำหรับการจัดการระยะยาว ค่าใช้จ่ายล่วงหน้าจะคุ้มค่า นี่คือแผนที่ปฏิบัติได้:',
    wi_step1_h: 'ยืนยันผู้สมัคร',
    wi_step1_p: 'เลือกผู้ช่วยของคุณก่อนเริ่มเอกสาร — ใบสมัครผูกกับนายจ้าง/ลูกจ้างคู่หนึ่งโดยเฉพาะ',
    wi_step2_h: 'จ้างผู้เชี่ยวชาญ',
    wi_step2_p: 'ทนายความหรือตัวแทนวีซ่าที่มีใบอนุญาตจะดำเนินการตั้งแต่ต้นจนจบ',
    wi_step3_h: 'วางแผนสะพานเชื่อม',
    wi_step3_p: 'จ้างผู้ช่วยคนไทยระยะสั้นในขณะที่กำลังดำเนินการเอกสาร',
    wi_transfer: 'เนื่องจากผู้ช่วยทำงานอยู่แล้ว (หรืออยู่บน Non-B แล้ว) การโอนย้ายมักจะเร็วกว่าการเริ่มใหม่',
    wi_cta_experts: 'หาผู้เชี่ยวชาญในเมืองของคุณ',
    wi_cta_bridge: 'ดูผู้ช่วยคนไทย (สะพานเชื่อม)',

    footer_desc: 'ThaiHelper เชื่อมโยงครอบครัวและชาวต่างชาติในประเทศไทยกับพนักงานในบ้านที่ไว้ใจได้',
    footer_product: 'ผลิตภัณฑ์', footer_pricing: 'ราคา', footer_employers: 'สำหรับครอบครัว',
    footer_company: 'บริษัท', footer_contact: 'ติดต่อ', footer_about: 'เกี่ยวกับเรา', footer_faq: 'คำถามที่พบบ่อย',
    footer_legal: 'กฎหมาย', footer_privacy: 'นโยบายความเป็นส่วนตัว', footer_terms: 'ข้อกำหนดการให้บริการ',
  },
  my: {
    page_title: "ထိုင်းနိုင်ငံသားမဟုတ်သော အိမ်အကူတစ်ဦးကို တရားဝင်ငှားရမ်းပါ — Work Permit Wizard | ThaiHelper",
    meta_desc: "ထိုင်းနိုင်ငံရှိ ထိုင်းမဟုတ်သော အလုပ်သမားတိုင်း အလုပ်လုပ်ခွင့်ပါမစ် လိုအပ်ပါသည်။ ဤအခမဲ့ အဆင့် ၅ ဆင့်ပါ ဝစ်ဇာသည် သင့်ကိုယ်စားလှယ်လောင်းအတွက် WP လုပ်ငန်းစဉ်ကို စတင်ခြင်းသည် ထိုက်တန်မှုရှိမရှိ၊ ကုန်ကျစရိတ်၊ အချိန်မည်မျှကြာမည်နှင့် နောက်ဘာလုပ်ရမည်ကို ပြောပြပေးပါသည်။",
    nav_employers: "မိသားစုများအတွက်",
    nav_helpers: "အကူအညီပေးသူများအတွက်",
    nav_employers: "မိသားစုများအတွက်",
    nav_blog: "ဘလော့ဂ်",
    nav_login: "လော့ဂ်အင်",
    nav_cta: "မှတ်ပုံတင်ပါ - အခမဲ့",
    nav_resources: "အရင်းအမြစ်များ",
    nav_browse_helpers: "အကူအညီပေးသူများကို ကြည့်ရှုပါ",
    nav_directory: "ကျွမ်းကျင်သူလမ်းညွှန်",
    nav_legal: "အလုပ်လုပ်ခွင့်ပါမစ်စည်းမျဉ်းများ",
    rule_more: "ဘယ်နိုင်ငံသားတွေက ဘယ်အလုပ်ကို လုပ်နိုင်မလဲ — စည်းမျဉ်းအပြည့်အစုံ →",
    nav_about: "အကြောင်း",
    nav_faq: "အမြဲမေးလေ့ရှိသောမေးခွန်းများ",

    hero_eyebrow: "အလုပ်လုပ်ခွင့်ပါမစ် ဝီဇတ်",
    hero_h1: "ထိုင်းနိုင်ငံသားမဟုတ်တဲ့ အိမ်အကူတစ်ယောက်ကို ငှားရမ်းတာလား။ တရားဝင်ဖြစ်အောင် လုပ်ကြရအောင်။",
    hero_sub: "အမြန်မေးခွန်းငါးခု၊ စာရင်းသွင်းစရာမလိုပါ။ သင့်ကိုယ်စားလှယ်လောင်းအတွက် အလုပ်လုပ်ခွင့်လုပ်ငန်းစဉ်စတင်ခြင်းသည် ထိုက်တန်မှုရှိမရှိနှင့် နောက်ဘာလုပ်ရမည်ကို wizard မှ သင့်အားပြောပြပါမည်။",
    rule_label: "အခြေခံစည်းမျဉ်း",
    rule_text: "ထိုင်းနိုင်ငံမှာ ထိုင်းနိုင်ငံသားမဟုတ်တဲ့ အလုပ်သမားတိုင်း အလုပ်လုပ်ခွင့်ပါမစ် လိုအပ်ပါတယ်။ ခရီးသွားဗီဇာ၊ ပင်စင်ဗီဇာ၊ မှီခိုဗီဇာ ဒါမှမဟုတ် ပညာရေးဗီဇာတွေနဲ့တောင် ခြွင်းချက်မရှိပါဘူး။ ဗီဇာမပါဘဲ အလုပ်လုပ်နိုင်သူဆိုလို့ ထိုင်းနိုင်ငံသားတွေပဲ ရှိပါတယ်။ လိုင်စင်လိုအပ်တာနဲ့ လိုင်စင်ရတာမျိုး မဟုတ်ပါဘူး။ အိမ်တွင်းအလုပ်အတွက် ထိုင်းနိုင်ငံရဲ့ အလုပ်သမား MOU တွေအရ မြန်မာ၊ လာအိုနဲ့ ကမ္ဘောဒီးယားနိုင်ငံသားတွေကိုပဲ လိုင်စင်ထုတ်ပေးပြီး ယာဉ်မောင်းလိုင်စင်ကိုတော့ နိုင်ငံခြားသားတိုင်းအတွက် ခွင့်မပြုပါဘူး။ ဒီ wizard က သင့်ရဲ့ကိုယ်စားလှယ်လောင်း ဘယ်ကိစ္စမှာ ပါဝင်နေလဲ၊ ကုန်ကျစရိတ်နဲ့ အချိန်ဇယားကို ထည့်သွင်းစဉ်းစားရင် ဒီလုပ်ငန်းစဉ်က တန်သလား မတန်ဘူးလားဆိုတာကို ပြောပြပေးပါလိမ့်မယ်။",

    ssf_label: "💼 လာမယ့်အချိန်: အိမ်ထောင်စုဝန်ထမ်းတွေအတွက် လူမှုဖူလုံရေး",
    ssf_text: "အလုပ်လုပ်ခွင့်ပါမစ်နှင့် သီးခြားစီဖြစ်ပြီး သင့်အိမ်အကူသည် ထိုင်းလူမျိုးဖြစ်စေ နိုင်ငံခြားသားဖြစ်စေ အကျုံးဝင်ပါသည်။ ၂၀၂၆ ခုနှစ် ဩဂုတ်လ ၂၅ ရက်နေ့တွင် အစိုးရအဖွဲ့သည် အိမ်ထောင်စုဝန်ထမ်းများ - ကလေးထိန်း၊ အိမ်အကူ၊ စားဖိုမှူး၊ ဥယျာဉ်မှူး၊ မိသားစုယာဉ်မောင်း - တို့ကို ပုဒ်မ ၃၃ အရ မဖြစ်မနေ လူမှုဖူလုံရေးတွင် ထည့်သွင်းရန် ခွင့်ပြုသည့် တော်ဝင်အမိန့်မူကြမ်းကို မူအားဖြင့် အတည်ပြုခဲ့ပြီး ဆယ်စုနှစ်များစွာ တည်ရှိခဲ့သော ခြွင်းချက်တစ်ခုကို ဖယ်ရှားပေးခဲ့သည်။ ၎င်းသည် အသက်မဝင်သေးပါ- နိုင်ငံတော်ကောင်စီသည် ၎င်း၏ပြန်လည်သုံးသပ်မှုကို အပြီးသတ်ရမည်၊ ၎င်းကို တော်ဝင်ဂေဇက်တွင် ထုတ်ပြန်ရမည်ဖြစ်ပြီး ၁၈၀ ရက်ကြာ အကူးအပြောင်းကာလ ဖြစ်ပေါ်လာမည်ဖြစ်သည်။ ၎င်းရောက်ရှိလာသောအခါ အလုပ်ရှင်ထည့်ဝင်ငွေသည် လုပ်ခလစာ၏ ၅% ဖြစ်သည့် ဘတ် ၁၆၅၀ မှ ၁၇၅၀၀ အတွင်း - ဘတ် ၁၅၀၀၀ လစာဖြင့် တစ်နှစ်လျှင် ဘတ် ၉၀၀၀ ခန့်ဖြစ်သည်။ ၎င်းကို အံ့အားသင့်သွားမည့်အစား ယခုပင် သင့်ဘတ်ဂျက်တွင် ထည့်သွင်းသင့်ပါသည်။",

    deadline_label: "⏳ သင့်အကူတွင် ခွင့်ပြုချက်ရှိပြီးသားဖြစ်ပါက- ၂၀၂၆ ခုနှစ် ဒီဇင်ဘာလ ၁၁ ရက်",
    deadline_soon: "တင်သွင်းရန် {n} ရက်သာ ကျန်တော့သည်။ MOU အကူအညီပေးသူကို ငှားရမ်းထားပြီး မည်သူက သက်တမ်းတိုးတင်သွင်းနေသည်ကို မည်သူမျှ အတည်မပြုရသေးပါက၊ ယခုအပတ်သည် သိရှိရမည့်အပတ်ဖြစ်သည်။",
    deadline_text: "ဒါက ရက်စွဲတစ်ခုပါ၊ စည်းမျဉ်းမဟုတ်ပါဘူး။ ၂၀၂၆ ခုနှစ် ဒီဇင်ဘာလ ၁၁ ရက်နေ့တွင် အလုပ်လုပ်ခွင့်သက်တမ်းကုန်ဆုံးမည့် လာအို၊ မြန်မာနှင့် ဗီယက်နမ်အလုပ်သမားများသည် ၎င်းတို့၏ သက်တမ်းတိုးခြင်းကို ထိုနေ့တွင် တင်သွင်းရမည်ဖြစ်သည် - e-WorkPermit ဝင်းဒိုးသည် ၂၀၂၆ ခုနှစ် စက်တင်ဘာလ ၈ ရက်နေ့တွင် ဖွင့်လှစ်ပြီး ဒီဇင်ဘာလ ၁၁ ရက်နေ့ ညနေ ၄:၃၀ နာရီတွင် ပိတ်သိမ်းမည်ဖြစ်ပြီး ဘတ် ၁၀၀၀ ပေးဆောင်ရမည်ဖြစ်သည်။ အချိန်မီတင်သွင်းပါက အလုပ်သမားသည် ၂၀၂၇ ခုနှစ် ဒီဇင်ဘာလ ၁၁ ရက်နေ့အထိ အကျုံးဝင်ပါသည်။ လွတ်သွားပါက အလုပ်သမားသည် အထောက်အထားမရှိသည့်အပြင် တရားဝင်ခွင့်ပြုချက်မရှိဘဲ တစ်စုံတစ်ဦးကို ငှားရမ်းနေခြင်းဖြစ်သည်။ MOU အကူအညီပေးသူတစ်ဦးကို သင်ငှားရမ်းထားပြီးဖြစ်ပါက ကိုင်တွယ်ပြီးဟု ယူဆမည့်အစား မည်သူ့အလုပ်ဖြင့် တင်သွင်းရမည်ကို ယခုပင် စစ်ဆေးပါ။",

    newmou_label: "🆕 ရင်းမြစ်နိုင်ငံအသစ်များ — ဒါက တစ်ခုခုပြောင်းလဲစေပါသလား။",
    newmou_text: "ထိုင်းနိုင်ငံသည် ၂၀၂၆ ခုနှစ်၊ စက်တင်ဘာလ ၁၄ ရက်နေ့တွင် သီရိလင်္ကာနိုင်ငံနှင့် အလုပ်သမား နားလည်မှုစာချွန်လွှာနှင့် အလုပ်အကိုင်သဘောတူညီချက်တစ်ရပ်ကို လက်မှတ်ရေးထိုးခဲ့ပြီး နှစ်နှစ်စာချုပ်များဖြင့် ကနဦး အလုပ်သမား ၁၀,၀၀၀ ကို လွှမ်းခြုံထားပြီး ၂၀၂၇ ခုနှစ်တွင် နီပေါနှင့် ဘင်္ဂလားဒေ့ရှ်နိုင်ငံများအတွက် မူဘောင်များကို ကြေညာခဲ့သည်။ ထိုင်းနိုင်ငံသည် စီးပွားရေးပွင့်လင်းလာကြောင်း သက်သေအဖြစ် ကိုးကားဖော်ပြထားသောကြောင့် သိထားသင့်သည်- ကြေညာထားသော ကဏ္ဍများမှာ ဆောက်လုပ်ရေး၊ ထုတ်လုပ်ရေးနှင့် စိုက်ပျိုးရေးတို့ဖြစ်ပြီး အိမ်တွင်းအလုပ်မှာ ၎င်းတို့ထဲတွင် မပါဝင်ပါ။ ကလေးထိန်း၊ အိမ်အကူ သို့မဟုတ် ပြုစုစောင့်ရှောက်သူကို ငှားရမ်းနေသော မိသားစုအတွက်မူ ဘာမှမပြောင်းလဲပါ။ အကောင်အထည်ဖော်သည့် စည်းမျဉ်းများတွင် အိမ်တွင်းဝန်ဆောင်မှုကို ထည့်သွင်းပါက ဤစာမျက်နှာကို ကျွန်ုပ်တို့ အပ်ဒိတ်လုပ်ပါမည်။",

    enforcement_label: "🚨 တက်ကြွသော ပြဋ္ဌာန်းချက် — ၂၀၂၆ ခုနှစ် မေလ၊ ၂၀၂၆ ခုနှစ် ဩဂုတ်လတွင် ပိုမိုပြင်းထန်လာမည်",
    enforcement_text: "၂၀၂၆ ခုနှစ် မေလ ၁ ရက်နေ့တွင် Koh Phangan ရှိ လိုင်စင်မဲ့ကျောင်းတစ်ကျောင်းကို ဝင်ရောက်စီးနင်းမှု (၉ ဦး ဖမ်းဆီးခံရ) ပြီးနောက် အလုပ်သမားဝန်ကြီး Julapun Amornvivat သည် Trai Thep Phithak အထူးအဖွဲ့အောက်တွင် တစ်နိုင်ငံလုံးအတိုင်းအတာဖြင့် စစ်ဆေးမှုများပြုလုပ်ရန် အမိန့်ပေးခဲ့သည်။ ၂၀၂၆ ဘဏ္ဍာရေးနှစ် ယနေ့အထိ စုစုပေါင်း- လုပ်ငန်းပေါင်း ၇၄,၀၀၀ ကျော်ကို စစ်ဆေးခဲ့ပြီး နိုင်ငံခြားသား ၁,၇၀၀ ကျော်ကို သီးသန့်အလုပ်အကိုင်များတွင် ဖမ်းဆီးခဲ့သည်။ တရားဝင်အလုပ်လုပ်ခွင့်မရှိဘဲ အလုပ်သမားတစ်ဦးကို ငှားရမ်းပါက ဥပဒေပြဋ္ဌာန်းပြစ်ဒဏ်များ (၂၀၁၈ ခုနှစ်တွင် ပြင်ဆင်သည့် နိုင်ငံခြားသားလုပ်သားများစီမံခန့်ခွဲမှုဆိုင်ရာ တော်ဝင်အမိန့် ၂၅၆၀)- အလုပ်ရှင်တစ်ဦးလျှင် ဘတ် ၁၀,၀၀၀ မှ ၁၀၀,၀၀၀ အထိ ပေးဆောင်ရမည်။ ထပ်မံကျူးလွန်ပါက အလုပ်သမားတစ်ဦးလျှင် ဘတ် ၅၀,၀၀၀ မှ ၂၀၀,၀၀၀ အထိ ပေးဆောင်ရမည်ဖြစ်ပြီး ထောင်ဒဏ် ၁ နှစ်အထိနှင့် နိုင်ငံခြားသားများငှားရမ်းခြင်းကို ၃ နှစ်ပိတ်ပင်ခံရမည်ဖြစ်သည်။ အလုပ်သမားသည် ဘတ် ၅,၀၀၀ မှ ၅၀,၀၀၀ အထိ ပေးဆောင်ရမည်ဖြစ်ပြီး နှင်ထုတ်ခံရမည်ဖြစ်ပြီး အလုပ်လုပ်ခွင့်ပြန်လည်လျှောက်ထားခြင်းကို ၂ နှစ်ပိတ်ပင်ခံရမည်ဖြစ်သည်။ ၂၀၂၆ ခုနှစ် ဩဂုတ်လ ၂၈ ရက်နေ့မှစ၍ ဝန်ကြီးချုပ်ရုံး၏ ပြည်နှင်ဒဏ်ပေးခြင်းဆိုင်ရာ စည်းမျဉ်းသစ် B.E. 2569 တွင် ပြန်လည်ဝင်ရောက်ခွင့် ပိတ်ပင်မှုနှင့်အတူ တရားဝင် ပြည်နှင်ဒဏ်ပေးသည့် လုပ်ထုံးလုပ်နည်းကို ထည့်သွင်းထားသည်။ ဖူးခက်ဗီလာတွင် ဘတ် ၈၀၀,၀၀၀ ကဲ့သို့သော ထင်ရှားသော ဒဏ်ကြေးများသည် အလုပ်သမား ၁၀၀,၀၀၀ × ၈ ဦးဖြစ်ပြီး လူတစ်ဦးလျှင် ၈၀၀,၀၀၀ မဟုတ်ပါ။",

    step_label: "အဆင့် ၅ ၏ {n}",
    btn_back: "← နောက်သို့",
    btn_next: "နောက်တစ်ခု →",
    btn_restart: "ပြန်စပါ",

    q1_title: "ထိုင်းနိုင်ငံမှာ ဘယ်မှာနေထိုင်ပါသလဲ။",
    q1_sub: "သင့်မြို့သည် မည်သည့်လူဝင်မှုကြီးကြပ်ရေးရုံးက စာရွက်စာတမ်းများကို ကိုင်တွယ်သည်နှင့် ပုံမှန်အားဖြင့် အချိန်မည်မျှကြာသည်ကို သက်ရောက်မှုရှိပါသည်။",
    q1_placeholder: "— သင့်မြို့ကို ရွေးချယ်ပါ —",

    q2_title: "သင့်အကူအညီပေးသူ၏ နိုင်ငံသားဖြစ်မှုကား အဘယ်နည်း။",
    q2_sub: "ထိုင်းနိုင်ငံ၏ နှစ်နိုင်ငံ အလုပ်သမား နားလည်မှုစာချွန်လွှာများ (ကမ္ဘောဒီးယား ၂၀၀၃၊ လာအို ၂၀၀၂၊ မြန်မာ ၂၀၀၃ — ၂၀၁၅-၂၀၁၆ ခုနှစ်တွင် သက်တမ်းတိုး) သည် ထိုနိုင်ငံသားသုံးဦးအတွက် အိမ်အကူအလုပ်သမားပါမစ်အမျိုးအစားကိုသာ အကျုံးဝင်ပြီး ၎င်းတို့အနက် မြန်မာနှင့် လာအိုနိုင်ငံတို့သာ ယနေ့တွင် အလုပ်သမားအသစ်များကို ဖွင့်လှစ်ထားသည်။ ကမ္ဘောဒီးယားသည် ၂၀၂၅ ခုနှစ်နှောင်းပိုင်းမှစ၍ အလုပ်သမားအသစ်များကို ဝင်ခွင့်ပိတ်ထားခဲ့သည်။ ဖိလစ်ပိုင်၊ ဗီယက်နမ်၊ အနောက်တိုင်းနှင့် အခြားအလုပ်သမားများကို အိမ်အကူ WP အောက်တွင် ပုဂ္ဂလိကမိသားစုမှ ငှားရမ်း၍မရပါ။",

    q3_title: "ခင်ဗျားရဲ့ အကူအညီပေးသူရဲ့ လက်ရှိအခြေအနေက ဘယ်လိုလဲ။",
    q3_sub: "အလုပ်ခန့်ထားပြီးသား အိမ်အကူများသည် ပိုမိုမြန်ဆန်သော လွှဲပြောင်းမှုလမ်းကြောင်းကို လိုက်နိုင်သော်လည်း အသစ်ခန့်အပ်ခံရသူများအတွက်မူ အချိန်ပိုကြာပါသည်။",

    q4_title: "သင့်အိမ်အကူမှာ လက်ရှိဘယ်ဗီဇာရှိပါသလဲ။",
    q4_sub: "၎င်းတို့သည် ထိုင်းနိုင်ငံတွင် ရှိနှင့်ပြီးဖြစ်မှသာ သက်ဆိုင်ပါသည်။ အနီးစပ်ဆုံး ကိုက်ညီမှုကို ရွေးချယ်ပါ။",

    q5_title: "ဒီအကူကို ဘယ်လောက်ကြာကြာ ခန့်အပ်ဖို့ စီစဉ်ထားပါသလဲ။",
    q5_sub: "အလုပ်လုပ်ခွင့်ပါမစ်တွေက ကနဦးမှာ အချိန်နဲ့ငွေကုန်ကြေးကျများတာကြောင့် ဆက်ဆံရေးကြာရှည်လေ၊ သူတို့ရဲ့ အဓိပ္ပာယ်က ပိုများလေပါပဲ။",

    // Results — common
    result_disclaimer_title: "ဆက်မလုပ်ခင်",
    result_disclaimer: "ဒါက ဥပဒေအကြံဉာဏ်မဟုတ်ဘဲ အထွေထွေအချက်အလက်တစ်ခုဖြစ်ကြောင်း ကျွန်တော်/ကျွန်မ နားလည်ပါတယ်။",
    result_label_track_mou: "နားလည်မှုစာချွန်လွှာလုပ်ငန်းစဉ် (မြန်မာ/လာအို)",
    result_estimated_cost: "ခန့်မှန်းကုန်ကျစရိတ်",
    result_estimated_time: "ခန့်မှန်းချိန်",
    result_thb: "ထိုင်းဘတ်ငွေ",

    // Myanmar-specific 2026 compliance notice — shown on every MOU result
    // where the helper is Myanmar.
    myanmar_notice_title: "📌 မြန်မာအလုပ်သမားများအတွက် ၂၀၂၆ ခုနှစ် အခြေအနေမှတ်စုများ",
    myanmar_notice_b1: "မြန်မာဘက်ခြမ်း စာရွက်စာတမ်းများ- အလုပ်သမားများသည် တရားဝင် မြန်မာပတ်စ်ပို့၊ CI (မှတ်ပုံတင်လက်မှတ်) သို့မဟုတ် PJ (အလုပ်အတွက် နိုင်ငံကူးလက်မှတ်) အပြင် သံရုံး/CI အဆင့်များအတွက် ၎င်းတို့၏ မူရင်းမြန်မာ NRC နှင့် အိမ်ထောင်စုစာရင်း လိုအပ်ပါသည်။ ဤသည်မှာ ထိုင်း DoE စစ်ဆေးရမည့်စာရင်း မဟုတ်ဘဲ မြန်မာဘက်ခြမ်း လိုအပ်ချက်တစ်ခုဖြစ်ပြီး နှောင့်နှေးမှုအများစု၏ အကြောင်းရင်းဖြစ်သည်။",
    myanmar_notice_b2: "သက်တမ်းတိုးခြင်းစက်ဝန်း- ၂၀၂၆ ခုနှစ် ဇူလိုင်လ ၁၄ ရက်နေ့ အစိုးရအဖွဲ့၏ ဆုံးဖြတ်ချက်အရ ၂၀၂၇ ခုနှစ် ဒီဇင်ဘာလ ၁၁ ရက်နေ့အထိ ယာယီနေထိုင်ခွင့်နှင့် အလုပ်လုပ်ခွင့်ကို အောင်မြင်စွာ ရရှိထားသူများမှာ စုစုပေါင်း လာအို၊ မြန်မာနှင့် ဗီယက်နမ် အလုပ်သမား ၇၇၀,၀၀၀ ခန့်ဖြစ်သည်။ သက်တမ်းတိုးလျှောက်လွှာကို ၂၀၂၆ ခုနှစ် ဒီဇင်ဘာလ ၁၁ ရက်နေ့ နောက်ဆုံးထား၍ တင်သွင်းရမည်ဖြစ်သောကြောင့် ၂၀၂၇ ရက်စွဲသည် ၎င်းတို့နှင့် သက်ဆိုင်သည်ဟု ယူဆမည့်အစား ထိုစက်ဝန်းတွင် သင့်ကိုယ်စားလှယ်လောင်း ဘယ်မှာရှိသည်ကို စစ်ဆေးပါ။",
    myanmar_notice_b3: "အပိုင်းနှစ်ပိုင်းပါ အခြေအနေ- (က) ၂၀၂၆ ခုနှစ် မတ်လ ၃၁ ရက်နေ့ နောက်ဆုံးထား၍ တင်သွင်းရမည့်ရက်ကို လွတ်သွားသော အလုပ်သမားများသည် လက်ရှိတွင် အထောက်အထားမရှိပါ - ကိုယ်စားလှယ်လောင်း၏ စကားကိုသာ ယုံကြည်မည့်အစား ခွင့်ပြုချက်ကိုယ်တိုင်ကို အတည်ပြုပါ။ (ခ) သက်တမ်းတိုးသူများသည် အလုပ်မှ ထွက်ခွာပါက အလုပ်ရှင်အသစ်ရှာဖွေရန် ရက်ပေါင်း ၆၀ (ယခင်က ၃၀) ရှိသည်။ အသစ်တင်သွင်းလာသည့် ကုန်ပစ္စည်းအတွက် မြန်မာဘက်ခြမ်းတွင် အခက်အခဲများ ကြုံတွေ့ရနိုင်သည်- MOU ခေါ်ယူမှုအတွက် ထွက်ခွာမှုများသည် ၂၀၂၄ ခုနှစ်မှစ၍ အကြိမ်ကြိမ် အနှောင့်အယှက်ဖြစ်ခဲ့ပြီး ရွှေ့ပြောင်းနေချိန်တွင်ပင် လုပ်ငန်းစဉ်များသည် ရက်ပေါင်း ၉၀ ခန့် ကြာမြင့်သည်။",

    // Result: not legally allowed for domestic work
    nla_h2: "ဤနိုင်ငံသားအတွက် အိမ်တွင်းအလုပ်သမားခွင့်ပြုချက်များ ရရှိနိုင်ခြင်းမရှိပါ။",
    nla_p: "ထိုင်းနိုင်ငံ၏ နှစ်နိုင်ငံ အလုပ်သမား MOU များ (ကမ္ဘောဒီးယား ၂၀၀၃၊ လာအို ၂၀၀၂၊ မြန်မာ ၂၀၀၃ — ၂၀၁၅-၂၀၁၆ ခုနှစ်တွင် သက်တမ်းတိုး) သည် \"အိမ်အကူ\" အမျိုးအစားတွင် အလုပ်လုပ်ခွင့်ရရှိရန် တစ်ခုတည်းသော လမ်းကြောင်းဖြစ်ပြီး ၎င်းတို့အနက် မြန်မာနှင့် လာအိုနိုင်ငံတို့သာ ယနေ့ခေတ်တွင် အလုပ်သမားအသစ်များကို ဖွင့်လှစ်ထားပြီး ကမ္ဘောဒီးယားနိုင်ငံသည် ၂၀၂၅ ခုနှစ်နှောင်းပိုင်းမှစ၍ အလုပ်သမားအသစ်များကို ဝင်ခွင့်ပိတ်ထားခဲ့သည်။ ဗီယက်နမ်အလုပ်သမားများသည် ပိုမိုကျယ်ပြန့်သော CLMV MOU တွင် ပါဝင်သော်လည်း ငါးလုပ်ငန်း/ဆောက်လုပ်ရေးလုပ်ငန်းအတွက်သာဖြစ်ပြီး အိမ်တွင်းအလုပ်များအတွက် မဟုတ်ပါ။ ပုဂ္ဂလိကမိသားစုတစ်ခုသည် ဖိလစ်ပိုင်၊ အင်ဒိုနီးရှား၊ အနောက်တိုင်း သို့မဟုတ် အခြား MOU3 မဟုတ်သော အိမ်အကူအတွက် အိမ်အကူ WP ကို ပံ့ပိုးကူညီ၍မရပါ။ လက်တွေ့တွင် Madawa၊ Ayasan သို့မဟုတ် Care Nest ကဲ့သို့သော ကလေးထိန်းအေဂျင်စီများ သို့မဟုတ် မိသားစုပိုင်ထိုင်းကုမ္ပဏီတစ်ခုမှ စီစဉ်ပေးသော ကျွမ်းကျင်အမျိုးအစား (ပုဂ္ဂလိကကျူရှင်ဆရာ၊ အုပ်ထိန်းသူ၊ ကလေးထိန်းအထူးကု၊ အိမ်အကူမန်နေဂျာ) တွင် ကုမ္ပဏီမှ ပံ့ပိုးပေးသော Non-B ခွင့်ပြုချက်များဖြင့် ထိုင်းအိမ်များတွင် ဖိလစ်ပိုင်လူမျိုးများကို သင်တွေ့မြင်နိုင်ပါသည်။ ဤလမ်းကြောင်းရှိသော်လည်း ဥပဒေအရ မခိုင်မာပါ- အလုပ်သမားစစ်ဆေးရေးမှူးတစ်ဦးသည် နေ့စဉ်အလုပ်သည် ခွင့်ပြုထားသော ကျွမ်းကျင်လုပ်သားအမျိုးအစားထက် အိမ်တွင်းအလုပ်ဖြစ်ကြောင်း တွေ့ရှိပါက ခွင့်ပြုချက်ကို ရုပ်သိမ်းပြီး ပံ့ပိုးပေးသော ကုမ္ပဏီ/မိသားစုသည် အလုပ်သမားတစ်ဦးလျှင် ဒဏ်ငွေ ၁၀,၀၀၀ မှ ၁၀၀,၀၀၀ ဘတ်အထိ ပေးဆောင်ရမည် (ပုဒ်မ ၁၀၂၊ ၂၀၁၇ ခုနှစ် တော်ဝင်အမိန့်)၊ ထို့အပြင် ၂၀၂၆ ခုနှစ် ဩဂုတ်လ ၂၈ ရက်နေ့မှစ၍ အလုပ်သမားသည် ဝန်ကြီးချုပ်ရုံး၏ ပြည်နှင်ဒဏ်ဆိုင်ရာ စည်းမျဉ်းသစ်အရ တရားဝင်ပြည်နှင်ဒဏ် + ပြန်လည်ဝင်ရောက်ခွင့် ပိတ်ပင်ခံရမည်ဖြစ်သည်။",
    nla_alt_title: "ဥပဒေရေးရာ အခြားရွေးချယ်စရာများ-",
    nla_alt1_h: "ထိုင်းနိုင်ငံသားတစ်ဦးကို ငှားရမ်းပါ",
    nla_alt1_p: "အလုပ်လုပ်ခွင့် မလိုအပ်ပါ။ အကြီးဆုံးရေကူးကန်၊ အမြန်ဆုံးစတင်နိုင်သော ရေကူးကန်။",
    nla_alt1_cta: "ထိုင်းအိမ်အကူများကို ကြည့်ရှုပါ",
    nla_alt2_h: "မြန်မာ သို့မဟုတ် လာအိုမှ ငှားရမ်းခြင်း",
    nla_alt2_p: "ယနေ့ခေတ်တွင် အိမ်ထောင်စုအလုပ်သမား WP ကို အမှန်တကယ်ထုတ်ပေးနိုင်သည့် နိုင်ငံသားများ။ လုပ်ငန်းစဉ်သည် ၃ လမှ ၆ လအထိ ကြာမြင့်သည်။ ကမ္ဘောဒီးယားသည် စာချုပ်စာရင်းတွင် ပါဝင်သော်လည်း အလုပ်သမားအသစ်များကို ခွင့်မပြုပါ။",
    nla_alt2_cta: "MOU အကူအညီပေးသူများကို ကြည့်ရှုပါ",
    nla_alt3_h: "လူဝင်မှုကြီးကြပ်ရေးရှေ့နေနှင့် ဆွေးနွေးပါ",
    nla_alt3_p: "ကျဉ်းမြောင်းသော ဥပဒေလမ်းကြောင်းများ- (၁) သံတမန်အိမ်ထောင်စုများ — နိုင်ငံခြားသားအလုပ်လုပ်ကိုင်မှုဥပဒေအရ တရားဝင်ကင်းလွတ်ခွင့်ရှိသည်။ (၂) မှတ်ပုံတင်ထားသော ထိုင်းအလုပ်ရှင် — ကျောင်းများ၊ လိုင်စင်ရ ကလေးထိန်းအေဂျင်စီများ (Madawa၊ Ayasan၊ Care Nest နှင့် အလားတူ) သို့မဟုတ် မိသားစုပိုင်ထိုင်းကုမ္ပဏီတစ်ခုမှ ပံ့ပိုးပေးသော အမှန်တကယ်ကျွမ်းကျင်သော အခန်းကဏ္ဍများအတွက် (ပုဂ္ဂလိကကျူရှင်ဆရာ၊ အုပ်ထိန်းသူ၊ ကလေးထိန်းအထူးကု၊ အိမ်ထောင်စုမန်နေဂျာ) Non-B ခွင့်ပြုချက်များ။ လုပ်ဆောင်သော အခန်းကဏ္ဍသည် စာရွက်ပေါ်တွင်သာမက WP အမျိုးအစားနှင့် အမှန်တကယ်ကိုက်ညီရမည် — ၂၀၂၅ ခုနှစ် ဖေဖော်ဝါရီလ ဘန်ကောက်ဘာသာစကားကျောင်းစီးနင်းမှုများနှင့် လက်ရှိဖြစ်ပွားနေသော Trai Thep Phithak အထူးအဖွဲ့သည် စစ်ဆေးသည်။ ၎င်းကို အားကိုးမီ အရည်အချင်းပြည့်မီသော အကြံဉာဏ်ရယူပါ။",
    nla_alt3_cta: "သင့်မြို့တွင် ကျွမ်းကျင်သူများကို ရှာဖွေပါ",

    // Result: Cambodia — MOU intact on paper, admissions shut in practice
    cam_h2: "ကမ္ဘောဒီးယား- အလုပ်လုပ်ခွင့်ပါမစ်အသစ်များ ထုတ်ပေးခြင်းမရှိပါ။",
    cam_p_lead: "ကမ္ဘောဒီးယားနိုင်ငံသည် ထိုင်းနိုင်ငံနှင့် အလုပ်သမား MOU ချုပ်ဆိုထားသော နိုင်ငံသုံးနိုင်ငံအနက် တစ်နိုင်ငံဖြစ်ပြီး အိမ်တွင်းအလုပ်များကို လွှမ်းခြုံထားသောကြောင့် စာရွက်ပေါ်တွင် ၎င်းသည် သာမန် MOU ငှားရမ်းမှုတစ်ခုကဲ့သို့ ထင်ရသည်။ လက်တွေ့တွင် တစ်နှစ်ခန့်မျှ မရှိခဲ့ဘဲ စာချုပ်စာသားသည် ဤနေရာတွင် လက်တွေ့ကျသော အဖြေမဟုတ်ပါ။",
    cam_p_facts: "၂၀၂၅ ခုနှစ် နိုဝင်ဘာလတွင် မြေမြှုပ်မိုင်းကြောင့် ထိုင်းစစ်သားတစ်ဦး ဒဏ်ရာရရှိပြီးနောက် အစိုးရသည် ကမ္ဘောဒီးယားလုပ်သား ၁၀၀,၀၀၀ ခန့်ကို အကျုံးဝင်သည့် သက်တမ်းတိုးမူဝါဒကို ရပ်ဆိုင်းခဲ့သည်။ ၂၀၂၆ ခုနှစ် မတ်လ ၉ ရက်နေ့တွင် အလုပ်သမားဝန်ကြီးဌာနသည် အစီအမံငါးခု ချမှတ်ခဲ့ပြီး ဒုတိယအစီအမံမှာ တိကျပြတ်သားသည်- ကမ္ဘောဒီးယားလုပ်သားအသစ်များကို ဝင်ခွင့်မပြုဘဲ တရားဝင်ခွင့်ပြုချက်ရှိပြီးသားသူများကိုသာ စီမံခန့်ခွဲမည်ဖြစ်သည်။ ထိုင်းစီးပွားရေးလုပ်ငန်းအဖွဲ့များ၏ စဉ်ဆက်မပြတ်ဖိအားပေးမှုများရှိနေသော်လည်း နယ်စပ်ပြန်ဖွင့်ရန် မူဝါဒမရှိကြောင်း ဝန်ကြီးဌာနက အကြိမ်ကြိမ်ပြောကြားခဲ့သည်။ ကမ္ဘောဒီးယားနိုင်ငံသားများအတွက် သက်တမ်းတိုးမှုများကို ရပ်ဆိုင်းထားစဉ် လာအို၊ မြန်မာနှင့် ဗီယက်နမ်နိုင်ငံများ၏ သက်တမ်းတိုးမှုများကို ဆက်လက်လုပ်ဆောင်နေပြီး ၂၀၂၆ ခုနှစ် ဇူလိုင်လ ၁၄ ရက်နေ့အထိ အစိုးရအဖွဲ့၏ သက်တမ်းတိုးမှုသည် ထိုနိုင်ငံသုံးနိုင်ငံကို လွှမ်းခြုံထားပြီး ကမ္ဘောဒီးယားနိုင်ငံကို ချန်လှပ်ထားသည်။",
    cam_new_h: "သင့်ကိုယ်စားလှယ်လောင်းသည် ထိုင်းနိုင်ငံတွင် မရှိသေးပါက",
    cam_new_p: "လောလောဆယ်မှာ လမ်းကြောင်းလုံးဝမရှိပါဘူး။ အေးဂျင့်တစ်ယောက်က ဘာပဲပေးပေး MOU အရ ကမ္ဘောဒီးယားအလုပ်သမားအသစ်ကို ခေါ်လို့မရပါဘူး။ ကမ္ဘောဒီးယားအိမ်ထောင်စုဝင်ခွင့်ပြုချက်အသစ်ပေးမယ်လို့ ကတိပေးသူတိုင်းကို အခွင့်အရေးတစ်ခုလို့ သဘောထားမယ့်အစား သတိပေးလက္ခဏာတစ်ခုအဖြစ် သဘောထားပါ - ဒါက အလုပ်ခန့်ထားမှုလိမ်လည်မှုတွေက ဖြည့်ဆည်းပေးတဲ့ ကွက်လပ်ပါပဲ။",
    cam_here_h: "သင့်ကိုယ်စားလှယ်လောင်းသည် ထိုင်းနိုင်ငံတွင်ရှိနှင့်ပြီးဖြစ်ပါက",
    cam_here_p: "၎င်းသည် ဖြစ်နိုင်သေးသော်လည်း အချိန်အကန့်အသတ်ရှိပြီး မည်သည့်အရာကိုမျှ ယူဆ၍မရပါ။ တစ်စုံတစ်ရာ သဘောတူညီချက်မပြုလုပ်မီ ခွင့်ပြုချက်ကို ကြည့်ရှုပြီး သက်တမ်းကုန်ဆုံးရက်ကို စစ်ဆေးပါ။ ကမ္ဘောဒီးယား MOU အလုပ်သမားအများစုသည် ၂၀၂၅ ခုနှစ် နိုဝင်ဘာလမှ ၂၀၂၆ ခုနှစ် ဒီဇင်ဘာလအတွင်း သက်တမ်းကုန်ဆုံးခဲ့သော လေးနှစ်သက်တမ်းရှိသူများဖြစ်သောကြောင့် ယခုအချိန်တွင် ခွင့်ပြုချက်များစွာသည် ရိုးရှင်းစွာကုန်ဆုံးသွားပါသည်။ ၂၀၂၅ ခုနှစ် ဖေဖော်ဝါရီလ ၁၃ ရက်နေ့နောက်ပိုင်းတွင် သက်တမ်းတိုးသူများမှာ ပါဝင်နေဆဲဖြစ်သည်။ ၎င်းတို့သည် ၂၀၂၇ ခုနှစ် ဖေဖော်ဝါရီလ ၁၃ ရက်နေ့အထိ နေထိုင်လုပ်ကိုင်ခွင့်ရှိပြီး ၂၀၂၉ ခုနှစ် ဖေဖော်ဝါရီလ ၁၃ ရက်နေ့အထိ နောက်ထပ်သက်တမ်းတိုးခွင့်တစ်ခုရှိသည်။ ယင်းမှလွဲ၍ မည်သည့်အရာမဆို သက်တမ်းကုန်ဆုံးရန် သေချာသလောက်ရှိသည်။ ကမ္ဘောဒီးယားနိုင်ငံသားများအတွက် သက်တမ်းတိုးလမ်းကြောင်းကို ရပ်ဆိုင်းထားသောကြောင့် အလုပ်ရှင်အသစ်ထံ ပြောင်းရွှေ့ခြင်းကို အမှန်တကယ် လုပ်ဆောင်နိုင်မနိုင်ဆိုသည်မှာ မေးခွန်းထုတ်စရာဖြစ်သည်။ သင်နှစ်ဦးစလုံးအားကိုးမီ အလုပ်အကိုင်ဌာန သို့မဟုတ် လိုင်စင်ရအေးဂျင့်တစ်ဦးနှင့် အတည်ပြုပါ။",
    cam_alt_title: "အစားထိုးလုပ်ဆောင်ပေးသည့်အရာ-",

    // Result: no WP needed
    no_wp_h2: "သတင်းကောင်း - အလုပ်လုပ်ခွင့်ပါမစ် မလိုအပ်ပါ။",
    no_wp_p: "ထိုင်းနိုင်ငံသားများသည် ထိုင်းနိုင်ငံရှိ မည်သည့်အိမ်ထောင်စုအတွက်မဆို သီးခြားအလုပ်လုပ်ခွင့်ပါမစ်မရှိဘဲ အလုပ်လုပ်နိုင်ပါသည်။ ပုံမှန်အလုပ်ဖြစ်ပါက တိုက်ရိုက်ငှားရမ်းနိုင်ပြီး လူမှုဖူလုံရေးထည့်ဝင်ငွေများ ပေးဆောင်နိုင်ပါသည်။",
    no_wp_cta_browse: "ထိုင်းအိမ်အကူများကို ကြည့်ရှုပါ",

    // Result: not worth it
    nw_h2: "အလုပ်လုပ်ခွင့်လက်မှတ်ဟာ ဒီအလုပ်အတွက် မတန်ပါဘူး။",
    nw_p: "အလုပ်လုပ်ခွင့်ပါမစ်က ငွေကုန်ကြေးကျများပြီး အချိန်ကုန်တာကြောင့် မိသားစုက အနည်းဆုံး ၆ လလောက် ငှားရမ်းမှသာ တန်ပါတယ်။ ဒီအစား ကျွန်တော်တို့ အကြံပြုထားတာကတော့ -",
    nw_rec1_h: "ထိုင်းအိမ်အကူငှားပါ",
    nw_rec1_p: "ထိုင်းနိုင်ငံသားများသည် အလုပ်လုပ်ခွင့်ပါမစ် မလိုအပ်ပါ။ သင့်မြို့ရှိ ပရိုဖိုင်များကို ကြည့်ရှုပါ။",
    nw_rec1_cta: "ထိုင်းအိမ်အကူတွေကိုကြည့်ပါ",
    nw_rec2_h: "အကူအညီပေးသူတစ်ဦးထံ မက်ဆေ့ချ်ပို့ပြီး မေးမြန်းပါ",
    nw_rec2_p: "အိမ်အကူအချို့တွင် ယခင်အလုပ်ရှင်ထံမှ တရားဝင်အလုပ်လုပ်ခွင့်ပါမစ်ရှိပြီးသားဖြစ်သည်။ ယူဆချက်မပြုလုပ်မီ မေးမြန်းပါ။",
    nw_rec2_cta: "အကူအညီပေးသူအားလုံးကို ကြည့်ရှုပါ",
    nw_rec3_h: "လိုင်စင်ရအေဂျင်စီတစ်ခုနှင့် ဆွေးနွေးပါ",
    nw_rec3_p: "အလွန်တိုတောင်းသော အလုပ်များအတွက် (တစ်ကြိမ်တည်းသော ပွဲများ၊ ရေတိုစောင့်ရှောက်မှု) လိုင်စင်ရအေဂျင်စီတစ်ခုသည် ၎င်းတို့မှတစ်ဆင့် အလုပ်လုပ်ခွင့် အကျုံးဝင်ပြီးဖြစ်သော အိမ်အကူတစ်ဦးကို ပံ့ပိုးပေးနိုင်ပါသည်။",

    // Result: worth it but slow
    ws_h2: "အလုပ်လုပ်ခွင့်ပါမစ်က တန်ပါတယ် — ဒါပေမယ့် လုပ်ငန်းစဉ်က အချိန်ယူရပါတယ်။",
    ws_p: "၃ လမှ ၆ လအထိ ကြာမြင့်သော အလုပ်များအတွက် တွက်ချက်မှုများသည် များသောအားဖြင့် အဆင်ပြေသော်လည်း စာရွက်စာတမ်းကိစ္စများသည် အလုပ်ထက်ပင် ပိုကြာနိုင်သည်။ လက်တွေ့ကျသော ချဉ်းကပ်မှုမှာ ပေါင်းကူးတံတားထိုးခြင်း ဖြစ်သည်။",
    ws_rec1_h: "ထိုင်းလူမျိုး အိမ်အကူတစ်ယောက်ကို တံတားအဖြစ် ငှားရမ်းပါ",
    ws_rec1_p: "သင်နှစ်သက်ရာ ကိုယ်စားလှယ်လောင်းအတွက် WP ကို စီစဉ်ပေးနေစဉ်မှာ ချက်ချင်းစတင်နိုင်တဲ့သူကို ရှာပါ။",
    ws_rec1_cta: "ထိုင်းအိမ်အကူများကို ကြည့်ရှုပါ",
    ws_rec2_h: "တရားဝင်အလုပ်လုပ်ခွင့်ရှိသော အိမ်အကူတစ်ဦးကို ရှာဖွေပါ",
    ws_rec2_p: "အကူအညီပေးသူအချို့တွင် တရားဝင် WP ရှိပြီးသားဖြစ်သည် — အမြန်ဆုံးလမ်းကြောင်း၊ စောင့်ဆိုင်းရန်မလိုအပ်ပါ။",
    ws_rec2_cta: "WP ပါသော အကူအညီပေးသူများကိုကြည့်ပါ",
    ws_rec3_h: "ကျွမ်းကျင်သူအကူအညီရယူပါ",
    ws_rec3_p: "လူဝင်မှုကြီးကြပ်ရေး ရှေ့နေ သို့မဟုတ် လိုင်စင်ရအေဂျင်စီတစ်ခုသည် WP လျှောက်လွှာကို တစ်ပြိုင်နက်တည်း လုပ်ဆောင်နိုင်သည်။",
    ws_rec3_cta: "သင့်မြို့တွင် ကျွမ်းကျင်သူများကို ရှာဖွေပါ",

    // Result: worth it
    wi_h2: "ဤအစီအစဉ်အတွက် အလုပ်လုပ်ခွင့်ပါမစ်ရယူခြင်းသည် ကောင်းမွန်သော အကြံဥာဏ်တစ်ခုဖြစ်သည်။",
    wi_p_long: "ရေရှည်အစီအစဉ်အတွက်၊ ကနဦးကုန်ကျစရိတ်ကို ကောင်းစွာပေးဆပ်နိုင်ပါသည်။ လက်တွေ့ကျသော အစီအစဉ်တစ်ခုမှာ အောက်ပါအတိုင်းဖြစ်သည်။",
    wi_step1_h: "ကိုယ်စားလှယ်လောင်းကို အတည်ပြုပါ",
    wi_step1_p: "စာရွက်စာတမ်းကိစ္စများ မစတင်မီ သင့်အကူကို ရွေးချယ်ပါ — လျှောက်လွှာကို သတ်မှတ်ထားသော အလုပ်ရှင်/ဝန်ထမ်း အတွဲတစ်တွဲနှင့် ချိတ်ဆက်ထားသည်။",
    wi_step2_h: "ကျွမ်းကျင်သူတစ်ဦးကို ငှားရမ်းပါ",
    wi_step2_p: "ရှေ့နေ သို့မဟုတ် လိုင်စင်ရ ဗီဇာအေးဂျင့်တစ်ဦးသည် လျှောက်လွှာကို အစမှအဆုံး လုပ်ဆောင်ပေးပါမည်။ ၎င်းကို ကိုယ်တိုင်လုပ်ဆောင်ခြင်းသည် နည်းပညာအရ ဖြစ်နိုင်သော်လည်း နှေးကွေးပြီး အမှားအယွင်းများ ဖြစ်လွယ်ပါသည်။",
    wi_step3_h: "တံတားတစ်စင်းစီစဉ်ပါ",
    wi_step3_p: "စာရွက်စာတမ်းများ စီမံဆောင်ရွက်နေစဉ်အတွင်း ထိုင်းအိမ်အကူတစ်ဦးကို ရေတိုငှားရမ်းပါ။",
    wi_transfer: "အကူအညီပေးသူကို အလုပ်ခန့်ထားပြီးသား (သို့မဟုတ် Non-B တွင် ရှိနှင့်ပြီးသား) ဖြစ်သောကြောင့်၊ ပြောင်းရွှေ့ခြင်းသည် အသစ်စတင်ခြင်းထက် ပိုမိုမြန်ဆန်လေ့ရှိသည်။",
    wi_cta_experts: "သင့်မြို့တွင် ကျွမ်းကျင်သူများကို ရှာဖွေပါ",
    wi_cta_bridge: "ထိုင်းအကူအညီပေးသူများကို ကြည့်ရှုပါ (တံတား)",

    // Footer
    footer_desc: "ThaiHelper သည် ထိုင်းနိုင်ငံရှိ မိသားစုများနှင့် နိုင်ငံခြားသားများကို ယုံကြည်စိတ်ချရသော အိမ်ထောင်စုဝန်ထမ်းများနှင့် ချိတ်ဆက်ပေးသည်။",
    footer_product: "ထုတ်ကုန်", footer_pricing: "ဈေးနှုန်း", footer_employers: "မိသားစုများအတွက်",
    footer_company: "ကုမ္ပဏီ", footer_contact: "ဆက်သွယ်ရန်", footer_about: "အကြောင်း", footer_faq: "အမြဲမေးလေ့ရှိသောမေးခွန်းများ",
    footer_legal: "ဥပဒေရေးရာ", footer_privacy: "ကိုယ်ရေးအချက်အလက်မူဝါဒ", footer_terms: "ဝန်ဆောင်မှုစည်းကမ်းချက်များ",
  },
};

// Generate a one-shot session id for analytics correlation. Crypto.randomUUID
// is widely supported but we keep a fallback for older browsers / SSR.
function makeSessionId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'wiz-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

// Format the cost range as a localised string.
function formatCostRange(cost, lang) {
  if (!cost) return '';
  const fmt = new Intl.NumberFormat(lang === 'th' ? 'th-TH' : 'en-US');
  return `${fmt.format(cost.min)} – ${fmt.format(cost.max)}`;
}

export default function WorkPermitWizard() {
  const { lang } = useLang();
  const t = T[lang] || T.en;

  const [step, setStep] = useState(1);
  const [city, setCity] = useState('');           // slug
  const [nationality, setNationality] = useState('');
  const [helperStatus, setHelperStatus] = useState('');
  const [visaType, setVisaType] = useState('');
  const [duration, setDuration] = useState('');
  const [agree, setAgree] = useState(false);

  // Stable session id — generated once per visit, reused for the result
  // insert + every CTA-click event.
  const [sessionId] = useState(() => makeSessionId());
  const [analyticsSent, setAnalyticsSent] = useState(false);

  // Nationality short-circuits: Thai (no WP needed) and non-MOU3
  // (domestic-worker permit category unavailable) both land on the
  // result panel directly from step 2, skipping helper-status / visa /
  // duration which don't change the outcome.
  const isMou3 = MOU_DW_NATIONALITIES.includes(nationality);
  const skipsToResult = nationality === 'thai' || (nationality && !isMou3);

  // Skip the visa-type question for Thai nationals (handled above) and
  // for new hires not yet in Thailand (no current Thai visa).
  const showVisaStep = nationality !== 'thai' && helperStatus !== 'new_hire_abroad';

  // Compute the result object once we have enough info. Non-MOU3
  // nationalities don't need a duration — the legal answer is the same
  // for any duration.
  const result = useMemo(() => {
    if (!nationality) return null;
    if (skipsToResult && nationality !== 'thai') {
      // not_legally_allowed — duration is irrelevant
      return getWizardResult({ city, nationality, helperStatus, visaType, duration: 'any' });
    }
    if (!duration) return null;
    return getWizardResult({ city, nationality, helperStatus, visaType, duration });
  }, [city, nationality, helperStatus, visaType, duration, skipsToResult]);

  // Map slug → display name (for analytics — pickEnum expects display names)
  const cityDisplay = useMemo(() => {
    const opt = CITY_OPTIONS.find(c => c.slug === city);
    return opt ? opt.name : null;
  }, [city]);

  // Fire analytics once when we land on the result step.
  useEffect(() => {
    if (step !== 6 || !result || analyticsSent) return;
    setAnalyticsSent(true);
    fetch('/api/wizard-analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        city: cityDisplay,
        nationality,
        helperStatus,
        visaType: visaType || null,
        duration,
        resultFlow: result.flow,
        resultTrack: result.track || null,
      }),
    }).catch(() => { /* analytics is best-effort */ });
  }, [step, result, analyticsSent, sessionId, cityDisplay, nationality, helperStatus, visaType, duration]);

  // CTA-click tracking — fires on the way out so the wizard knows which
  // recommendation actually converted.
  const trackCta = (ctaName) => {
    if (!result) return;
    fetch('/api/wizard-analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        city: cityDisplay,
        nationality,
        helperStatus,
        visaType: visaType || null,
        duration,
        resultFlow: result.flow,
        resultTrack: result.track || null,
        ctaClicked: ctaName,
      }),
    }).catch(() => {});
  };

  const restart = () => {
    setStep(1);
    setCity(''); setNationality(''); setHelperStatus('');
    setVisaType(''); setDuration(''); setAgree(false);
    setAnalyticsSent(false);
  };

  // ── Step gating: which "Next" buttons are enabled ──
  const canNext = (
    (step === 1 && !!city) ||
    (step === 2 && !!nationality) ||
    (step === 3 && !!helperStatus) ||
    (step === 4 && (!showVisaStep || !!visaType)) ||
    (step === 5 && !!duration)
  );

  // Advance with smart skip:
  //   • Thai national → straight to duration (we'll route to no_wp_needed)
  //   • Non-MOU3 nationality → straight to result (not_legally_allowed,
  //     duration / status / visa don't matter)
  //   • abroad hire → skip the visa-type step
  const goNext = () => {
    if (step === 2 && nationality === 'thai') {
      // Jump to duration; helperStatus / visaType won't matter.
      setHelperStatus('');
      setVisaType('');
      setStep(5);
      return;
    }
    if (step === 2 && nationality && !isMou3) {
      // Non-MOU3 → straight to result. Clear downstream state so a
      // user who backs up and changes nationality doesn't carry stale
      // helper-status / visa-type / duration into a different flow.
      setHelperStatus('');
      setVisaType('');
      setDuration('');
      setStep(6);
      return;
    }
    if (step === 3 && !showVisaStep) {
      setVisaType('');
      setStep(5);
      return;
    }
    if (step === 5) {
      setStep(6);
      return;
    }
    setStep(s => s + 1);
  };

  const goBack = () => {
    if (step === 5 && nationality === 'thai') { setStep(2); return; }
    if (step === 5 && !showVisaStep) { setStep(3); return; }
    // From result step: non-MOU3 came straight from q2, others from q5
    if (step === 6 && nationality && !isMou3 && nationality !== 'thai') {
      setStep(2);
      return;
    }
    if (step === 6) { setStep(5); return; }
    setStep(s => Math.max(1, s - 1));
  };

  return (
    <>
      <SEOHead
        title={t.page_title}
        description={t.meta_desc}
        path="/work-permit-wizard"
        lang={lang}
        jsonLd={getBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Work Permit Wizard', path: '/work-permit-wizard' },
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
              { href: '/legal',               label: t.nav_legal },
              { href: '/directory',           label: t.nav_directory },
              { href: '/employers',           label: t.nav_employers },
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
          {/* Hero */}
          <section className="px-6 pt-8 pb-6 md:pt-12 md:pb-8">
            <div className="max-w-3xl mx-auto text-center">
              <span className="inline-block text-xs font-bold uppercase tracking-[0.2em] text-primary mb-3">
                {t.hero_eyebrow}
              </span>
              <h1 className="text-3xl md:text-5xl font-extrabold font-headline text-on-background mb-3 leading-tight">
                {t.hero_h1}
              </h1>
              <p className="text-base md:text-lg text-on-surface-variant max-w-2xl mx-auto leading-relaxed">
                {t.hero_sub}
              </p>
            </div>
          </section>

          {/* Baseline rule callout — visible upfront so the wizard's
              role (cost/benefit decision) doesn't get confused with the
              question of whether a WP is legally required. The legal
              answer is always yes for non-Thai workers. */}
          <section className="px-4 md:px-6 pb-2">
            <div className="max-w-2xl mx-auto rounded-xl border border-blue-200 bg-blue-50 px-5 py-4 text-sm text-blue-900 leading-relaxed">
              <strong className="font-bold">📋 {t.rule_label}: </strong>
              {t.rule_text}
              <div className="mt-2">
                <Link href="/legal" className="font-semibold underline hover:no-underline">
                  {t.rule_more}
                </Link>
              </div>
            </div>
          </section>

          {/* New-source-country note. Sri Lanka (14 Sep 2026) and the
              announced Nepal/Bangladesh frameworks get quoted at us as
              proof that household hiring has opened up. It has not —
              the announced sectors are construction, manufacturing and
              agriculture. Stated here so nobody has to ask. */}
          <section className="px-4 md:px-6 pb-2 pt-2">
            <div className="max-w-2xl mx-auto rounded-xl border border-slate-300 bg-slate-50 px-5 py-4 text-sm text-slate-800 leading-relaxed">
              <strong className="font-bold block mb-1">{t.newmou_label}</strong>
              {t.newmou_text}
            </div>
          </section>

          {/* Social-security draft decree (Cabinet, 25 Aug 2026). Not a
              work-permit question at all, which is why it sits on the
              intro rather than in a result: it lands on every family,
              Thai helper included. Not in force — the copy says so. */}
          <section className="px-4 md:px-6 pb-2 pt-2">
            <div className="max-w-2xl mx-auto rounded-xl border border-indigo-200 bg-indigo-50 px-5 py-4 text-sm text-indigo-900 leading-relaxed">
              <strong className="font-bold block mb-1">{t.ssf_label}</strong>
              {t.ssf_text}
            </div>
          </section>

          {/* May 2026 enforcement banner — surfaces the active nationwide
              crackdown launched after the 1 May 2026 Koh Phangan raid.
              Sits above the wizard intentionally so every visitor sees it,
              not just those who reach the result step. */}
          <section className="px-4 md:px-6 pb-2 pt-2">
            <div className="max-w-2xl mx-auto rounded-xl border-2 border-red-300 bg-red-50 px-5 py-4 text-sm text-red-900 leading-relaxed">
              <strong className="font-bold block mb-1">{t.enforcement_label}</strong>
              {t.enforcement_text}
            </div>
          </section>

          {/* Wizard card */}
          <section className="px-4 md:px-6 pb-16">
            <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-6 md:p-10">
              {step <= 5 ? (
                <>
                  {/* Progress */}
                  <div className="mb-6">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
                      <span>{t.step_label.replace('{n}', String(step))}</span>
                      <span>{Math.min(step, 5)}/5</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${(step / 5) * 100}%` }}
                      />
                    </div>
                  </div>

                  {step === 1 && (
                    <Question
                      title={t.q1_title}
                      sub={t.q1_sub}
                    >
                      {/* aria-label carries the question as this control's
                          accessible name. <Question> is shared with the steps
                          made of buttons, so its caption cannot become a
                          <label> there without naming the wrong thing —
                          naming the one real field is enough. */}
                      <select
                        value={city}
                        onChange={e => setCity(e.target.value)}
                        aria-label={t.q1_title}
                        className="w-full p-3 rounded-xl border border-slate-300 text-base bg-white"
                      >
                        <option value="">{t.q1_placeholder}</option>
                        {CITY_OPTIONS.map(c => (
                          <option key={c.slug} value={c.slug}>{c.name}</option>
                        ))}
                      </select>
                    </Question>
                  )}

                  {step === 2 && (
                    <Question
                      title={t.q2_title}
                      sub={t.q2_sub}
                    >
                      <ChoiceList
                        options={NATIONALITY_OPTIONS}
                        value={nationality}
                        onChange={setNationality}
                        lang={lang}
                      />
                    </Question>
                  )}

                  {step === 3 && (
                    <Question
                      title={t.q3_title}
                      sub={t.q3_sub}
                    >
                      <ChoiceList
                        options={HELPER_STATUS_OPTIONS}
                        value={helperStatus}
                        onChange={setHelperStatus}
                        lang={lang}
                      />
                    </Question>
                  )}

                  {step === 4 && showVisaStep && (
                    <Question
                      title={t.q4_title}
                      sub={t.q4_sub}
                    >
                      <ChoiceList
                        options={VISA_TYPE_OPTIONS}
                        value={visaType}
                        onChange={setVisaType}
                        lang={lang}
                      />
                    </Question>
                  )}

                  {step === 5 && (
                    <Question
                      title={t.q5_title}
                      sub={t.q5_sub}
                    >
                      <ChoiceList
                        options={DURATION_OPTIONS}
                        value={duration}
                        onChange={setDuration}
                        lang={lang}
                      />
                    </Question>
                  )}

                  {/* Nav buttons */}
                  <div className="flex items-center justify-between mt-8">
                    <button
                      onClick={goBack}
                      disabled={step === 1}
                      className="text-sm font-semibold text-slate-600 hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {t.btn_back}
                    </button>
                    <button
                      onClick={goNext}
                      disabled={!canNext}
                      className="px-6 py-3 rounded-full bg-primary text-white text-sm font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-primary-container transition-colors"
                    >
                      {t.btn_next}
                    </button>
                  </div>
                </>
              ) : (
                <ResultPanel
                  result={result}
                  t={t}
                  lang={lang}
                  city={city}
                  nationality={nationality}
                  agree={agree}
                  setAgree={setAgree}
                  trackCta={trackCta}
                  onRestart={restart}
                />
              )}
            </div>

            {/* Disclaimer always visible on the wizard page */}
            <div className="max-w-2xl mx-auto">
              <LegalDisclaimer lang={lang} />
            </div>
          </section>
        </main>

        {/* Footer */}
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
            </div>
            <p className="text-slate-400 text-xs mt-4">© 2026 ThaiHelper.</p>
          </div>
        </footer>
      </div>
    </>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function Question({ title, sub, children }) {
  return (
    <div>
      <h2 className="text-xl md:text-2xl font-extrabold font-headline text-on-background mb-2">
        {title}
      </h2>
      {sub && (
        <p className="text-sm md:text-base text-on-surface-variant mb-5 leading-relaxed">
          {sub}
        </p>
      )}
      {children}
    </div>
  );
}

function ChoiceList({ options, value, onChange, lang }) {
  return (
    <div className="grid gap-2">
      {options.map(opt => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`w-full text-left px-4 py-3 rounded-xl border-2 transition-colors ${
              active
                ? 'border-primary bg-primary/5 text-primary font-semibold'
                : 'border-slate-200 hover:border-primary/40 bg-white'
            }`}
          >
            {lang === 'th' ? opt.th : opt.en}
          </button>
        );
      })}
    </div>
  );
}

function ResultPanel({ result, t, lang, city, nationality, agree, setAgree, trackCta, onRestart }) {
  if (!result) return null;

  // CTA URL helpers — keep all link generation in one place so the
  // /helpers and /directory routes stay consistent. We use the
  // nationality filter (`?nationality=thai`) for the "Thai helper"
  // CTAs because it matches helpers self-identifying as Thai citizens
  // directly, rather than going through the WP-status proxy.
  const thaiHelpersUrl   = '/helpers?nationality=thai';
  const validWpHelpersUrl = '/helpers?wp=valid_wp';
  const allHelpersUrl    = '/helpers';
  const directoryUrl = () => {
    const params = new URLSearchParams({ source: 'wizard' });
    if (city) params.set('city', city);
    return `/directory?${params.toString()}`;
  };

  // Disable CTAs until the user confirms they understand this is general
  // information, not legal advice (per spec section 2.13).
  const ctaDisabledClass = agree
    ? 'bg-primary text-white hover:bg-primary-container'
    : 'bg-slate-200 text-slate-500 cursor-not-allowed pointer-events-none';

  // Only the MOU track is in scope for this wizard now — non-MOU3
  // nationalities short-circuit to the not_legally_allowed flow before
  // a track is assigned.
  const trackTitle = result.track === 'mou' ? t.result_label_track_mou : null;

  return (
    <div>
      {/* Header by flow */}
      {result.flow === 'no_wp_needed' && (
        <>
          <h2 className="text-2xl md:text-3xl font-extrabold font-headline mb-3">{t.no_wp_h2}</h2>
          <p className="text-base text-on-surface-variant mb-6">{t.no_wp_p}</p>
        </>
      )}
      {result.flow === 'not_legally_allowed' && (
        <>
          <h2 className="text-2xl md:text-3xl font-extrabold font-headline mb-3 text-red-700">{t.nla_h2}</h2>
          <div className="rounded-2xl border-2 border-red-300 bg-red-50 p-4 md:p-5 mb-6">
            <p className="text-sm md:text-base text-red-900 leading-relaxed">{t.nla_p}</p>
          </div>
        </>
      )}
      {result.flow === 'mou_suspended' && (
        <>
          <h2 className="text-2xl md:text-3xl font-extrabold font-headline mb-3 text-red-700">{t.cam_h2}</h2>
          <p className="text-base text-on-surface-variant mb-4">{t.cam_p_lead}</p>
          <div className="rounded-2xl border-2 border-red-300 bg-red-50 p-4 md:p-5 mb-4">
            <p className="text-sm md:text-base text-red-900 leading-relaxed">{t.cam_p_facts}</p>
          </div>
          {/* The branch that actually applies to this family is shown
              first and in full colour; the other is kept visible but
              muted, because candidates move between the two states. */}
          <div className="grid gap-3 mb-6">
            {[
              { key: 'here', show: result.alreadyInThailand, h: t.cam_here_h, p: t.cam_here_p },
              { key: 'new',  show: !result.alreadyInThailand, h: t.cam_new_h,  p: t.cam_new_p  },
            ]
              .sort((a, b) => Number(b.show) - Number(a.show))
              .map(({ key, show, h, p }) => (
                <div
                  key={key}
                  className={`rounded-2xl border p-4 md:p-5 ${
                    show ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-slate-50 opacity-70'
                  }`}
                >
                  <div className="font-bold mb-1 text-sm md:text-base">{h}</div>
                  <p className="text-sm text-on-surface-variant leading-relaxed">{p}</p>
                </div>
              ))}
          </div>
        </>
      )}
      {result.flow === 'not_worth_it' && (
        <>
          <h2 className="text-2xl md:text-3xl font-extrabold font-headline mb-3">{t.nw_h2}</h2>
          <p className="text-base text-on-surface-variant mb-6">{t.nw_p}</p>
        </>
      )}
      {result.flow === 'worth_it_but_slow' && (
        <>
          <h2 className="text-2xl md:text-3xl font-extrabold font-headline mb-3">{t.ws_h2}</h2>
          <p className="text-base text-on-surface-variant mb-6">{t.ws_p}</p>
        </>
      )}
      {result.flow === 'worth_it' && (
        <>
          <h2 className="text-2xl md:text-3xl font-extrabold font-headline mb-3">{t.wi_h2}</h2>
          <p className="text-base text-on-surface-variant mb-4">{t.wi_p_long}</p>
        </>
      )}

      {/* Cost / time facts (only when we have a track) */}
      {result.estimatedCost && trackTitle && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 mb-6 text-sm">
          <div className="font-semibold mb-2">{trackTitle}</div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-xs uppercase tracking-wide text-slate-500 mb-1">{t.result_estimated_cost}</div>
              <div className="font-bold">{formatCostRange(result.estimatedCost, lang)} {t.result_thb}</div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wide text-slate-500 mb-1">{t.result_estimated_time}</div>
              <div className="font-bold">{result.estimatedCost.timeMonths}</div>
            </div>
          </div>
        </div>
      )}

      {/* Renewal deadline for workers already on an MOU permit. Shown on
          every MOU result because it hits Lao workers as well as Burmese,
          and it is a date rather than a rule — so it retires itself once
          11 Dec 2026 has passed instead of ageing into a stale claim. */}
      {(() => {
        const cutoff = Date.parse('2026-12-11T16:30:00+07:00');
        if (result.track !== 'mou' || Date.now() >= cutoff) return null;
        // Counted at render rather than written into the copy, so the
        // number is right on the day somebody reads it.
        const daysLeft = Math.ceil((cutoff - Date.now()) / 86400000);
        return (
          <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 md:p-5 mb-6">
            <div className="font-bold text-amber-900 mb-2 text-sm md:text-base">
              {t.deadline_label}
            </div>
            {daysLeft <= 30 && (
              <p className="text-sm font-bold text-amber-900 mb-2">
                {t.deadline_soon.replace('{n}', String(daysLeft))}
              </p>
            )}
            <p className="text-sm text-amber-900 leading-relaxed">{t.deadline_text}</p>
          </div>
        );
      })()}

      {/* Myanmar-specific 2026 compliance notice. Shown for every MOU
          result where the helper is Myanmar — covers NIC/household-list
          requirement, CI status, and the 31 Mar 2026 renewal deadline
          that a large share of Myanmar workers missed. */}
      {result.track === 'mou' && nationality === 'myanmar' && (
        <div className="rounded-2xl border-2 border-orange-300 bg-orange-50 p-4 md:p-5 mb-6">
          <div className="font-bold text-orange-900 mb-2 text-sm md:text-base">
            {t.myanmar_notice_title}
          </div>
          <ul className="text-sm text-orange-900 leading-relaxed space-y-2 list-disc pl-5">
            <li>{t.myanmar_notice_b1}</li>
            <li>{t.myanmar_notice_b2}</li>
            <li>{t.myanmar_notice_b3}</li>
          </ul>
        </div>
      )}

      {/* Agree-to-disclaimer gate (per spec section 2.13) */}
      <label className="flex items-start gap-3 mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 cursor-pointer">
        <input
          type="checkbox"
          checked={agree}
          onChange={e => setAgree(e.target.checked)}
          className="mt-1 w-4 h-4 accent-amber-600"
        />
        <span className="text-sm text-amber-900">
          <strong>{t.result_disclaimer_title}:</strong> {t.result_disclaimer}
        </span>
      </label>

      {/* Recommendations by flow */}
      {result.flow === 'no_wp_needed' && (
        <Link
          href={thaiHelpersUrl}
          onClick={() => trackCta('no_wp_browse_thai')}
          className={`inline-block w-full text-center px-6 py-3.5 rounded-2xl font-bold transition-colors ${ctaDisabledClass}`}
        >
          {t.no_wp_cta_browse}
        </Link>
      )}

      {result.flow === 'not_legally_allowed' && (
        <div className="grid gap-3">
          <div className="text-sm font-bold text-on-background mb-1">{t.nla_alt_title}</div>
          <Recommendation t={t}
            title={t.nla_alt1_h} body={t.nla_alt1_p} cta={t.nla_alt1_cta}
            href={thaiHelpersUrl}
            disabled={!agree}
            onClick={() => trackCta('nla_browse_thai')}
          />
          <Recommendation t={t}
            title={t.nla_alt2_h} body={t.nla_alt2_p} cta={t.nla_alt2_cta}
            href="/helpers?nationality=myanmar,laos"
            disabled={!agree}
            onClick={() => trackCta('nla_browse_mou3')}
          />
          <Recommendation t={t}
            title={t.nla_alt3_h} body={t.nla_alt3_p} cta={t.nla_alt3_cta}
            href={directoryUrl()}
            disabled={!agree}
            onClick={() => trackCta('nla_directory')}
          />
        </div>
      )}

      {result.flow === 'mou_suspended' && (
        <div className="grid gap-3">
          <div className="text-sm font-bold text-on-background mb-1">{t.cam_alt_title}</div>
          <Recommendation t={t}
            title={t.nla_alt1_h} body={t.nla_alt1_p} cta={t.nla_alt1_cta}
            href={thaiHelpersUrl}
            disabled={!agree}
            onClick={() => trackCta('cam_browse_thai')}
          />
          <Recommendation t={t}
            title={t.nla_alt2_h} body={t.nla_alt2_p} cta={t.nla_alt2_cta}
            href="/helpers?nationality=myanmar,laos"
            disabled={!agree}
            onClick={() => trackCta('cam_browse_mou_open')}
          />
          <Recommendation t={t}
            title={t.nla_alt3_h} body={t.nla_alt3_p} cta={t.nla_alt3_cta}
            href={directoryUrl()}
            disabled={!agree}
            onClick={() => trackCta('cam_directory')}
          />
        </div>
      )}

      {result.flow === 'not_worth_it' && (
        <div className="grid gap-3">
          <Recommendation t={t}
            title={t.nw_rec1_h} body={t.nw_rec1_p} cta={t.nw_rec1_cta}
            href={thaiHelpersUrl}
            disabled={!agree}
            onClick={() => trackCta('nw_browse_thai')}
          />
          <Recommendation t={t}
            title={t.nw_rec2_h} body={t.nw_rec2_p} cta={t.nw_rec2_cta}
            href={allHelpersUrl}
            disabled={!agree}
            onClick={() => trackCta('nw_browse_all')}
          />
          <RecommendationStatic
            title={t.nw_rec3_h} body={t.nw_rec3_p}
          />
        </div>
      )}

      {result.flow === 'worth_it_but_slow' && (
        <div className="grid gap-3">
          <Recommendation t={t}
            title={t.ws_rec1_h} body={t.ws_rec1_p} cta={t.ws_rec1_cta}
            href={thaiHelpersUrl}
            disabled={!agree}
            onClick={() => trackCta('ws_browse_thai')}
          />
          <Recommendation t={t}
            title={t.ws_rec2_h} body={t.ws_rec2_p} cta={t.ws_rec2_cta}
            href={validWpHelpersUrl}
            disabled={!agree}
            onClick={() => trackCta('ws_browse_valid_wp')}
          />
          <Recommendation t={t}
            title={t.ws_rec3_h} body={t.ws_rec3_p} cta={t.ws_rec3_cta}
            href={directoryUrl()}
            disabled={!agree}
            onClick={() => trackCta('ws_directory')}
          />
        </div>
      )}

      {result.flow === 'worth_it' && (
        <div className="grid gap-3">
          <NumberedStep n={1} title={t.wi_step1_h} body={t.wi_step1_p} />
          <NumberedStep n={2} title={t.wi_step2_h} body={t.wi_step2_p} />
          <NumberedStep n={3} title={t.wi_step3_h} body={t.wi_step3_p} />
          {result.canTransfer && (
            <p className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
              ✅ {t.wi_transfer}
            </p>
          )}
          <div className="grid sm:grid-cols-2 gap-3 mt-2">
            <Link
              href={directoryUrl()}
              onClick={() => trackCta('wi_directory')}
              className={`inline-block text-center px-6 py-3 rounded-2xl font-bold transition-colors ${ctaDisabledClass}`}
            >
              {t.wi_cta_experts}
            </Link>
            <Link
              href={thaiHelpersUrl}
              onClick={() => trackCta('wi_bridge')}
              className={`inline-block text-center px-6 py-3 rounded-2xl font-bold border-2 border-primary text-primary bg-white transition-colors ${agree ? 'hover:bg-primary/5' : 'opacity-40 pointer-events-none'}`}
            >
              {t.wi_cta_bridge}
            </Link>
          </div>
        </div>
      )}

      <button
        onClick={onRestart}
        className="mt-6 text-sm font-semibold text-slate-500 hover:text-primary"
      >
        {t.btn_restart}
      </button>
    </div>
  );
}

function Recommendation({ title, body, cta, href, disabled, onClick }) {
  const baseLink = 'inline-block px-5 py-2.5 rounded-full font-bold text-sm transition-colors';
  const linkClass = disabled
    ? `${baseLink} bg-slate-200 text-slate-500 pointer-events-none`
    : `${baseLink} bg-primary text-white hover:bg-primary-container`;
  return (
    <div className="rounded-2xl border border-slate-200 p-4">
      <h3 className="text-base md:text-lg font-bold mb-1">{title}</h3>
      <p className="text-sm text-on-surface-variant mb-3">{body}</p>
      <Link href={href} onClick={onClick} className={linkClass}>{cta}</Link>
    </div>
  );
}

function RecommendationStatic({ title, body }) {
  return (
    <div className="rounded-2xl border border-slate-200 p-4 bg-slate-50">
      <h3 className="text-base md:text-lg font-bold mb-1">{title}</h3>
      <p className="text-sm text-on-surface-variant">{body}</p>
    </div>
  );
}

function NumberedStep({ n, title, body }) {
  return (
    <div className="rounded-2xl border border-slate-200 p-4 flex gap-4">
      <div className="flex-shrink-0 w-9 h-9 rounded-full bg-primary text-white font-bold flex items-center justify-center">
        {n}
      </div>
      <div>
        <h3 className="text-base md:text-lg font-bold mb-1">{title}</h3>
        <p className="text-sm text-on-surface-variant">{body}</p>
      </div>
    </div>
  );
}
