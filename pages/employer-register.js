import { useState, useEffect, useCallback, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import BrandWordmark from '@/components/BrandWordmark';
import { useRouter } from 'next/router';
import SEOHead, { getBreadcrumbSchema } from '@/components/SEOHead';
import Turnstile from '@/components/Turnstile';
import SignupPhoneVerification from '@/components/SignupPhoneVerification';
import { employerSignup, uploadEmployerPhoto } from '@/lib/api/employer-auth-client';
import { CITY_OPTIONS, formatCity } from '@/lib/constants/cities';
import AreaPicker from '@/components/AreaPicker';
import { SKILLS_BY_CATEGORY } from '@/lib/constants/categories';
import { JOB_TEXT_MIN_LENGTH, SCHEDULE_DAYS, SCHEDULE_TIMES, DURATIONS, CHILD_AGE_GROUPS, JOB_DESCRIPTION_EXAMPLES } from '@/lib/constants/employer';
import LangSwitcher from '@/components/LangSwitcher';
import { MobileMenu } from '@/components/MobileMenu';
import { useLang } from '@/pages/_app';
import { suggestEmail } from '@/lib/email-typo';
import { event as gaEvent, fbTrack, EVENTS } from '@/lib/analytics';

// Plain category labels for the multi-select (no emojis — we'll show clean chips)
const LOOKING_FOR_OPTIONS = [
  { value: 'nanny',       en: 'Nanny & Babysitter',    th: 'พี่เลี้ยงเด็ก',
  my: "အိမ်အကူနှင့် ကလေးထိန်း", },
  { value: 'housekeeper', en: 'Housekeeper & Cleaner', th: 'แม่บ้าน / ทำความสะอาด',
  my: "အိမ်အကူနှင့် သန့်ရှင်းရေးဝန်ထမ်း", },
  { value: 'chef',        en: 'Private Chef & Cook',   th: 'พ่อครัว / แม่ครัว',
  my: "ကိုယ်ပိုင်စားဖိုမှူးနှင့်ချက်ပြုတ်သူ", },
  { value: 'driver',      en: 'Driver & Chauffeur',    th: 'คนขับรถ',
  my: "ယာဉ်မောင်းနှင့် ယာဉ်မောင်း", },
  { value: 'gardener',    en: 'Gardener & Pool Care',  th: 'ดูแลสวน / สระน้ำ',
  my: "ဥယျာဉ်မှူးနှင့် ရေကူးကန် စောင့်ရှောက်မှု", },
  { value: 'elder_care',  en: 'Elder Care',            th: 'ดูแลผู้สูงอายุ',
  my: "သက်ကြီးရွယ်အိုစောင့်ရှောက်ရေး", },
  { value: 'tutor',       en: 'Tutor & Teacher',       th: 'ติวเตอร์',
  my: "ကျူရှင်ဆရာနှင့် ဆရာ/မ", },
  { value: 'petsitter',   en: 'Pet Sitter & Dog Walker', th: 'ดูแลสัตว์เลี้ยง / พาสุนัขเดินเล่น',
  my: "အိမ်မွေးတိရစ္ဆာန်ထိန်းနှင့် ခွေးလမ်းလျှောက်သူ", },
];

const T = {
  en: {
    page_title: 'Register as an Employer – ThaiHelper',
    h1: 'Hire household help',
    sub: 'For families & businesses. Create a free account to browse helpers and message them directly.',
    // Catch helpers who land on this form by mistake — most common cause
    // of mis-classified signups is misreading "What are you looking for?"
    // as a job-seeker question.
    wrong_page_q: '🙋 Looking for work as a nanny, driver or other helper?',
    wrong_page_cta: 'You\'re on the wrong form — register as a helper instead →',
    step_about: 'About you',
    step_needs: 'Your needs',
    step_job: 'The job',
    promo_badge: '🎉 100% free for everyone',
    promo_text: 'Sign up now and get full messaging access — completely free, no credit card required.',
    section_preferences: 'Your preferences',
    arrangement_label: 'Arrangement',
    arrangement_hint: 'Do you need someone to live with you or come daily?',
    arr_live_in: 'Live-in',
    arr_live_in_desc: 'Helper lives at your place',
    arr_live_out: 'Live-out',
    arr_live_out_desc: 'Comes daily, goes home',
    arr_either: 'Either is fine',
    arr_either_desc: 'No strong preference',
    start_timing_label: 'When do you need help to start? (optional)',
    start_timing_hint: 'Helps helpers judge how urgent your search is.',
    start_immediate: 'Immediately',
    start_within_2_weeks: 'Within 2 weeks',
    start_within_1_month: 'Within 1 month',
    start_flexible: 'Flexible / later',
    age_pref_label: 'Preferred helper age (optional)',
    age_any: 'Any age',
    age_20_30: '20 – 30 years',
    age_30_40: '30 – 40 years',
    age_40_50: '40 – 50 years',
    age_50_plus: '50+ years',
    section_about: 'About you',
    fname_label: 'First Name',
    fname_ph: 'e.g. Sarah',
    lname_label: 'Last Name',
    lname_ph: 'e.g. Miller',
    email_label: 'Email Address',
    email_ph: 'you@example.com',
    email_typo: 'Did you mean',
    email_typo_use: 'Use this',
    email_typo_block: 'Looks like a typo in your email — fix it, use the suggestion above or press again to keep your address.',
    email_hint: 'Used for login and notifications',
    section_location: 'Where you need help',
    city_label: 'City',
    city_ph: '— Select city —',
    area_label: 'Neighbourhood / Area (optional)',
    area_ph: 'e.g. Sukhumvit, Rawai, Nimman…',
    section_needs: 'Which helpers do you want to hire?',
    needs_hint: 'Select every category of helper your household needs',
    section_tasks: 'Specific tasks',
    tasks_hint: 'Tap the duties you actually need help with — this helps us match you with the right helpers.',
    section_schedule: 'When do you need help?',
    schedule_days_label: 'Days',
    schedule_time_label: 'Time of day',
    duration_label: 'How long',
    section_kids: 'Children\u2019s ages',
    kids_hint: 'Select all age groups your helper will work with.',
    job_label: 'Tell us about the job (optional)',
    job_label_multi: 'Tell us about the jobs (optional)',
    job_ph: 'e.g. We need a nanny for our 2-year-old, 3 days a week. Must speak basic English.',
    job_hint: 'Phone numbers and emails will be automatically hidden for privacy.',
    job_multi_hint: 'You\'re looking for more than one kind of help — describe each job separately so helpers immediately see which role fits them.',
    photo_label: 'Profile Photo (optional)',
    photo_hint: 'Helpers are more likely to respond when they can see who they\'re working for.',
    photo_selected: 'Photo selected!',
    photo_size_err: 'Photo must be smaller than 5 MB.',
    submit: 'Create Free Account',
    submitting: 'Creating account...',
    error_duplicate: 'An account with this email already exists. Try logging in instead.',
    error_email_undeliverable: 'That email address cannot receive mail, so your confirmation link would never arrive. Please check the spelling.',
    error_invalid: 'Please fill in all required fields.',
    error_generic: 'Something went wrong. Please try again.',
    error_captcha: 'Please complete the "I\'m human" check, then try again.',
    error_name_not_allowed: 'Please register under your own name. Words like "Support" or "Admin", and the name ThaiHelper itself, are reserved so that nobody can pretend to write to helpers on our behalf.',
    error_looking_for_required: 'Please choose at least one kind of help you are looking for — nanny, housekeeper, chef and so on. Helpers cannot find you without it.',
    error_job_text_required: 'Please describe each job below in a sentence or two. Helpers decide whether to reply from this text — a listing without it gets almost no answers.',
    error_phone_required: 'Please verify your mobile number above. We send you a code by SMS; an account cannot be created without it.',
    error_phone_in_use: 'That number is already on another ThaiHelper account. Log in to that one, or register with a different number.',
    error_phone_blocked: 'That number cannot be used to register. Write to support@thaihelper.app if you think that is a mistake.',
    error_area_address: 'Please enter a general area or neighbourhood (e.g. "Sukhumvit"), not your full home address. You can share your exact address privately once you\'re in touch with a helper.',
    have_account: 'Already have an account?',
    login_link: 'Login',
    agency_optin_label: 'If I don’t find anyone here, you may suggest agencies',
    agency_optin_hint: 'If you’re still looking in two or three weeks, we’d send you one email with agencies that work in your area and what they charge. One email, with an unsubscribe link. No agency is given your details.',
    terms_notice: 'By creating an account you agree to our',
    terms_link: 'Terms of Service',
    privacy_link: 'Privacy Policy',
    success_h1: 'Welcome to ThaiHelper!',
    success_p: 'Your account is ready. Your reference number is:',
    success_hint: 'Save this — you\'ll need it to log in. We\'ve also sent it to your email.',
    success_verify: '✉️ Please check your email and click the verification link to activate your account.',
    success_cta: 'Browse Helpers →',
  },
  th: {
    page_title: 'ลงทะเบียนนายจ้าง – ThaiHelper',
    h1: 'จ้างผู้ช่วยในบ้าน',
    sub: 'สำหรับครอบครัวและธุรกิจ สร้างบัญชีฟรีเพื่อเรียกดูผู้ช่วยและส่งข้อความโดยตรง',
    wrong_page_q: '🙋 กำลังหางานเป็นพี่เลี้ยง คนขับรถ หรือผู้ช่วย?',
    wrong_page_cta: 'หน้านี้สำหรับนายจ้าง — ลงทะเบียนเป็นผู้ช่วยที่นี่ →',
    step_about: 'เกี่ยวกับคุณ',
    step_needs: 'ความต้องการ',
    step_job: 'รายละเอียดงาน',
    promo_badge: '🎉 ฟรี 100% สำหรับทุกคน',
    promo_text: 'ลงทะเบียนตอนนี้และรับสิทธิ์ส่งข้อความเต็มรูปแบบ — ฟรี 100% ไม่ต้องใช้บัตรเครดิต',
    section_preferences: 'ความต้องการของคุณ',
    arrangement_label: 'รูปแบบการทำงาน',
    arrangement_hint: 'คุณต้องการคนที่อยู่ประจำหรือไป-กลับ?',
    arr_live_in: 'อยู่ประจำ',
    arr_live_in_desc: 'ผู้ช่วยอาศัยอยู่ที่บ้านคุณ',
    arr_live_out: 'ไป-กลับ',
    arr_live_out_desc: 'มาทำงานและกลับบ้านทุกวัน',
    arr_either: 'แบบใดก็ได้',
    arr_either_desc: 'ไม่มีข้อกำหนด',
    start_timing_label: 'ต้องการให้เริ่มงานเมื่อไหร่? (ไม่จำเป็น)',
    start_timing_hint: 'ช่วยให้ผู้ช่วยเข้าใจว่าคุณต้องการด่วนแค่ไหน',
    start_immediate: 'ทันที',
    start_within_2_weeks: 'ภายใน 2 สัปดาห์',
    start_within_1_month: 'ภายใน 1 เดือน',
    start_flexible: 'ยืดหยุ่น / ภายหลัง',
    age_pref_label: 'อายุผู้ช่วยที่ต้องการ (ไม่จำเป็น)',
    age_any: 'ทุกช่วงอายุ',
    age_20_30: '20 – 30 ปี',
    age_30_40: '30 – 40 ปี',
    age_40_50: '40 – 50 ปี',
    age_50_plus: '50+ ปี',
    section_about: 'เกี่ยวกับคุณ',
    fname_label: 'ชื่อ',
    fname_ph: 'เช่น ซาร่า',
    lname_label: 'นามสกุล',
    lname_ph: 'เช่น มิลเลอร์',
    email_label: 'อีเมล',
    email_ph: 'you@example.com',
    email_typo: 'คุณหมายถึง',
    email_typo_use: 'ใช้อันนี้',
    email_typo_block: 'ดูเหมือนอีเมลของคุณพิมพ์ผิด — กรุณาแก้ไข หรือใช้คำแนะนำด้านบน หรือกดอีกครั้งหากอีเมลนี้ถูกต้องแล้ว',
    email_hint: 'ใช้สำหรับเข้าสู่ระบบและการแจ้งเตือน',
    section_location: 'ที่ที่คุณต้องการความช่วยเหลือ',
    city_label: 'เมือง',
    city_ph: '— เลือกเมือง —',
    area_label: 'ย่าน (ไม่จำเป็น)',
    area_ph: 'เช่น สุขุมวิท, รวาย, นิมมาน…',
    section_needs: 'คุณต้องการจ้างผู้ช่วยประเภทไหน?',
    needs_hint: 'เลือกผู้ช่วยทุกประเภทที่บ้านคุณต้องการ',
    section_tasks: 'งานที่ต้องการ',
    tasks_hint: 'แตะหน้าที่ที่คุณต้องการความช่วยเหลือจริงๆ — ช่วยให้เราจับคู่ผู้ช่วยที่เหมาะกับคุณ',
    section_schedule: 'คุณต้องการเมื่อไหร่?',
    schedule_days_label: 'วันที่ต้องการ',
    schedule_time_label: 'ช่วงเวลา',
    duration_label: 'ระยะเวลา',
    section_kids: 'ช่วงอายุของเด็ก',
    kids_hint: 'เลือกช่วงอายุของเด็กที่ผู้ช่วยจะดูแล',
    job_label: 'บอกเราเกี่ยวกับงาน (ไม่จำเป็น)',
    job_label_multi: 'บอกเราเกี่ยวกับงานแต่ละงาน (ไม่จำเป็น)',
    job_ph: 'เช่น ต้องการพี่เลี้ยงเด็กอายุ 2 ขวบ 3 วันต่อสัปดาห์',
    job_hint: 'หมายเลขโทรศัพท์และอีเมลจะถูกซ่อนโดยอัตโนมัติเพื่อความเป็นส่วนตัว',
    job_multi_hint: 'คุณกำลังมองหาผู้ช่วยมากกว่าหนึ่งประเภท — อธิบายแต่ละงานแยกกัน เพื่อให้ผู้ช่วยเห็นทันทีว่างานไหนเหมาะกับตน',
    photo_label: 'รูปโปรไฟล์ (ไม่จำเป็น)',
    photo_hint: 'ผู้ช่วยมีแนวโน้มตอบกลับมากขึ้นเมื่อเห็นว่าจะทำงานให้ใคร',
    photo_selected: 'เลือกรูปแล้ว!',
    photo_size_err: 'รูปต้องมีขนาดไม่เกิน 5 MB',
    submit: 'สร้างบัญชีฟรี',
    submitting: 'กำลังสร้างบัญชี...',
    error_duplicate: 'มีบัญชีที่ใช้อีเมลนี้อยู่แล้ว ลองเข้าสู่ระบบแทน',
    error_email_undeliverable: 'อีเมลนี้ไม่สามารถรับจดหมายได้ ลิงก์ยืนยันจะไม่ถูกส่งถึงคุณ กรุณาตรวจสอบการสะกดอีกครั้ง',
    error_invalid: 'กรุณากรอกข้อมูลที่จำเป็นทั้งหมด',
    error_generic: 'เกิดข้อผิดพลาด กรุณาลองใหม่',
    error_captcha: 'กรุณายืนยัน "ฉันไม่ใช่โปรแกรมอัตโนมัติ" แล้วลองใหม่',
    error_name_not_allowed: 'กรุณาสมัครด้วยชื่อจริงของคุณ คำว่า "Support" หรือ "Admin" รวมถึงชื่อ ThaiHelper นั้นสงวนไว้ เพื่อไม่ให้ใครแอบอ้างเป็นเราในการติดต่อผู้ช่วย',
    error_looking_for_required: 'กรุณาเลือกอย่างน้อยหนึ่งประเภทที่คุณกำลังมองหา เช่น พี่เลี้ยงเด็ก แม่บ้าน หรือพ่อครัว มิฉะนั้นผู้ช่วยจะไม่พบโพรไฟล์ของคุณ',
    error_job_text_required: 'กรุณาอธิบายงานแต่ละประเภทด้านล่างสั้นๆ หนึ่งถึงสองประโยค ผู้ช่วยใช้ข้อความนี้ตัดสินใจว่าจะตอบหรือไม่ ประกาศที่ไม่มีคำอธิบายแทบไม่ได้รับการตอบกลับ',
    error_phone_required: 'กรุณายืนยันเบอร์โทรศัพท์มือถือด้านบน เราจะส่งรหัสให้ทาง SMS หากไม่ยืนยันจะสร้างบัญชีไม่ได้',
    error_phone_in_use: 'เบอร์นี้ถูกใช้กับบัญชี ThaiHelper อื่นแล้ว กรุณาเข้าสู่ระบบบัญชีนั้น หรือสมัครด้วยเบอร์อื่น',
    error_phone_blocked: 'เบอร์นี้ไม่สามารถใช้สมัครได้ หากคิดว่าไม่ถูกต้อง กรุณาเขียนถึง support@thaihelper.app',
    error_area_address: 'กรุณากรอกเขต/ย่านทั่วไป (เช่น "สุขุมวิท") แทนที่จะเป็นที่อยู่บ้านเต็มรูปแบบ คุณสามารถแจ้งที่อยู่ที่ชัดเจนแบบส่วนตัวได้เมื่อได้ติดต่อกับผู้ช่วยแล้ว',
    have_account: 'มีบัญชีอยู่แล้ว?',
    login_link: 'เข้าสู่ระบบ',
    agency_optin_label: 'หากหาคนที่นี่ไม่ได้ คุณแนะนำเอเจนซี่ให้ฉันได้',
    agency_optin_hint: 'หากในสองถึงสามสัปดาห์คุณยังหาคนไม่ได้ เราจะส่งอีเมลหนึ่งฉบับพร้อมรายชื่อเอเจนซี่ที่ให้บริการในพื้นที่ของคุณและค่าบริการ ส่งครั้งเดียว พร้อมลิงก์ยกเลิกรับอีเมล เราไม่ให้ข้อมูลของคุณแก่เอเจนซี่',
    terms_notice: 'โดยการสร้างบัญชี คุณยอมรับ',
    terms_link: 'ข้อกำหนดการให้บริการ',
    privacy_link: 'นโยบายความเป็นส่วนตัว',
    success_h1: 'ยินดีต้อนรับสู่ ThaiHelper!',
    success_p: 'บัญชีของคุณพร้อมใช้งานแล้ว หมายเลขอ้างอิงของคุณคือ:',
    success_hint: 'บันทึกไว้ — คุณจะต้องใช้เพื่อเข้าสู่ระบบ เราได้ส่งไปที่อีเมลของคุณด้วย',
    success_verify: '✉️ กรุณาตรวจสอบอีเมลของคุณและคลิกลิงก์ยืนยันเพื่อเปิดใช้งานบัญชี',
    success_cta: 'เรียกดูผู้ช่วย →',
  },
  my: {
    page_title: "အလုပ်ရှင်အဖြစ် မှတ်ပုံတင်ပါ – ThaiHelper",
    h1: "အိမ်အကူငှားရမ်းပါ",
    sub: "မိသားစုများနှင့် စီးပွားရေးလုပ်ငန်းများအတွက်။ အကူအညီပေးသူများကို ကြည့်ရှုပြီး တိုက်ရိုက် မက်ဆေ့ချ်ပို့ရန် အခမဲ့အကောင့်တစ်ခု ဖန်တီးပါ။",
    // Catch helpers who land on this form by mistake — most common cause
    // of mis-classified signups is misreading "What are you looking for?"
    // as a job-seeker question.
    wrong_page_q: "🙋 အိမ်အကူ၊ ယာဉ်မောင်း ဒါမှမဟုတ် အခြားအကူအဖြစ် အလုပ်ရှာနေပါသလား။",
    wrong_page_cta: "သင်သည် မှားယွင်းသောပုံစံတွင် ရှိနေသည် — အကူအညီပေးသူအဖြစ် မှတ်ပုံတင်ပါ →",
    step_about: "သင့်အကြောင်း",
    step_needs: "သင့်ရဲ့ လိုအပ်ချက်တွေ",
    step_job: "အလုပ်က",
    promo_badge: "🎉 လူတိုင်းအတွက် ၁၀၀% အခမဲ့",
    promo_text: "အခုပဲ စာရင်းသွင်းပြီး မက်ဆေ့ချ်ပေးပို့ခြင်း အပြည့်အဝ ရယူလိုက်ပါ — လုံးဝအခမဲ့ဖြစ်ပြီး ခရက်ဒစ်ကတ် မလိုအပ်ပါ။",
    section_preferences: "သင့်ဦးစားပေးမှုများ",
    arrangement_label: "စီစဉ်မှု",
    arrangement_hint: "မင်းနဲ့အတူနေဖို့ တစ်ယောက်ယောက် လိုအပ်လား ဒါမှမဟုတ် နေ့တိုင်းလာဖို့ တစ်ယောက်ယောက် လိုအပ်လား။",
    arr_live_in: "နေထိုင်သူ",
    arr_live_in_desc: "အကူအညီပေးသူသည် သင့်နေရာတွင် နေထိုင်သည်",
    arr_live_out: "တိုက်ရိုက်ထုတ်လွှင့်မှု",
    arr_live_out_desc: "အိမ်အကူက နေ့တိုင်းလာပြီး ညဘက်မှာ သူ့အိမ်ကို ပြန်သွားတယ်",
    arr_either: "ဘာပဲဖြစ်ဖြစ် အဆင်ပြေပါတယ်",
    arr_either_desc: "ပြင်းထန်သော ဦးစားပေးမှု မရှိပါ",
    start_timing_label: "ဘယ်အချိန်မှာ စတင်ဖို့ အကူအညီလိုအပ်ပါသလဲ။ (ရွေးချယ်နိုင်သည်)",
    start_timing_hint: "သင့်ရှာဖွေမှုသည် မည်မျှအရေးတကြီးဖြစ်ကြောင်း ကူညီပေးသူများအား ဆုံးဖြတ်ရန် ကူညီပေးသည်။",
    start_immediate: "ချက်ချင်းပဲ",
    start_within_2_weeks: "၂ ပတ်အတွင်း",
    start_within_1_month: "၁ လအတွင်း",
    start_flexible: "ပြောင်းလွယ်ပြင်လွယ် / နောက်ပိုင်း",
    age_pref_label: "ဦးစားပေး အကူအညီပေးသူ အသက်အရွယ် (ရွေးချယ်နိုင်သည်)",
    age_any: "အသက်အရွယ်မရွေး",
    age_20_30: "၂၀ – ၃၀ နှစ်",
    age_30_40: "၃၀ – ၄၀ နှစ်",
    age_40_50: "၄၀ – ၅၀ နှစ်",
    age_50_plus: "၅၀ နှစ်ကျော်",
    section_about: "သင့်အကြောင်း",
    fname_label: "နာမည်",
    fname_ph: "ဥပမာ- ဆာရာ",
    lname_label: "မျိုးနွယ်အမည်",
    lname_ph: "ဥပမာ- မီလာ",
    email_label: "အီးမေးလ်လိပ်စာ",
    email_ph: 'you@example.com',
    email_typo: "သင် ... ဆိုလိုပါသလား",
    email_typo_use: "ဒါကိုသုံးပါ",
    email_typo_block: "သင့်အီးမေးလ်တွင် စာရိုက်အမှားတစ်ခုပါနေပုံရသည် — ပြင်ပါ၊ အထက်ပါအကြံပြုချက်ကို အသုံးပြုပါ သို့မဟုတ် သင့်လိပ်စာကို သိမ်းဆည်းထားရန် ထပ်မံနှိပ်ပါ။",
    email_hint: "ဝင်ရောက်ခြင်းနှင့် အသိပေးချက်များအတွက် အသုံးပြုသည်",
    section_location: "အကူအညီလိုအပ်တဲ့နေရာမှာ",
    city_label: "မြို့",
    city_ph: "— မြို့ကို ရွေးချယ်ပါ —",
    area_label: "ရပ်ကွက် / ဧရိယာ (ရွေးချယ်နိုင်သည်)",
    area_ph: "ဥပမာ Sukhumvit, Rawai, Nimman…",
    section_needs: "ဘယ်လို အကူဝန်ထမ်းတွေကို ငှားချင်ပါသလဲ။",
    needs_hint: "သင့်အိမ်ထောင်စုအတွက် လိုအပ်သော အကူအညီပေးသူ အမျိုးအစားတိုင်းကို ရွေးချယ်ပါ",
    section_tasks: "သီးခြားတာဝန်များ",
    tasks_hint: "သင်တကယ်အကူအညီလိုအပ်သော တာဝန်များကို နှိပ်ပါ — ၎င်းက သင့်အား မှန်ကန်သော အကူအညီပေးသူများနှင့် ချိတ်ဆက်ပေးရာတွင် ကျွန်ုပ်တို့အား ကူညီပေးပါသည်။",
    section_schedule: "ဘယ်အချိန်မှာ အကူအညီလိုအပ်လဲ။",
    schedule_days_label: "ရက်များ",
    schedule_time_label: "နေ့အချိန်",
    duration_label: "ဘယ်လောက်ကြာ",
    section_kids: "ကလေးတွေရဲ့ အသက်အရွယ်တွေ",
    kids_hint: "သင့်အကူအညီပေးသူနှင့်အတူ လုပ်ဆောင်မည့် အသက်အရွယ်အုပ်စုအားလုံးကို ရွေးချယ်ပါ။",
    job_label: "အလုပ်အကြောင်း ပြောပြပါ (ရွေးချယ်နိုင်သည်)",
    job_label_multi: "အလုပ်အကိုင်များအကြောင်း ကျွန်ုပ်တို့အား ပြောပြပါ (ရွေးချယ်နိုင်သည်)",
    job_ph: "ဥပမာ - ကျွန်မတို့ရဲ့ ၂ နှစ်အရွယ်ကလေးအတွက် တစ်ပတ်ကို ၃ ရက် ထိန်းပေးမယ့်သူ လိုအပ်ပါတယ်။ အခြေခံအင်္ဂလိပ်စကားပြောတတ်ရမယ်။",
    job_hint: "ဖုန်းနံပါတ်များနှင့် အီးမေးလ်များကို လျှို့ဝှက်ရေးအတွက် အလိုအလျောက် ဝှက်ထားပါမည်။",
    job_multi_hint: "သင်သည် အကူအညီတစ်မျိုးထက်ပို၍ ရှာဖွေနေပါသည် - အကူအညီပေးသူများသည် မည်သည့်အခန်းကဏ္ဍနှင့် ကိုက်ညီသည်ကို ချက်ချင်းသိရှိနိုင်စေရန် အလုပ်တစ်ခုစီကို သီးခြားဖော်ပြပါ။",
    photo_label: "ပရိုဖိုင်ဓာတ်ပုံ (ရွေးချယ်နိုင်သည်)",
    photo_hint: "အကူအညီပေးသူများသည် ၎င်းတို့မည်သူ့အတွက် အလုပ်လုပ်ပေးနေသည်ကို မြင်နိုင်သည့်အခါ တုံ့ပြန်ရန် ပိုများပါသည်။",
    photo_selected: "ဓာတ်ပုံ ရွေးချယ်ပြီးပါပြီ။",
    photo_size_err: "ဓာတ်ပုံသည် 5 MB ထက် သေးငယ်ရမည်။",
    submit: "အခမဲ့အကောင့်တစ်ခု ဖန်တီးပါ",
    submitting: "အကောင့်ဖန်တီးနေသည်...",
    error_duplicate: "ဤအီးမေးလ်ပါ အကောင့်တစ်ခု ရှိပြီးသားဖြစ်သည်။ ၎င်းအစား အကောင့်ဝင်ကြည့်ပါ။",
    error_email_undeliverable: "ထိုအီးမေးလ်လိပ်စာသည် စာများကို လက်ခံ၍မရသောကြောင့် သင့်အတည်ပြုချက်လင့်ခ်ကို ဘယ်တော့မှ မရောက်ပါ။ စာလုံးပေါင်းကို စစ်ဆေးပါ။",
    error_invalid: "လိုအပ်သောအကွက်အားလုံးကို ဖြည့်ပါ။",
    error_generic: "တစ်စုံတစ်ခု မှားယွင်းနေပါသည်။ ထပ်ကြိုးစားပါ။",
    error_captcha: "\"ကျွန်တော်/ကျွန်မက လူသားပါ\" ဆိုတာကို ဖြည့်စွက်ပြီး ထပ်ကြိုးစားပါ။",
    error_name_not_allowed: "ကျေးဇူးပြု၍ သင့်ကိုယ်ပိုင်အမည်ဖြင့် မှတ်ပုံတင်ပါ။ \"Support\" သို့မဟုတ် \"Admin\" ကဲ့သို့သော စကားလုံးများနှင့် ThaiHelper အမည်ကို မည်သူမျှ ကျွန်ုပ်တို့ကိုယ်စား အကူအညီပေးသူများထံ စာရေးဟန်ဆောင်ခြင်းမပြုစေရန် သီးသန့်ထားရှိပါသည်။",
    error_looking_for_required: "သင်ရှာဖွေနေသော အကူအညီအမျိုးအစား အနည်းဆုံး တစ်ခုကို ရွေးချယ်ပါ - ကလေးထိန်း၊ အိမ်အကူ၊ စားဖိုမှူး စသည်တို့။ အကူအညီပေးသူများသည် ၎င်းမပါဘဲ သင့်အား ရှာဖွေနိုင်မည်မဟုတ်ပါ။",
    error_job_text_required: "အောက်ဖော်ပြပါ အလုပ်တစ်ခုစီကို စာကြောင်းတစ်ကြောင်း သို့မဟုတ် နှစ်ကြောင်းဖြင့် ဖော်ပြပါ။ အကူအညီပေးသူများသည် ဤစာသားမှ ပြန်ကြားရန် ဆုံးဖြတ်ကြသည် - ၎င်းမပါသော စာရင်းတစ်ခုသည် အဖြေမရှိသလောက်ပင်။",
    error_phone_required: "အထက်ဖော်ပြပါ သင့်မိုဘိုင်းနံပါတ်ကို အတည်ပြုပါ။ ကျွန်ုပ်တို့သည် ကုဒ်တစ်ခုကို SMS ဖြင့် ပေးပို့ပါသည်။ ၎င်းမပါဘဲ အကောင့်တစ်ခု ဖန်တီး၍မရပါ။",
    error_phone_in_use: "အဲဒီနံပါတ်က တခြား ThaiHelper အကောင့်မှာ ရှိပြီးသားပါ။ အဲဒီအကောင့်ကို ဝင်ပါ ဒါမှမဟုတ် တခြားနံပါတ်နဲ့ မှတ်ပုံတင်ပါ။",
    error_phone_blocked: "ထိုနံပါတ်ကို မှတ်ပုံတင်ရန် အသုံးပြု၍မရပါ။ အမှားတစ်ခုဟု သင်ထင်ပါက support@thaihelper.app သို့ စာရေးပါ။",
    error_area_address: "သင့်အိမ်လိပ်စာအပြည့်အစုံကို မဟုတ်ဘဲ ယေဘုယျဧရိယာ သို့မဟုတ် ရပ်ကွက် (ဥပမာ \"Sukhumvit\") ကို ရိုက်ထည့်ပါ။ အကူအညီပေးသူနှင့် ဆက်သွယ်ပြီးသည်နှင့် သင့်လိပ်စာအတိအကျကို သီးသန့်မျှဝေနိုင်ပါသည်။",
    have_account: "အကောင့်တစ်ခု ရှိပြီးသားလား။",
    login_link: "လော့ဂ်အင်",
    agency_optin_label: "ဒီမှာ ဘယ်သူမှ မတွေ့ရင် အေဂျင်စီတွေကို အကြံပြုနိုင်ပါတယ်",
    agency_optin_hint: "နှစ်ပတ်သုံးပတ်အတွင်း ရှာဖွေနေသေးပါက သင့်ဒေသတွင် အလုပ်လုပ်သော အေဂျင်စီများနှင့် ၎င်းတို့ ကောက်ခံသည့် ပမာဏကို အီးမေးလ်တစ်စောင် ပို့ပေးပါမည်။ စာရင်းသွင်းမှု ရပ်ဆိုင်းရန် လင့်ခ်ပါသည့် အီးမေးလ်တစ်စောင်။ မည်သည့်အေဂျင်စီကိုမျှ သင့်အသေးစိတ်အချက်အလက်များကို မပေးပါ။",
    terms_notice: "အကောင့်တစ်ခုဖန်တီးခြင်းဖြင့် သင်သည် ကျွန်ုပ်တို့၏",
    terms_link: "ဝန်ဆောင်မှုစည်းကမ်းချက်များ",
    privacy_link: "ကိုယ်ရေးအချက်အလက်မူဝါဒ",
    success_h1: "ThaiHelper မှ ကြိုဆိုပါတယ်။",
    success_p: "သင့်အကောင့် အဆင်သင့်ဖြစ်ပါပြီ။ သင့်ရည်ညွှန်းနံပါတ်မှာ-",
    success_hint: "ဒါကို သိမ်းဆည်းထားပါ — သင်ဝင်ရောက်ရန် လိုအပ်ပါလိမ့်မည်။ ကျွန်ုပ်တို့သည် ၎င်းကို သင့်အီးမေးလ်သို့လည်း ပေးပို့ပြီးပါပြီ။",
    success_verify: "✉️ သင့်အကောင့်ကို အသက်သွင်းရန် သင့်အီးမေးလ်ကို စစ်ဆေးပြီး အတည်ပြုချက်လင့်ခ်ကို နှိပ်ပါ။",
    success_cta: "အကူအညီပေးသူများကို ကြည့်ရှုပါ →",
  },
};

export default function EmployerRegisterPage() {
  const router = useRouter();
  const { lang, setLang: changeLang } = useLang();

  // Form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [emailSuggestion, setEmailSuggestion] = useState('');
  // The address the typo warning was last shown for — submitting the same
  // address again means the person stands by it and the signup proceeds.
  const [emailTypoAcked, setEmailTypoAcked] = useState('');
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');           // the "Other" line
  const [areaSlugs, setAreaSlugs] = useState(''); // the clicked area
  const [lookingFor, setLookingFor] = useState([]);
  const [neededSkills, setNeededSkills] = useState([]);
  const [scheduleDays, setScheduleDays] = useState([]);
  const [scheduleTime, setScheduleTime] = useState([]);
  const [duration, setDuration] = useState('');
  const [childAgeGroups, setChildAgeGroups] = useState([]);
  const [arrangementPreference, setArrangementPreference] = useState('');
  const [startTiming, setStartTiming] = useState('');
  const [preferredAgeRange, setPreferredAgeRange] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  // "If I don't find anyone here, you may suggest agencies" — off unless ticked.
  const [agencyReferralOptIn, setAgencyReferralOptIn] = useState(false);
  // Per-category job texts ({ nanny: "…" }) — used instead of the single
  // jobDescription as soon as at least one category is selected, so a
  // family hiring e.g. a babysitter AND a housekeeper describes each job.
  const [jobDetails, setJobDetails] = useState({});
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successRef, setSuccessRef] = useState(null);
  const [turnstileToken, setTurnstileToken] = useState('');
  const handleTurnstileToken = useCallback((token) => setTurnstileToken(token), []);
  // A Turnstile token is single-use and this form spends two: one on the SMS
  // request, one on the submit. Bumping this makes the widget solve again.
  const [turnstileReset, setTurnstileReset] = useState(0);
  const spendTurnstileToken = useCallback(() => {
    setTurnstileToken('');
    setTurnstileReset((n) => n + 1);
  }, []);

  // Proof that the number was verified, from /api/phone/signup-verify-otp.
  // No proof, no account — see lib/access.js signupNeedsPhone().
  const [phoneToken, setPhoneToken] = useState('');
  const [phoneInvalid, setPhoneInvalid] = useState(false);
  // Categories whose job text is missing or too short, so the boxes can be
  // marked individually instead of one error for the whole section.
  const [jobTextMissing, setJobTextMissing] = useState([]);

  // Section guide ("steps"). The form stays single-page — these are a scroll
  // progress indicator, not gated wizard steps, so there's no per-step
  // validation. The observer just highlights whichever section is in view.
  const aboutRef = useRef(null);
  const needsRef = useRef(null);
  const jobRef   = useRef(null);
  const [activeStep, setActiveStep] = useState(1);

  useEffect(() => {
    if (successRef) return;
    const els = [aboutRef.current, needsRef.current, jobRef.current].filter(Boolean);
    if (!els.length) return;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActiveStep(Number(e.target.dataset.step));
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [successRef]);

  const scrollToStep = (ref) =>
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const t = T[lang] || T.en;

  const toggleCategory = (value) => {
    setLookingFor(prev => {
      const next = prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value];
      // Drop skills that no longer belong to any selected category. Otherwise
      // unticking "nanny" would leave "infant_care" in the saved profile,
      // hidden from the chip UI.
      const allowed = new Set(next.flatMap(c => (SKILLS_BY_CATEGORY[c] || []).map(s => s.value)));
      setNeededSkills(curr => curr.filter(s => allowed.has(s)));
      // Same for per-category job texts — a deselected category's textarea
      // disappears, so its text must not be submitted invisibly.
      setJobDetails(curr => Object.fromEntries(
        Object.entries(curr).filter(([cat]) => next.includes(cat))
      ));
      return next;
    });
  };

  const toggleInList = (setter) => (value) => {
    setter(prev => prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value]);
  };
  const toggleSkill      = toggleInList(setNeededSkills);
  const toggleDay        = toggleInList(setScheduleDays);
  const toggleTime       = toggleInList(setScheduleTime);
  const toggleChildAge   = toggleInList(setChildAgeGroups);

  // Skills shown — union of every selected category's skills, deduped on slug.
  const skillOptions = (() => {
    const seen = new Set();
    const out = [];
    for (const cat of lookingFor) {
      for (const s of (SKILLS_BY_CATEGORY[cat] || [])) {
        if (!seen.has(s.value)) { seen.add(s.value); out.push(s); }
      }
    }
    return out;
  })();

  // Childcare-related categories drive the "Children's ages" section.
  const showChildAges = lookingFor.some(c => c === 'nanny' || c === 'tutor');

  const handlePhoto = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert(t.photo_size_err);
      e.target.value = '';
      return;
    }
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setPhotoPreview(ev.target.result);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!firstName.trim() || !lastName.trim() || !email.trim() || !city) {
      setError(t.error_invalid);
      return;
    }

    // Caught here as well as on the server, so the family sees which chip is
    // missing instead of a round-trip and a red box.
    if (lookingFor.length === 0) {
      setError(t.error_looking_for_required);
      return;
    }

    // Mirrors missingJobTexts() on the server, so the family sees which box is
    // empty instead of a round-trip and one red line for the whole section.
    const missing = lookingFor.filter(
      (cat) => (jobDetails[cat] || '').trim().length < JOB_TEXT_MIN_LENGTH
    );
    setJobTextMissing(missing);
    if (missing.length) {
      setError(t.error_job_text_required);
      return;
    }

    if (!phoneToken) {
      setPhoneInvalid(true);
      setError(t.error_phone_required);
      return;
    }

    // Warn once on a confident email typo (e.g. gmail.co, hotmail.con). The
    // yellow "Did you mean ..." hint is already shown on blur; this stops the
    // first submit, but pressing again with the same address lets it through
    // — the detector only guesses, and nobody may be locked out by a guess.
    const typoFix = suggestEmail(email);
    if (typoFix && emailTypoAcked !== email.trim().toLowerCase()) {
      setEmailSuggestion(typoFix);
      setEmailTypoAcked(email.trim().toLowerCase());
      setError(t.email_typo_block);
      return;
    }

    setSubmitting(true);
    try {
      const result = await employerSignup({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        city,
        area_slugs: areaSlugs,
        area_other: area.trim(),
        lookingFor,
        neededSkills,
        scheduleDays,
        scheduleTime,
        duration: duration || null,
        childAgeGroups: showChildAges ? childAgeGroups : [],
        arrangementPreference: arrangementPreference || null,
        startTiming: startTiming || null,
        preferredAgeRange: preferredAgeRange || null,
        jobDescription: jobDescription.trim(),
        jobDetails,
        agencyReferralOptIn,
        turnstileToken,
        phoneToken,
      });

      if (!result.success) {
        const errorMap = {
          duplicate_email: t.error_duplicate,
          // See lib/email-domain.js: a bounce here is permanent.
          email_undeliverable: t.error_email_undeliverable,
          invalid_email: t.error_email_undeliverable,
          invalid_input: t.error_invalid,
          area_full_address: t.error_area_address,
          captcha: t.error_captcha,
          name_not_allowed: t.error_name_not_allowed,
          looking_for_required: t.error_looking_for_required,
          job_text_required: t.error_job_text_required,
          phone_not_verified: t.error_phone_required,
          phone_in_use: t.error_phone_in_use,
          phone_blocked: t.error_phone_blocked,
        };
        setError(errorMap[result.error] || t.error_generic);
        return;
      }

      // Upload photo (non-fatal — account is created regardless)
      if (photoFile) {
        try {
          await uploadEmployerPhoto(photoFile);
        } catch (photoErr) {
          console.warn('Employer photo upload failed (non-fatal):', photoErr);
        }
      }

      setSuccessRef(result.ref);
      gaEvent({ ...EVENTS.EMPLOYER_SIGNUP, label: 'employer' });
      fbTrack('Lead', { content_name: 'employer_waitlist' });
    } catch {
      setError(t.error_generic);
    } finally {
      setSubmitting(false);
    }
  };

  // ─── SUCCESS VIEW ────────────────────────────────────────────────────
  if (successRef) {
    return (
      <>
        <Head>
          <title>{t.success_h1}</title>
          <meta name="description" content="Your ThaiHelper family account has been created." />
          {/* Transient post-submit state on /employer-register — keep it out
              of the index so it never competes with the real form page. */}
          <meta name="robots" content="noindex, nofollow" />
        </Head>
        <div className="register-body">
          <nav className="register-nav">
            <BrandWordmark />
          </nav>
          <div className="register-container">
            <div className="card" style={{ padding: '48px 40px', maxWidth: '520px', width: '100%', textAlign: 'center' }}>
              <div style={{
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                width: '72px', height: '72px', borderRadius: '50%',
                background: '#e6f5f3', color: '#006a62', marginBottom: '24px',
              }}>
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <h1 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '12px', color: 'var(--gray-900)' }}>
                {t.success_h1}
              </h1>
              <p style={{ fontSize: '16px', color: 'var(--gray-500)', marginBottom: '24px' }}>
                {t.success_p}
              </p>
              <div style={{
                background: '#f0f2f5', borderRadius: '12px', padding: '20px',
                marginBottom: '16px',
                fontFamily: 'monospace', fontSize: '24px', fontWeight: 700,
                letterSpacing: '2px', color: '#001b3d',
              }}>
                {successRef}
              </div>
              <p style={{ fontSize: '14px', color: 'var(--gray-400)', marginBottom: '16px' }}>
                {t.success_hint}
              </p>
              <div style={{
                background: '#fef3c7', border: '1px solid #f59e0b',
                borderRadius: '10px', padding: '12px 16px',
                marginBottom: '28px', fontSize: '14px', color: '#92400e',
                lineHeight: 1.5, textAlign: 'left',
              }}>
                {t.success_verify}
              </div>
              <Link href="/helpers" className="btn-next" style={{ display: 'inline-block', textDecoration: 'none' }}>
                {t.success_cta}
              </Link>
            </div>
          </div>
        </div>
      </>
    );
  }

  // ─── FORM VIEW ───────────────────────────────────────────────────────
  return (
    <>
      <SEOHead
        title={t.page_title}
        description="Create a free employer account on ThaiHelper to find nannies, housekeepers, chefs, drivers and more — directly, no middleman."
        path="/employer-register"
        lang={lang}
        jsonLd={getBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'For Families', path: '/employers' },
          { name: 'Register', path: '/employer-register' },
        ])}
      />

      <div className="register-body">
        <nav className="register-nav">
          <BrandWordmark />
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <LangSwitcher value={lang} onChange={changeLang} languages={['en', 'th']} />
            <MobileMenu
              items={[
                { href: '/',                    label: lang === 'th' ? 'หน้าแรก' : lang === 'my' ? "ပင်မစာမျက်နှာ" : 'Home' },
                { href: '/employers',           label: lang === 'th' ? 'สำหรับครอบครัว' : lang === 'my' ? "မိသားစုများအတွက်" : 'For Families' },
                { href: '/helpers',             label: lang === 'th' ? 'ดูผู้ช่วย' : lang === 'my' ? "အကူအညီပေးသူများကို ကြည့်ရှုပါ" : 'Browse Helpers' },
                { href: '/work-permit-wizard',  label: lang === 'th' ? 'ตัวช่วยใบอนุญาตทำงาน' : lang === 'my' ? "အလုပ်လုပ်ခွင့်ပါမစ် ဝီဇတ်" : 'Work Permit Wizard' },
                { href: '/directory',           label: lang === 'th' ? 'รายชื่อผู้เชี่ยวชาญ' : lang === 'my' ? "ကျွမ်းကျင်သူလမ်းညွှန်" : 'Expert Directory' },
                { href: '/about',               label: lang === 'th' ? 'เกี่ยวกับเรา' : lang === 'my' ? "အကြောင်း" : 'About' },
                { href: '/faq',                 label: lang === 'th' ? 'คำถามที่พบบ่อย' : lang === 'my' ? "အမြဲမေးလေ့ရှိသောမေးခွန်းများ" : 'FAQ' },
                { href: '/blog',                label: lang === 'th' ? 'บล็อก' : lang === 'my' ? "ဘလော့ဂ်" : 'Blog' },
              ]}
              secondaryCta={{ href: '/login', label: lang === 'th' ? 'เข้าสู่ระบบ' : lang === 'my' ? "လော့ဂ်အင်" : 'Login' }}
            />
          </div>
        </nav>

        {/* HERO */}
        <div style={{ background: 'linear-gradient(180deg, #FFF4E5 0%, #FFFAF0 100%)', padding: '40px 16px 30px', textAlign: 'center' }}>
          <h1 style={{ fontSize: 'clamp(28px, 4.5vw, 40px)', fontWeight: 800, color: 'var(--navy)', margin: 0, fontFamily: "'Plus Jakarta Sans', sans-serif", letterSpacing: '-0.5px' }}>
            {t.h1}
          </h1>
          <p style={{ fontSize: '16px', color: '#8a7355', maxWidth: '560px', margin: '10px auto 0', lineHeight: 1.5 }}>
            {t.sub}
          </p>
        </div>

        {/* Wrong-page guard — high-contrast and ALWAYS bilingual. Most
            mis-registrations are Thai job seekers, and localeDetection is
            off (next.config) so they usually see the English page — showing
            Thai here too catches them regardless of the active locale.
            Thai font is set inline because body.lang-th only applies when
            the whole page is in Thai mode. */}
        <div style={{ padding: 'clamp(10px, 3vw, 16px) 16px 0' }}>
          <div style={{
            maxWidth: '640px', margin: '0 auto', background: '#ffffff',
            border: '2px solid #006a62', borderRadius: '16px',
            padding: 'clamp(10px, 3vw, 16px) clamp(12px, 3.5vw, 18px)',
            boxShadow: '0 6px 20px rgba(0,106,98,0.15)', display: 'flex',
            alignItems: 'center', gap: 'clamp(8px, 2.5vw, 14px)', flexWrap: 'wrap',
          }}>
            <div style={{ fontSize: 'clamp(20px, 5vw, 30px)', lineHeight: 1, flexShrink: 0 }}>🙋</div>
            <div style={{ flex: 1, minWidth: 'clamp(160px, 42vw, 230px)' }}>
              <div style={{ fontWeight: 800, color: 'var(--navy)', fontSize: 'clamp(13px, 3.2vw, 15px)', lineHeight: 1.35 }}>
                Want to work as a nanny, maid, driver or caregiver? This page is for families &amp; individuals who need help and want to <u>post a job</u> — it is not a job application.
              </div>
              <div style={{ fontFamily: "var(--font-thai), 'Sarabun', sans-serif", fontWeight: 700, color: '#006a62', fontSize: 'clamp(13px, 3.2vw, 15px)', lineHeight: 1.5, marginTop: '6px' }}>
                ต้องการทำงานเป็นพี่เลี้ยง แม่บ้าน คนขับรถ หรือผู้ดูแลใช่ไหม? หน้านี้สำหรับครอบครัวและบุคคลที่ต้องการความช่วยเหลือและต้องการลงประกาศหาผู้ช่วย — ไม่ใช่หน้าสำหรับสมัครงาน
              </div>
            </div>
            <Link href="/register" style={{
              background: '#006a62', color: '#fff', fontWeight: 700, fontSize: 'clamp(12px, 3vw, 14px)',
              padding: 'clamp(8px, 2vw, 12px) clamp(12px, 3vw, 20px)', borderRadius: '12px', textDecoration: 'none',
              whiteSpace: 'nowrap', textAlign: 'center', flexShrink: 0, lineHeight: 1.4,
            }}>
              Find work →<br />
              <span style={{ fontFamily: "var(--font-thai), 'Sarabun', sans-serif", fontSize: 'clamp(11px, 2.6vw, 13px)', fontWeight: 600, opacity: 0.95 }}>หางาน · เป็นผู้ช่วย</span>
            </Link>
          </div>
        </div>

        {/* PROGRESS — section guide (single-page form, scroll-spy only) */}
        <div style={{ position: 'sticky', top: 0, zIndex: 20, background: 'rgba(255,255,255,0.94)', backdropFilter: 'blur(6px)', borderBottom: '1px solid var(--gray-100)' }}>
          <div style={{ maxWidth: '560px', margin: '0 auto', padding: '14px 16px', display: 'flex', alignItems: 'center' }}>
            {[
              { n: 1, label: t.step_about, ref: aboutRef },
              { n: 2, label: t.step_needs, ref: needsRef },
              { n: 3, label: t.step_job,   ref: jobRef },
            ].map((s, i, arr) => {
              const active = activeStep === s.n;
              const done = activeStep > s.n;
              return (
                <div key={s.n} style={{ display: 'flex', alignItems: 'center', flex: i < arr.length - 1 ? 1 : '0 0 auto' }}>
                  <button
                    type="button"
                    onClick={() => scrollToStep(s.ref)}
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                  >
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      width: '28px', height: '28px', borderRadius: '50%', flexShrink: 0,
                      fontSize: '13px', fontWeight: 700, transition: 'all 0.2s',
                      background: active ? '#001b3d' : done ? '#F4A261' : 'var(--gray-100, #f0f2f5)',
                      color: active || done ? '#fff' : 'var(--gray-400, #9ca3af)',
                    }}>
                      {done ? '✓' : s.n}
                    </span>
                    <span className="hidden sm:inline" style={{
                      fontSize: '14px', fontWeight: active ? 700 : 500, whiteSpace: 'nowrap',
                      color: active ? '#001b3d' : 'var(--gray-400, #9ca3af)',
                    }}>
                      {s.label}
                    </span>
                  </button>
                  {i < arr.length - 1 && (
                    <span style={{ flex: 1, height: '2px', margin: '0 10px', borderRadius: '2px', background: done ? '#F4A261' : 'var(--gray-200, #e5e7eb)' }} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="register-container">
          <div className="card" style={{ padding: '40px', maxWidth: '640px', width: '100%' }}>
            {/* Promo Banner */}
            {error && (
              <div style={{
                background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '12px',
                padding: '14px 18px', marginBottom: '20px', color: '#dc2626', fontSize: '15px',
              }}>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div ref={aboutRef} data-step="1" style={{ scrollMarginTop: '76px' }} />
              {/* Section: About You */}
              <SectionTitle>{t.section_about}</SectionTitle>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div className="field">
                  <label htmlFor="f-firstname">{t.fname_label}</label>
                  <input id="f-firstname" type="text" value={firstName} onChange={e => setFirstName(e.target.value)} placeholder={t.fname_ph} required />
                </div>
                <div className="field">
                  <label htmlFor="f-lastname">{t.lname_label}</label>
                  <input id="f-lastname" type="text" value={lastName} onChange={e => setLastName(e.target.value)} placeholder={t.lname_ph} required />
                </div>
              </div>

              <div className="field">
                <label htmlFor="f-email">{t.email_label}</label>
                <input id="f-email" type="email" value={email}
                  onChange={e => { setEmail(e.target.value); setEmailSuggestion(''); }}
                  onBlur={() => setEmailSuggestion(suggestEmail(email) || '')}
                  placeholder={t.email_ph} required />
                {emailSuggestion && (
                  <div style={{
                    marginTop: 6, fontSize: '0.9rem',
                    background: '#fffbeb', border: '1px solid #fde68a',
                    color: '#92400e', borderRadius: 8, padding: '8px 12px',
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8,
                  }}>
                    <span>{t.email_typo} <strong>{emailSuggestion}</strong>?</span>
                    <button type="button"
                      onClick={() => { setEmail(emailSuggestion); setEmailSuggestion(''); }}
                      style={{
                        background: '#f59e0b', color: 'white', border: 'none',
                        padding: '4px 10px', borderRadius: 6, fontSize: '0.85rem',
                        fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap',
                      }}>
                      {t.email_typo_use}
                    </button>
                  </div>
                )}
                <p style={{ fontSize: '13px', color: 'var(--gray-400)', marginTop: '4px' }}>{t.email_hint}</p>
              </div>

              {/* Verified before the account exists — the free-text phone
                  field this replaced was never checked, and 9 of the 46
                  families who registered in the fortnight before 2026-10-02
                  left it empty. */}
              <SignupPhoneVerification
                lang={lang}
                onVerified={(token) => { setPhoneToken(token || ''); if (token) setPhoneInvalid(false); }}
                turnstileToken={turnstileToken}
                onSpendToken={spendTurnstileToken}
                invalid={phoneInvalid}
              />

              {/* Photo upload */}
              <div className="field">
                <label>{t.photo_label}</label>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    padding: '16px',
                    borderRadius: '12px',
                    border: `1.5px dashed ${photoPreview ? '#006a62' : 'var(--gray-200, #e5e7eb)'}`,
                    background: photoPreview ? '#f0faf9' : 'var(--gray-50, #f9fafb)',
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                  }}
                >
                  {photoPreview ? (
                    <img
                      src={photoPreview}
                      alt="Preview"
                      style={{ width: 56, height: 56, borderRadius: '50%', objectFit: 'cover', border: '2px solid #006a62' }}
                    />
                  ) : (
                    <div style={{
                      width: 56, height: 56, borderRadius: '50%', background: 'var(--gray-100, #f3f4f6)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', flexShrink: 0,
                    }}>
                      📷
                    </div>
                  )}
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: photoPreview ? '#006a62' : 'var(--gray-600)' }}>
                      {photoPreview ? t.photo_selected : t.photo_label}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--gray-400)', lineHeight: 1.4, marginTop: '2px' }}>
                      {t.photo_hint}
                    </div>
                  </div>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhoto}
                    style={{ display: 'none' }}
                  />
                </label>
              </div>

              <div ref={needsRef} data-step="2" style={{ scrollMarginTop: '76px' }} />
              {/* Section: Location */}
              <SectionTitle>{t.section_location}</SectionTitle>

              <div className="field">
                <label htmlFor="f-city">{t.city_label}</label>
                <select id="f-city" value={city} onChange={e => { setCity(e.target.value); setAreaSlugs(''); setArea(''); }} required>
                  <option value="">{t.city_ph}</option>
                  {CITY_OPTIONS.map(c => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </select>
              </div>

              {/* Where in the city the family lives — one click from the
                  list (lib/constants/areas.js), or "Other" to type it. Shown
                  once a city is chosen, because the list depends on it. */}
              {city && (
                <div className="field">
                  <label htmlFor="f-area">{t.area_label}</label>
                  <AreaPicker
                    id="f-area"
                    city={city}
                    cityLabel={formatCity(city)}
                    slugs={areaSlugs}
                    other={area}
                    lang={lang}
                    max={1}
                    accent="#b8641a"
                    anywhereLabel={lang === 'th' ? 'ไม่ระบุ' : lang === 'my' ? "မသတ်မှတ်ထားပါ" : 'Not specified'}
                    onChange={({ slugs, other }) => { setAreaSlugs(slugs); setArea(other); }}
                  />
                </div>
              )}

              {/* Section: Looking For (chip multi-select) */}
              <SectionTitle>{t.section_needs}</SectionTitle>
              <p style={{ fontSize: '14px', color: 'var(--gray-400)', marginTop: '-12px', marginBottom: '12px' }}>
                {t.needs_hint}
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '20px' }}>
                {LOOKING_FOR_OPTIONS.map(opt => {
                  const selected = lookingFor.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => toggleCategory(opt.value)}
                      style={{
                        padding: '10px 16px',
                        borderRadius: '999px',
                        border: `1.5px solid ${selected ? '#006a62' : 'var(--gray-200, #e5e7eb)'}`,
                        background: selected ? '#e6f5f3' : 'white',
                        color: selected ? '#006a62' : 'var(--gray-600, #4b5563)',
                        fontSize: '14px',
                        fontWeight: selected ? 600 : 500,
                        cursor: 'pointer',
                        transition: 'all 0.15s',
                      }}
                    >
                      {opt[lang] || opt.en}
                    </button>
                  );
                })}
              </div>

              {/* Section: Specific tasks — drawn from selected categories */}
              {skillOptions.length > 0 && (
                <>
                  <SectionTitle>{t.section_tasks}</SectionTitle>
                  <p style={{ fontSize: '14px', color: 'var(--gray-400)', marginTop: '-12px', marginBottom: '12px' }}>
                    {t.tasks_hint}
                  </p>
                  <div style={{ marginBottom: '20px' }}>
                    <ChipGroup
                      options={skillOptions}
                      selected={neededSkills}
                      onToggle={toggleSkill}
                      lang={lang}
                    />
                  </div>
                </>
              )}

              {/* Section: Children's ages — only when childcare is selected */}
              {showChildAges && (
                <>
                  <SectionTitle>{t.section_kids}</SectionTitle>
                  <p style={{ fontSize: '14px', color: 'var(--gray-400)', marginTop: '-12px', marginBottom: '12px' }}>
                    {t.kids_hint}
                  </p>
                  <div style={{ marginBottom: '20px' }}>
                    <ChipGroup
                      options={CHILD_AGE_GROUPS}
                      selected={childAgeGroups}
                      onToggle={toggleChildAge}
                      lang={lang}
                    />
                  </div>
                </>
              )}

              {/* Section: Schedule — days, time of day, duration */}
              <SectionTitle>{t.section_schedule}</SectionTitle>

              <div className="field">
                <label>{t.schedule_days_label}</label>
                <ChipGroup
                  options={SCHEDULE_DAYS}
                  selected={scheduleDays}
                  onToggle={toggleDay}
                  lang={lang}
                />
              </div>

              <div className="field">
                <label>{t.schedule_time_label}</label>
                <ChipGroup
                  options={SCHEDULE_TIMES}
                  selected={scheduleTime}
                  onToggle={toggleTime}
                  lang={lang}
                />
              </div>

              <div className="field">
                <label>{t.duration_label}</label>
                <ChipGroup
                  options={DURATIONS}
                  selected={duration}
                  onToggle={(v) => setDuration(prev => prev === v ? '' : v)}
                  lang={lang}
                  single
                />
              </div>

              {/* Section: Preferences (arrangement + age) */}
              <SectionTitle>{t.section_preferences}</SectionTitle>

              <div className="field">
                <label>{t.arrangement_label}</label>
                <p style={{ fontSize: '13px', color: 'var(--gray-400)', marginTop: '-4px', marginBottom: '10px' }}>
                  {t.arrangement_hint}
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px' }}>
                  {[
                    { value: 'live_in',  label: t.arr_live_in,  desc: t.arr_live_in_desc },
                    { value: 'live_out', label: t.arr_live_out, desc: t.arr_live_out_desc },
                    { value: 'either',   label: t.arr_either,   desc: t.arr_either_desc },
                  ].map(opt => {
                    const selected = arrangementPreference === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setArrangementPreference(opt.value)}
                        style={{
                          padding: '14px 12px',
                          borderRadius: '12px',
                          border: `1.5px solid ${selected ? '#001b3d' : 'var(--gray-200, #e5e7eb)'}`,
                          background: selected ? '#eef1f6' : 'white',
                          color: selected ? '#001b3d' : 'var(--gray-600, #4b5563)',
                          cursor: 'pointer',
                          textAlign: 'left',
                          transition: 'all 0.15s',
                        }}
                      >
                        <div style={{ fontSize: '15px', fontWeight: selected ? 700 : 600, marginBottom: '2px' }}>
                          {opt.label}
                        </div>
                        <div style={{ fontSize: '12px', color: selected ? '#001b3d' : 'var(--gray-400)', lineHeight: 1.3 }}>
                          {opt.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="field">
                <label>{t.start_timing_label}</label>
                <p style={{ fontSize: '13px', color: 'var(--gray-400)', marginTop: '-4px', marginBottom: '10px' }}>
                  {t.start_timing_hint}
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px' }}>
                  {[
                    { value: 'immediate',       label: t.start_immediate },
                    { value: 'within_2_weeks',  label: t.start_within_2_weeks },
                    { value: 'within_1_month',  label: t.start_within_1_month },
                    { value: 'flexible',        label: t.start_flexible },
                  ].map(opt => {
                    const selected = startTiming === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setStartTiming(prev => prev === opt.value ? '' : opt.value)}
                        style={{
                          padding: '14px 12px',
                          borderRadius: '12px',
                          border: `1.5px solid ${selected ? '#001b3d' : 'var(--gray-200, #e5e7eb)'}`,
                          background: selected ? '#eef1f6' : 'white',
                          color: selected ? '#001b3d' : 'var(--gray-600, #4b5563)',
                          cursor: 'pointer',
                          textAlign: 'left',
                          transition: 'all 0.15s',
                        }}
                      >
                        <div style={{ fontSize: '15px', fontWeight: selected ? 700 : 600 }}>
                          {opt.label}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="field">
                <label htmlFor="f-preferredagerange">{t.age_pref_label}</label>
                <select id="f-preferredagerange" value={preferredAgeRange} onChange={e => setPreferredAgeRange(e.target.value)}>
                  <option value="">{t.age_any}</option>
                  <option value="20-30">{t.age_20_30}</option>
                  <option value="30-40">{t.age_30_40}</option>
                  <option value="40-50">{t.age_40_50}</option>
                  <option value="50+">{t.age_50_plus}</option>
                </select>
              </div>

              <div ref={jobRef} data-step="3" style={{ scrollMarginTop: '76px' }} />
              {/* One description box per selected category, each with an
                  example placeholder showing what detail helps helpers
                  decide. Falls back to the single generic textarea while
                  no category is selected yet. */}
              {lookingFor.length === 0 ? (
                <div className="field">
                  <label htmlFor="f-jobdescription">{t.job_label}</label>
                  <textarea id="f-jobdescription"
                    value={jobDescription}
                    onChange={e => setJobDescription(e.target.value)}
                    placeholder={t.job_ph}
                    rows={4}
                    style={{ resize: 'vertical' }}
                  />
                  <p style={{ fontSize: '13px', color: 'var(--gray-400)', marginTop: '4px' }}>{t.job_hint}</p>
                </div>
              ) : (
                <div className="field">
                  <label>{lookingFor.length > 1 ? t.job_label_multi : t.job_label}</label>
                  {lookingFor.length > 1 && (
                    <p style={{ fontSize: '13px', color: 'var(--gray-500)', margin: '0 0 12px' }}>
                      {t.job_multi_hint}
                    </p>
                  )}
                  {LOOKING_FOR_OPTIONS.filter(o => lookingFor.includes(o.value)).map(opt => (
                    <div key={opt.value} style={{ marginBottom: '14px' }}>
                      <div style={{ fontSize: '14px', fontWeight: 700, color: '#006a62', marginBottom: '6px' }}>
                        {opt[lang] || opt.en}
                      </div>
                      <textarea
                        value={jobDetails[opt.value] || ''}
                        onChange={e => {
                          const text = e.target.value;
                          setJobDetails(prev => ({ ...prev, [opt.value]: text }));
                          // Clear the mark as soon as this box is long enough,
                          // so the red border answers what they are typing
                          // rather than waiting for another submit.
                          if (text.trim().length >= JOB_TEXT_MIN_LENGTH) {
                            setJobTextMissing(prev => prev.filter(c => c !== opt.value));
                          }
                        }}
                        placeholder={JOB_DESCRIPTION_EXAMPLES[opt.value]?.[lang] || JOB_DESCRIPTION_EXAMPLES[opt.value]?.en || ''}
                        rows={3}
                        style={{
                          resize: 'vertical',
                          minHeight: '80px',
                          borderColor: jobTextMissing.includes(opt.value) ? '#b3261e' : undefined,
                        }}
                      />
                    </div>
                  ))}
                  <p style={{ fontSize: '13px', color: 'var(--gray-400)', marginTop: '4px' }}>{t.job_hint}</p>
                </div>
              )}

              {/* Cloudflare Turnstile CAPTCHA */}
              <Turnstile onToken={handleTurnstileToken} resetSignal={turnstileReset} />

              {/* Last-chance bilingual reminder, right before submit, to catch
                  job seekers who filled in the form by mistake. */}
              <div style={{
                background: '#f0faf8', border: '1px solid #b8e0da', borderRadius: '12px',
                padding: '12px 14px', marginTop: '20px', fontSize: '13.5px', lineHeight: 1.55,
                color: '#0a4a44', textAlign: 'center',
              }}>
                <strong>This account is for posting a job and hiring a helper.</strong>{' '}
                <span style={{ fontFamily: "var(--font-thai), 'Sarabun', sans-serif" }}>
                  บัญชีนี้สำหรับลงประกาศงานและจ้างผู้ช่วย
                </span>
                <br />
                <Link href="/register" style={{ color: '#006a62', fontWeight: 700, textDecoration: 'underline', whiteSpace: 'nowrap' }}>
                  Looking for work instead? · หางาน? →
                </Link>
              </div>


              {/* Agency opt-in. Asked here rather than later because this is
                  the one moment a family is thinking about how they will find
                  someone; an email three weeks in that nobody agreed to is a
                  different thing entirely. Default off, and nothing about the
                  family ever reaches an agency — they click, or they don't.
                  See lib/family-followups.js. */}
              <label style={{
                display: 'flex', gap: '11px', alignItems: 'flex-start',
                marginTop: '20px', padding: '14px 16px',
                background: 'var(--gray-50, #f8faf9)', border: '1px solid var(--gray-100, #eef2f4)',
                borderRadius: '12px', cursor: 'pointer',
              }}>
                <input
                  type="checkbox"
                  checked={agencyReferralOptIn}
                  onChange={e => setAgencyReferralOptIn(e.target.checked)}
                  style={{ width: '18px', height: '18px', marginTop: '2px', flexShrink: 0, accentColor: '#006a62', cursor: 'pointer' }}
                />
                <span>
                  <span style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#1B3A4B', lineHeight: 1.4 }}>
                    {t.agency_optin_label}
                  </span>
                  <span style={{ display: 'block', fontSize: '13px', color: 'var(--gray-500)', lineHeight: 1.5, marginTop: '3px' }}>
                    {t.agency_optin_hint}
                  </span>
                </span>
              </label>

              <button
                type="submit"
                className="btn-next"
                disabled={submitting}
                style={{ width: '100%', marginTop: '16px', background: '#001b3d' }}
              >
                {submitting ? t.submitting : t.submit}
              </button>

              <p style={{ fontSize: '13px', color: 'var(--gray-400)', textAlign: 'center', marginTop: '14px', lineHeight: 1.5 }}>
                {t.terms_notice}{' '}
                <Link href="/terms" style={{ color: 'var(--gray-500)', textDecoration: 'underline' }}>{t.terms_link}</Link>
                {' & '}
                <Link href="/privacy" style={{ color: 'var(--gray-500)', textDecoration: 'underline' }}>{t.privacy_link}</Link>
              </p>
            </form>

            <div style={{ textAlign: 'center', marginTop: '24px', paddingTop: '20px', borderTop: '1px solid var(--gray-100)' }}>
              <p style={{ fontSize: '15px', color: 'var(--gray-500)' }}>
                {t.have_account}{' '}
                <Link href="/login" style={{ color: '#001b3d', fontWeight: 600, textDecoration: 'none' }}>
                  {t.login_link}
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// Small reusable chip set. `selected` is either an array (multi) or a string
// (single-select). When `single` is true the chip group is mutually exclusive.
function ChipGroup({ options, selected, onToggle, lang, single = false }) {
  const isOn = (val) => single ? selected === val : (Array.isArray(selected) && selected.includes(val));
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
      {options.map(opt => {
        const on = isOn(opt.value);
        const label = opt[lang] || opt.en || opt.label;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onToggle(opt.value)}
            style={{
              padding: '8px 14px',
              borderRadius: '999px',
              border: `1.5px solid ${on ? '#006a62' : 'var(--gray-200, #e5e7eb)'}`,
              background: on ? '#e6f5f3' : 'white',
              color: on ? '#006a62' : 'var(--gray-600, #4b5563)',
              fontSize: '13px',
              fontWeight: on ? 600 : 500,
              cursor: 'pointer',
              transition: 'all 0.15s',
            }}
          >
            {on ? '\u2713 ' : ''}{label}
          </button>
        );
      })}
    </div>
  );
}

function SectionTitle({ children }) {
  return (
    <h2 style={{
      fontSize: '13px',
      fontWeight: 600,
      textTransform: 'uppercase',
      letterSpacing: '0.5px',
      color: 'var(--gray-500)',
      marginTop: '28px',
      marginBottom: '14px',
      paddingBottom: '6px',
      borderBottom: '1px solid var(--gray-100, #f0f0f0)',
    }}>
      {children}
    </h2>
  );
}
