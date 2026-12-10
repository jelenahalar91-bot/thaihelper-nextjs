/**
 * Employer Profile + Settings page.
 *
 * Mirrors the helper-side profile page in spirit:
 *  - Header card with photo + name + ref
 *  - "Personal Information" section
 *  - "Where you need help" section (location)
 *  - "What you're looking for" section (preferences + job description)
 *  - "Settings" section (preferred language + logout)
 *
 * Photo upload uses the same flow as helper photos but goes through
 * /api/employer-photo so the employer auth cookie is checked.
 *
 * Auth: redirects to /login on 401.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import Head from 'next/head';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/router';
import { useLang } from './_app';

// Client-only: the cropper touches `window` and is only needed once a
// file is picked. Same modal the helper profile uses.
const PhotoCropModal = dynamic(() => import('@/components/PhotoCropModal'), { ssr: false });
import LangSwitcher from '@/components/LangSwitcher';
import EmployerProfileMenu from '@/components/EmployerProfileMenu';
import PushNotificationToggle from '@/components/PushNotificationToggle';
import PhoneVerificationCard from '@/components/PhoneVerificationCard';
import OutcomeReasonModal, { counterpartiesForOutcome } from '@/components/OutcomeReasonModal';
import { SEARCH_STATUS_VALUES, SEARCH_STATUS_LABELS } from '@/components/EmployerStatusPill';
import { fetchConversations } from '@/lib/api/messages';
import PushNotificationBanner from '@/components/PushNotificationBanner';
import {
  fetchEmployerProfile,
  updateEmployerProfile,
  uploadEmployerPhoto,
} from '@/lib/api/employer-auth-client';
import { CITY_OPTIONS, formatCity } from '@/lib/constants/cities';
import AreaPicker from '@/components/AreaPicker';
import { areaFieldsLatin } from '@/lib/constants/areas';
import { SKILLS_BY_CATEGORY } from '@/lib/constants/categories';
import { SCHEDULE_DAYS, SCHEDULE_TIMES, DURATIONS, CHILD_AGE_GROUPS, JOB_DESCRIPTION_EXAMPLES, JOB_TEXT_MIN_LENGTH } from '@/lib/constants/employer';

const LOOKING_FOR_OPTIONS = [
  { value: 'nanny',       iconKey: 'baby',   en: 'Nanny & Babysitter',    th: 'พี่เลี้ยงเด็ก',
  my: "အိမ်အကူနှင့် ကလေးထိန်း", },
  { value: 'housekeeper', iconKey: 'home',   en: 'Housekeeper & Cleaner', th: 'แม่บ้าน / ทำความสะอาด',
  my: "အိမ်အကူနှင့် သန့်ရှင်းရေးဝန်ထမ်း", },
  { value: 'chef',        iconKey: 'chef',   en: 'Private Chef & Cook',   th: 'พ่อครัว / แม่ครัว',
  my: "ကိုယ်ပိုင်စားဖိုမှူးနှင့်ချက်ပြုတ်သူ", },
  { value: 'driver',      iconKey: 'car',    en: 'Driver & Chauffeur',    th: 'คนขับรถ',
  my: "ယာဉ်မောင်းနှင့် ယာဉ်မောင်း", },
  { value: 'gardener',    iconKey: 'leaf',   en: 'Gardener & Pool Care',  th: 'ดูแลสวน / สระน้ำ',
  my: "ဥယျာဉ်မှူးနှင့် ရေကူးကန် စောင့်ရှောက်မှု", },
  { value: 'elder_care',  iconKey: 'heart',  en: 'Elder Care',            th: 'ดูแลผู้สูงอายุ',
  my: "သက်ကြီးရွယ်အိုစောင့်ရှောက်ရေး", },
  { value: 'tutor',       iconKey: 'book',   en: 'Tutor & Teacher',       th: 'ติวเตอร์',
  my: "ကျူရှင်ဆရာနှင့် ဆရာ/မ", },
  { value: 'petsitter',   iconKey: 'paw',    en: 'Pet Sitter & Dog Walker', th: 'ดูแลสัตว์เลี้ยง / พาสุนัขเดินเล่น',
  my: "အိမ်မွေးတိရစ္ဆာန်ထိန်းနှင့် ခွေးလမ်းလျှောက်သူ", },
];

const AGE_RANGES = ['any', '20-30', '30-40', '40-50', '50+'];

const T = {
  en: {
    page_title: 'Profile – ThaiHelper',
    loading: 'Loading...',
    back: '← Dashboard',
    saved: 'Profile updated.',
    photo_uploading: 'Uploading...',
    photo_change: 'Change photo',
    photo_add: 'Add photo',
    photo_hint: 'JPG, PNG or WEBP · max 5 MB',
    photo_err_size: 'Photo must be smaller than 5 MB.',
    photo_err_type: 'Only JPG, PNG and WEBP allowed.',
    crop_title: 'Position your photo',
    crop_hint: 'Drag and zoom so your face is centred in the circle.',
    crop_zoom: 'Zoom',
    crop_cancel: 'Cancel',
    crop_confirm: 'Use photo',
    section_personal: 'Personal Information',
    section_location: 'Where you need help',
    section_preferences: 'What you\'re looking for',
    section_job: 'Job description',
    section_settings: 'Settings',
    section_status: 'Your hiring status',
    status_subtitle: 'Control whether helpers can find and contact you.',
    status_hint_searching: 'You’re visible to helpers and will get emails when matching helpers join.',
    status_hint_paused: 'Still listed with a “not hiring now” badge, but you won’t get new-match emails. Existing chats keep working.',
    status_hint_hidden: 'Hidden from the helper browse list. No new enquiries, no emails. Switch back any time.',
    status_save_error: 'Could not update your status. Please try again.',
    section_notifications: 'Email notifications',
    notify_label: 'Email me when I receive a new message',
    notify_hint: 'We\'ll send a short email with the sender\'s name and a preview. You can unsubscribe from every email with one click.',
    label_first: 'First name',
    label_last: 'Last name',
    label_email: 'Email',
    email_locked: 'Cannot be changed',
    label_phone: 'Phone',
    label_city: 'City',
    label_area: 'Area / neighbourhood',
    label_arrangement: 'Arrangement',
    arr_live_in: 'Live-in',
    arr_live_out: 'Live-out',
    arr_either: 'Either is fine',
    arr_unset: 'No preference',
    label_start_timing: 'When do you need help to start?',
    start_immediate: 'Immediately',
    start_within_2_weeks: 'Within 2 weeks',
    start_within_1_month: 'Within 1 month',
    start_flexible: 'Flexible / later',
    start_unset: 'Not specified',
    label_age_pref: 'Preferred helper age',
    age_any: 'Any age',
    label_looking_for: 'Helper types',
    looking_hint: 'Select all categories you\'re open to',
    label_tasks: 'Specific tasks',
    tasks_hint: 'Tap the duties you actually need help with.',
    label_schedule_days: 'Days needed',
    label_schedule_time: 'Time of day',
    label_duration: 'How long',
    label_child_ages: 'Children\u2019s ages',
    label_job_desc: 'About the job',
    job_hint: 'Phone numbers and emails will be hidden automatically.',
    job_text_required: 'Please describe each job below — a sentence or two is enough.',
    job_per_cat_hint: 'You\'re looking for more than one kind of help — describe each job separately so helpers immediately see which role fits them.',
    job_no_categories: 'Select your helper types above first — you\'ll then get one description box per job.',
    job_legacy_label: 'Your previous description',
    job_legacy_hint: 'Copy the matching parts into the job boxes below. After saving, helpers will see one clear description per job.',
    save: 'Save changes',
    saving: 'Saving...',
    logout: 'Log out',
    ref_label: 'Your reference',
    member_since: 'Member since',
    edit_profile: 'Edit profile',
    cancel: 'Cancel',
    empty_value: '—',
    not_set: 'Not set',
    notify_on: 'On — we\'ll email you about new messages',
    notify_off: 'Off — no email notifications',
  },
  th: {
    page_title: 'โปรไฟล์ – ThaiHelper',
    loading: 'กำลังโหลด...',
    back: '← แดชบอร์ด',
    saved: 'อัปเดตโปรไฟล์เรียบร้อย',
    photo_uploading: 'กำลังอัปโหลด...',
    photo_change: 'เปลี่ยนรูป',
    photo_add: 'เพิ่มรูป',
    photo_hint: 'JPG, PNG หรือ WEBP · สูงสุด 5 MB',
    photo_err_size: 'รูปภาพต้องเล็กกว่า 5 MB',
    photo_err_type: 'อนุญาตเฉพาะ JPG, PNG และ WEBP',
    crop_title: 'จัดตำแหน่งรูปของคุณ',
    crop_hint: 'เลื่อนและซูมให้ใบหน้าอยู่กลางวงกลม',
    crop_zoom: 'ซูม',
    crop_cancel: 'ยกเลิก',
    crop_confirm: 'ใช้รูปนี้',
    section_personal: 'ข้อมูลส่วนตัว',
    section_location: 'พื้นที่ที่คุณต้องการความช่วยเหลือ',
    section_preferences: 'สิ่งที่คุณกำลังมองหา',
    section_job: 'รายละเอียดงาน',
    section_settings: 'การตั้งค่า',
    section_status: 'สถานะการหาผู้ช่วย',
    status_subtitle: 'กำหนดว่าผู้ช่วยจะค้นหาและติดต่อคุณได้หรือไม่',
    status_hint_searching: 'คุณแสดงต่อผู้ช่วยและจะได้รับอีเมลเมื่อมีผู้ช่วยที่ตรงกับความต้องการสมัครเข้ามา',
    status_hint_paused: 'ยังแสดงอยู่พร้อมป้าย “ตอนนี้ยังไม่หา” แต่จะไม่ได้รับอีเมลแจ้งผู้ช่วยใหม่ การสนทนาที่มีอยู่ยังใช้งานได้',
    status_hint_hidden: 'ซ่อนจากรายการค้นหาของผู้ช่วย ไม่มีการติดต่อใหม่และไม่มีอีเมล เปลี่ยนกลับได้ทุกเมื่อ',
    status_save_error: 'ไม่สามารถอัปเดตสถานะได้ กรุณาลองอีกครั้ง',
    section_notifications: 'การแจ้งเตือนทางอีเมล',
    notify_label: 'ส่งอีเมลหาฉันเมื่อได้รับข้อความใหม่',
    notify_hint: 'เราจะส่งอีเมลสั้นๆ พร้อมชื่อผู้ส่งและตัวอย่างข้อความ คุณสามารถยกเลิกการสมัครได้ด้วยคลิกเดียวในทุกอีเมล',
    label_first: 'ชื่อ',
    label_last: 'นามสกุล',
    label_email: 'อีเมล',
    email_locked: 'ไม่สามารถเปลี่ยนได้',
    label_phone: 'โทรศัพท์',
    label_city: 'จังหวัด',
    label_area: 'ย่าน',
    label_arrangement: 'รูปแบบการจ้าง',
    arr_live_in: 'อยู่ประจำ',
    arr_live_out: 'มาเช้าเย็นกลับ',
    arr_either: 'ทั้งสองแบบก็ได้',
    arr_unset: 'ไม่ระบุ',
    label_start_timing: 'ต้องการให้เริ่มงานเมื่อไหร่?',
    start_immediate: 'ทันที',
    start_within_2_weeks: 'ภายใน 2 สัปดาห์',
    start_within_1_month: 'ภายใน 1 เดือน',
    start_flexible: 'ยืดหยุ่น / ภายหลัง',
    start_unset: 'ไม่ระบุ',
    label_age_pref: 'อายุของผู้ช่วยที่ต้องการ',
    age_any: 'ทุกช่วงอายุ',
    label_looking_for: 'ประเภทผู้ช่วย',
    looking_hint: 'เลือกทุกประเภทที่คุณสนใจ',
    label_tasks: 'งานที่ต้องการ',
    tasks_hint: 'แตะหน้าที่ที่คุณต้องการความช่วยเหลือจริงๆ',
    label_schedule_days: 'วันที่ต้องการ',
    label_schedule_time: 'ช่วงเวลา',
    label_duration: 'ระยะเวลา',
    label_child_ages: 'ช่วงอายุของเด็ก',
    label_job_desc: 'เกี่ยวกับงาน',
    job_hint: 'หมายเลขโทรศัพท์และอีเมลจะถูกซ่อนอัตโนมัติ',
    job_text_required: 'กรุณาอธิบายแต่ละงานด้านล่าง — เพียงหนึ่งถึงสองประโยคก็เพียงพอ',
    job_per_cat_hint: 'คุณกำลังมองหาผู้ช่วยมากกว่าหนึ่งประเภท — อธิบายแต่ละงานแยกกัน เพื่อให้ผู้ช่วยเห็นทันทีว่างานไหนเหมาะกับตน',
    job_no_categories: 'กรุณาเลือกประเภทผู้ช่วยด้านบนก่อน — จากนั้นจะมีช่องอธิบายงานแยกตามแต่ละประเภท',
    job_legacy_label: 'รายละเอียดงานเดิมของคุณ',
    job_legacy_hint: 'คัดลอกส่วนที่เกี่ยวข้องไปใส่ในช่องของแต่ละงานด้านล่าง หลังบันทึกแล้ว ผู้ช่วยจะเห็นรายละเอียดที่ชัดเจนของแต่ละงาน',
    save: 'บันทึก',
    saving: 'กำลังบันทึก...',
    logout: 'ออกจากระบบ',
    ref_label: 'หมายเลขอ้างอิง',
    member_since: 'สมาชิกตั้งแต่',
    edit_profile: 'แก้ไขโปรไฟล์',
    cancel: 'ยกเลิก',
    empty_value: '—',
    not_set: 'ยังไม่ได้ตั้งค่า',
    notify_on: 'เปิด — เราจะส่งอีเมลแจ้งข้อความใหม่',
    notify_off: 'ปิด — ไม่ส่งอีเมลแจ้งเตือน',
  },
  my: {
    page_title: "ပရိုဖိုင် – ThaiHelper",
    loading: "တင်နေသည်...",
    back: "← ဒက်ရှ်ဘုတ်",
    saved: "ပရိုဖိုင်ကို အပ်ဒိတ်လုပ်ပြီးပါပြီ။",
    photo_uploading: "အပ်လုဒ်လုပ်နေသည်...",
    photo_change: "ဓာတ်ပုံပြောင်းပါ",
    photo_add: "ဓာတ်ပုံထည့်ပါ",
    photo_hint: "JPG၊ PNG သို့မဟုတ် WEBP · အများဆုံး 5 MB",
    photo_err_size: "ဓာတ်ပုံသည် 5 MB ထက် သေးငယ်ရမည်။",
    photo_err_type: "JPG၊ PNG နှင့် WEBP တို့ကိုသာ ခွင့်ပြုသည်။",
    crop_title: "သင့်ဓာတ်ပုံကို နေရာချပါ",
    crop_hint: "သင့်မျက်နှာကို စက်ဝိုင်းအလယ်တွင် ထားရှိရန် ဆွဲယူ၍ ဇူးမ်ဆွဲပါ။",
    crop_zoom: "ဇူးမ်",
    crop_cancel: "ပယ်ဖျက်ရန်",
    crop_confirm: "ဓာတ်ပုံကိုသုံးပါ",
    section_personal: "ကိုယ်ပိုင်သတင်းအချက်အလက်များ",
    section_location: "အကူအညီလိုအပ်တဲ့နေရာမှာ",
    section_preferences: "သင်ရှာဖွေနေသည့်အရာ",
    section_job: "လုပ်ငန်းတာဝန်သတ်မှတ်ချက်",
    section_settings: "ဆက်တင်များ",
    section_status: "သင့်ရဲ့ အလုပ်ခန့်ထားမှု အခြေအနေ",
    status_subtitle: "အကူအညီပေးသူများက သင့်ကို ရှာဖွေပြီး ဆက်သွယ်နိုင်ခြင်း ရှိ၊ မရှိ ထိန်းချုပ်ပါ။",
    status_hint_searching: "ကူညီပေးသူများ မြင်နိုင်ပြီး ကိုက်ညီသော ကူညီပေးသူများ ပါဝင်လာသည့်အခါ အီးမေးလ်များ ရရှိပါမည်။",
    status_hint_paused: "\"ယခုအလုပ်မခန့်ပါ\" တံဆိပ်ဖြင့် စာရင်းသွင်းထားဆဲဖြစ်သော်လည်း၊ သင်သည် အသစ်ကိုက်ညီသော အီးမေးလ်များကို ရရှိမည်မဟုတ်ပါ။ ရှိပြီးသားချတ်များသည် ဆက်လက်အလုပ်လုပ်နေပါသည်။",
    status_hint_hidden: "အကူအညီပေးသူ ကြည့်ရှုစာရင်းမှ ဝှက်ထားသည်။ မေးမြန်းချက်အသစ်များ မရှိ၊ အီးမေးလ်များ မရှိပါ။ အချိန်မရွေး ပြန်ပြောင်းနိုင်သည်။",
    status_save_error: "သင့်အခြေအနေကို အပ်ဒိတ်လုပ်၍မရပါ။ ထပ်ကြိုးစားပါ။",
    section_notifications: "အီးမေးလ်အကြောင်းကြားချက်များ",
    notify_label: "မက်ဆေ့ချ်အသစ်တစ်ခုရရှိပါက ကျွန်ုပ်ထံ အီးမေးလ်ပို့ပါ",
    notify_hint: "ပေးပို့သူ၏အမည်နှင့် အစမ်းကြည့်ရှုမှုပါရှိသော အီးမေးလ်တိုတစ်စောင်ကို ကျွန်ုပ်တို့ ပေးပို့ပါမည်။ တစ်ချက်နှိပ်ရုံဖြင့် အီးမေးလ်တိုင်းကို စာရင်းသွင်းမှု ရပ်ဆိုင်းနိုင်ပါသည်။",
    label_first: "နာမည်",
    label_last: "မျိုးနွယ်အမည်",
    label_email: "အီးမေးလ်",
    email_locked: "ပြောင်းလဲ၍မရပါ",
    label_phone: "ဖုန်း",
    label_city: "မြို့",
    label_area: "ဧရိယာ / ရပ်ကွက်",
    label_arrangement: "စီစဉ်မှု",
    arr_live_in: "နေထိုင်သူ",
    arr_live_out: "တိုက်ရိုက်ထုတ်လွှင့်မှု",
    arr_either: "ဘာပဲဖြစ်ဖြစ် အဆင်ပြေပါတယ်",
    arr_unset: "ဦးစားပေးမှုမရှိပါ",
    label_start_timing: "ဘယ်အချိန်မှာ စတင်ဖို့ အကူအညီလိုအပ်ပါသလဲ။",
    start_immediate: "ချက်ချင်းပဲ",
    start_within_2_weeks: "၂ ပတ်အတွင်း",
    start_within_1_month: "၁ လအတွင်း",
    start_flexible: "ပြောင်းလွယ်ပြင်လွယ် / နောက်ပိုင်း",
    start_unset: "မသတ်မှတ်ထားပါ",
    label_age_pref: "ဦးစားပေး အကူအညီပေးသူ အသက်အရွယ်",
    age_any: "အသက်အရွယ်မရွေး",
    label_looking_for: "အကူအညီပေးသူ အမျိုးအစားများ",
    looking_hint: "သင်လက်ခံနိုင်သော အမျိုးအစားအားလုံးကို ရွေးချယ်ပါ",
    label_tasks: "သီးခြားတာဝန်များ",
    tasks_hint: "သင်တကယ်အကူအညီလိုအပ်သော တာဝန်များကို နှိပ်ပါ။",
    label_schedule_days: "လိုအပ်သောရက်များ",
    label_schedule_time: "နေ့အချိန်",
    label_duration: "ဘယ်လောက်ကြာ",
    label_child_ages: "ကလေးတွေရဲ့ အသက်အရွယ်တွေ",
    label_job_desc: "အလုပ်အကြောင်း",
    job_hint: "ဖုန်းနံပါတ်များနှင့် အီးမေးလ်များကို အလိုအလျောက် ဝှက်ထားပါမည်။",
    job_text_required: "အောက်တွင် အလုပ်တစ်ခုစီကို ဖော်ပြပါ - စာကြောင်းတစ်ကြောင်း သို့မဟုတ် နှစ်ကြောင်းဆိုလျှင် လုံလောက်ပါသည်။",
    job_per_cat_hint: "သင်သည် အကူအညီတစ်မျိုးထက်ပို၍ ရှာဖွေနေပါသည် - အကူအညီပေးသူများသည် မည်သည့်အခန်းကဏ္ဍနှင့် ကိုက်ညီသည်ကို ချက်ချင်းသိရှိနိုင်စေရန် အလုပ်တစ်ခုစီကို သီးခြားဖော်ပြပါ။",
    job_no_categories: "အထက်ဖော်ပြပါ အကူအညီပေးသူအမျိုးအစားများကို ဦးစွာရွေးချယ်ပါ — ထို့နောက် အလုပ်တစ်ခုလျှင် ဖော်ပြချက်အကွက်တစ်ခု ရရှိမည်ဖြစ်သည်။",
    job_legacy_label: "မင်းရဲ့ယခင်ဖော်ပြချက်",
    job_legacy_hint: "ကိုက်ညီသော အစိတ်အပိုင်းများကို အောက်ပါအလုပ်အကွက်များထဲသို့ ကူးယူပါ။ သိမ်းဆည်းပြီးနောက်၊ အကူအညီပေးသူများသည် အလုပ်တစ်ခုလျှင် ရှင်းလင်းသော ဖော်ပြချက်တစ်ခုကို မြင်တွေ့ရပါမည်။",
    save: "ပြောင်းလဲမှုများကို သိမ်းဆည်းပါ",
    saving: "သိမ်းဆည်းနေသည်...",
    logout: "လော့ဂ်အောက်ထွက်ရန်",
    ref_label: "သင့်ရဲ့ ကိုးကားချက်",
    member_since: "အဖွဲ့ဝင်အဖြစ် စတင်လုပ်ကိုင်ချိန်",
    edit_profile: "ပရိုဖိုင်ကို တည်းဖြတ်ပါ",
    cancel: "ပယ်ဖျက်ရန်",
    empty_value: '—',
    not_set: "မသတ်မှတ်ရသေးပါ",
    notify_on: "ဖွင့်ထားသည် — မက်ဆေ့ချ်အသစ်များအတွက် သင့်ထံ အီးမေးလ်ပို့ပါမည်",
    notify_off: "ပိတ်ထားသည် — အီးမေးလ်အကြောင်းကြားချက်များ မရှိပါ",
  },
};

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Map a "looking_for" string from the DB back into an array of slugs
function lookingForToArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  return value.split(',').map(s => s.trim()).filter(Boolean);
}

export default function EmployerProfile() {
  const router = useRouter();
  const { lang, setLang } = useLang();
  const t = T[lang] || T.en;

  const [profile, setProfile] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  // Categories whose description box is empty or too short, so the
  // family sees WHICH box to fill instead of one red line for the
  // whole section. Mirrors missingJobTexts() on the server.
  const [jobTextMissing, setJobTextMissing] = useState([]);
  const [photoUrl, setPhotoUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  // Object URL of a freshly-picked file shown in the crop modal.
  const [cropSrc, setCropSrc] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [searchStatusSaving, setSearchStatusSaving] = useState(false);
  // "Why are you switching off?" — opens once a change to paused / hidden
  // is safely saved. See components/OutcomeReasonModal.jsx.
  const [outcomeModalOpen, setOutcomeModalOpen] = useState(false);
  const [outcomeCounterparties, setOutcomeCounterparties] = useState([]);
  const fileInputRef = useRef(null);

  function buildFormFromProfile(p) {
    // Per-category job texts ({ nanny: "…" }) from the job_details JSONB
    // column. Single-category profiles that only have the legacy flat
    // job_description get it seeded into their one box, so saving migrates
    // them without retyping. Multi-category profiles instead get the legacy
    // text shown as a copy-from hint (see the job section below) — we can't
    // know which category the old text belongs to.
    const lookingArr = lookingForToArray(p.looking_for);
    const jobTexts = {};
    if (p.job_details && typeof p.job_details === 'object') {
      for (const [cat, entry] of Object.entries(p.job_details)) {
        const text = typeof entry?.text === 'string' ? entry.text : '';
        if (text.trim()) jobTexts[cat] = text;
      }
    }
    if (Object.keys(jobTexts).length === 0 && p.job_description && lookingArr.length === 1) {
      jobTexts[lookingArr[0]] = p.job_description;
    }

    return {
      first_name: p.first_name || '',
      last_name: p.last_name || '',
      phone: p.phone || '',
      city: p.city || '',
      // The server's `area` is the finished line; the form edits its two
      // parts and sends only those (see /api/employer-profile).
      area_slugs: p.area_slugs || '',
      area_other: p.area_other ?? '',
      arrangement_preference: p.arrangement_preference || '',
      start_timing: p.start_timing || '',
      preferred_age_range: p.preferred_age_range || '',
      looking_for: lookingForToArray(p.looking_for),
      needed_skills: lookingForToArray(p.needed_skills),
      schedule_days: lookingForToArray(p.schedule_days),
      schedule_time: lookingForToArray(p.schedule_time),
      duration: p.duration || '',
      child_age_groups: lookingForToArray(p.child_age_groups),
      job_details: jobTexts,
      preferred_language: p.preferred_language || 'en',
      notify_on_message: p.notify_on_message !== false,
    };
  }

  // Change the hiring status (searching / paused / hidden). Saves on click
  // instead of going through the Edit/Save gate: it is a switch people come
  // to this page to flip, and making them press Edit first would be a trap.
  // Optimistic update with rollback, mirroring the helper availability toggle.
  async function handleSearchStatusChange(nextValue) {
    const current = profile?.search_status || 'searching';
    if (current === nextValue || searchStatusSaving) return;
    setSearchStatusSaving(true);
    setErrorMsg('');
    setProfile(prev => prev ? { ...prev, search_status: nextValue } : prev);
    try {
      await updateEmployerProfile({ search_status: nextValue });
      // Ask why — only once the status is safely saved, so someone who just
      // wants out is never held up by a question.
      if (nextValue !== 'searching') {
        // The picker lists the helpers they have been talking to. Unlike the
        // dashboard this page holds no conversation list, so fetch one; an
        // empty list is a state the modal already renders.
        try {
          const data = await fetchConversations('employer');
          setOutcomeCounterparties(counterpartiesForOutcome(data?.conversations || []));
        } catch (err) {
          setOutcomeCounterparties([]);
        }
        setOutcomeModalOpen(true);
      }
    } catch (err) {
      console.error('Failed to update search status:', err);
      setProfile(prev => prev ? { ...prev, search_status: current } : prev);
      setErrorMsg(t.status_save_error);
    } finally {
      setSearchStatusSaving(false);
    }
  }

  function handleEdit() {
    setEditMode(true);
    setErrorMsg('');
    setSavedMsg('');
  }

  function handleCancel() {
    if (profile) setForm(buildFormFromProfile(profile));
    setEditMode(false);
    setErrorMsg('');
  }

  // Mount: load profile
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetchEmployerProfile();
      if (!res || !res.success) {
        router.replace('/login');
        return;
      }
      if (cancelled) return;
      const p = res.profile;
      setProfile(p);
      setPhotoUrl(p.photo_url || '');
      setForm(buildFormFromProfile(p));
      setAuthChecked(true);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-clear toast
  useEffect(() => {
    if (!savedMsg) return;
    const id = setTimeout(() => setSavedMsg(''), 3000);
    return () => clearTimeout(id);
  }, [savedMsg]);

  // Scroll to hash anchor (#settings) after the form is loaded.
  // Menu items like "Settings" navigate with a hash, but Next.js doesn't
  // scroll automatically when the anchor is behind a loading spinner.
  // Scroll to hash after form loads, and also when the hash changes
  // via in-page navigation (e.g. clicking "Settings" in the menu while
  // already on this page).
  useEffect(() => {
    if (!form) return;
    if (typeof window === 'undefined') return;

    const scrollToHash = () => {
      const hash = window.location.hash?.slice(1);
      if (!hash) return;
      const el = document.getElementById(hash);
      if (!el) return;
      requestAnimationFrame(() => {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    };

    scrollToHash();
    window.addEventListener('hashchange', scrollToHash);
    return () => window.removeEventListener('hashchange', scrollToHash);
  }, [form]);

  function update(field, value) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  function toggleLookingFor(slug) {
    setForm(prev => {
      const set = new Set(prev.looking_for);
      if (set.has(slug)) set.delete(slug);
      else set.add(slug);
      const nextLooking = Array.from(set);
      // Drop skills no longer covered by any selected category — same logic
      // as on registration. Otherwise legacy slugs persist invisibly.
      const allowed = new Set(nextLooking.flatMap(c => (SKILLS_BY_CATEGORY[c] || []).map(s => s.value)));
      const nextSkills = (prev.needed_skills || []).filter(s => allowed.has(s));
      // Same for per-category job texts — a deselected category's box
      // disappears from the form, so its text must not be saved invisibly.
      const nextJobDetails = Object.fromEntries(
        Object.entries(prev.job_details || {}).filter(([cat]) => set.has(cat))
      );
      return { ...prev, looking_for: nextLooking, needed_skills: nextSkills, job_details: nextJobDetails };
    });
  }

  function toggleField(field, slug) {
    setForm(prev => {
      const set = new Set(prev[field] || []);
      if (set.has(slug)) set.delete(slug);
      else set.add(slug);
      return { ...prev, [field]: Array.from(set) };
    });
  }

  // Skills shown — union of every selected category's skills, deduped.
  const skillOptions = (() => {
    const seen = new Set();
    const out = [];
    for (const cat of (form?.looking_for || [])) {
      for (const s of (SKILLS_BY_CATEGORY[cat] || [])) {
        if (!seen.has(s.value)) { seen.add(s.value); out.push(s); }
      }
    }
    return out;
  })();
  const showChildAges = (form?.looking_for || []).some(c => c === 'nanny' || c === 'tutor');

  async function handleSave() {
    setSaving(true);
    setErrorMsg('');

    // Mirrors the check in /api/employer-profile. A legacy profile that has
    // only the old flat job_description is left alone until it touches the
    // boxes — same rule as the server, so the two never disagree.
    const hadPerCategory = !!(profile?.job_details && Object.keys(profile.job_details).length > 0);
    const writingPerCategory = Object.values(form.job_details).some(v => v && v.trim());
    const legacyFlatOnly = !hadPerCategory && !writingPerCategory
      && String(profile?.job_description || '').trim().length >= JOB_TEXT_MIN_LENGTH;
    const missingTexts = legacyFlatOnly ? [] : form.looking_for.filter(
      (cat) => (form.job_details[cat] || '').trim().length < JOB_TEXT_MIN_LENGTH
    );
    setJobTextMissing(missingTexts);
    if (missingTexts.length) {
      setErrorMsg(t.job_text_required);
      setSaving(false);
      return;
    }

    try {
      const payload = {
        ...form,
        // Send empty arrangement as null so the CHECK constraint accepts it
        arrangement_preference: form.arrangement_preference || null,
        start_timing: form.start_timing || null,
        preferred_age_range: form.preferred_age_range || null,
      };
      // Only send job_details when the user wrote something or already had
      // per-category texts stored — otherwise saving an unrelated edit
      // (e.g. a new phone number) would wipe a legacy job_description.
      const hasJobTexts = Object.values(form.job_details).some(v => v && v.trim());
      const hadJobDetails = !!(profile?.job_details && Object.keys(profile.job_details).length > 0);
      if (!hasJobTexts && !hadJobDetails) delete payload.job_details;

      const res = await updateEmployerProfile(payload);
      if (res?.success) {
        setSavedMsg(t.saved);
        // Snapshot the new values so a future Cancel returns to them.
        // job_details is stored as { cat: { text } } on the profile but
        // edited as { cat: "text" } in the form — normalise before merging.
        const savedJobDetails = {};
        for (const [cat, text] of Object.entries(form.job_details)) {
          if (text && text.trim()) savedJobDetails[cat] = { text: text.trim() };
        }
        setProfile(prev => prev ? {
          ...prev,
          ...form,
          job_details: 'job_details' in payload
            ? (Object.keys(savedJobDetails).length ? savedJobDetails : null)
            : prev.job_details,
        } : prev);
        setEditMode(false);
      } else {
        setErrorMsg('Save failed');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Save failed');
    }
    setSaving(false);
  }

  // Step 1: pick a file → open the crop modal (face framing happens there).
  function handlePhotoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');

    if (file.size > MAX_PHOTO_BYTES) {
      setErrorMsg(t.photo_err_size);
      return;
    }
    if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
      setErrorMsg(t.photo_err_type);
      return;
    }

    setCropSrc(URL.createObjectURL(file));
    // Reset the input so selecting the same file again still triggers onChange
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function closeCropper() {
    if (cropSrc) URL.revokeObjectURL(cropSrc);
    setCropSrc('');
  }

  // Step 2: cropper returns a square JPEG blob → upload it.
  async function handleCroppedPhoto(blob) {
    closeCropper();
    const file = new File([blob], 'profile.jpg', { type: 'image/jpeg' });
    setUploadingPhoto(true);
    const res = await uploadEmployerPhoto(file);
    setUploadingPhoto(false);
    if (res.success) {
      setPhotoUrl(res.url);
      setSavedMsg(t.saved);
    } else {
      setErrorMsg(res.error || 'Upload failed');
    }
  }

  const initial = useMemo(
    () => (form?.first_name || profile?.first_name || '?')[0]?.toUpperCase() || '?',
    [form, profile]
  );

  if (!authChecked) {
    return (
      <div style={{
        minHeight: '60vh', display: 'flex',
        alignItems: 'center', justifyContent: 'center', color: '#999',
      }}>
        {t.loading}
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>{t.page_title}</title>
        <meta name="robots" content="noindex" />
      </Head>

      {cropSrc && (
        <PhotoCropModal
          src={cropSrc}
          t={t}
          onCancel={closeCropper}
          onConfirm={handleCroppedPhoto}
        />
      )}

      {outcomeModalOpen && (
        <OutcomeReasonModal
          role="employer"
          lang={lang}
          counterparties={outcomeCounterparties}
          onClose={() => setOutcomeModalOpen(false)}
        />
      )}

      <div className={`min-h-screen bg-gray-50 ${lang === 'th' ? 'lang-th' : ''}`}>
        {/* ── NAV ───────────────────────────────────────── */}
        <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-200">
          <div className="max-w-6xl mx-auto px-4 md:px-6 py-3 flex items-center justify-between w-full">
            <button
              onClick={() => router.push('/employer-dashboard')}
              className="text-xl md:text-2xl font-bold font-headline text-navy"
            >
              Thai<span className="text-primary">Helper</span>
            </button>

            <div className="flex items-center gap-2 md:gap-3">
              <button
                onClick={() => router.push('/employer-dashboard')}
                className="hidden sm:inline text-sm font-semibold text-gray-700 hover:text-[#006a62] transition-colors"
              >
                {t.back}
              </button>
              <LangSwitcher languages={['en', 'th']} />
              <EmployerProfileMenu
                profile={{ ...profile, photo_url: photoUrl }}
                lang={lang}
                current="profile"
              />
            </div>
          </div>
        </header>

        <main className="max-w-3xl mx-auto px-4 md:px-6 py-6 md:py-10">
          {/* Toast banners */}
          {savedMsg && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-semibold text-center">
              {savedMsg}
            </div>
          )}
          {errorMsg && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center justify-between gap-3">
              <span>{errorMsg}</span>
              <button onClick={() => setErrorMsg('')} className="text-red-700 text-lg leading-none">×</button>
            </div>
          )}

          {/* Push notifications opt-in — top of the page, self-hides once
              the user has decided (granted / denied / "Later"). */}
          <PushNotificationBanner lang={lang} />

          {/* Edit-mode toggle. In view mode this is the only thing that
              switches the page into a form; in edit mode the bottom-of-page
              Save/Cancel pair is what exits. */}
          {!editMode && (
            <div className="mb-4 flex justify-end">
              <button
                type="button"
                onClick={handleEdit}
                className="px-5 py-2.5 rounded-xl bg-[#006a62] text-white text-sm font-bold cursor-pointer hover:bg-[#004d47] transition-colors"
              >
                {t.edit_profile}
              </button>
            </div>
          )}

          {/* ── Header card with photo ───────────────── */}
          <section className="bg-white rounded-2xl border border-gray-200 p-5 md:p-7 mb-4">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
              {/* Avatar */}
              <div className="relative flex-shrink-0">
                <div className="w-24 h-24 md:w-28 md:h-28 rounded-full overflow-hidden bg-[#e6f5f3] border-4 border-[#006a62] flex items-center justify-center">
                  {photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photoUrl}
                      alt={form.first_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-4xl font-bold text-[#006a62]">{initial}</span>
                  )}
                </div>
                <label className="absolute -bottom-1 -right-1 px-3 py-1.5 rounded-full bg-[#006a62] text-white text-[11px] font-bold cursor-pointer shadow-lg hover:bg-[#004d47] transition-colors whitespace-nowrap">
                  {uploadingPhoto ? t.photo_uploading : (photoUrl ? t.photo_change : t.photo_add)}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    disabled={uploadingPhoto}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Name + meta */}
              <div className="flex-1 text-center sm:text-left">
                <h1 className="text-2xl md:text-3xl font-bold font-headline text-gray-900">
                  {form.first_name} {form.last_name}
                </h1>
                <div className="text-sm text-gray-500 mt-1">
                  {profile.email}
                </div>
                <div className="mt-3 flex flex-wrap justify-center sm:justify-start gap-2 text-sm">
                  <span className="px-2.5 py-1 rounded-md bg-[#e6f5f3] text-[#006a62] font-bold">
                    {t.ref_label}: {profile.employer_ref}
                  </span>
                  {profile.created_at && (
                    <span className="px-2.5 py-1 rounded-md bg-gray-100 text-gray-600">
                      {t.member_since} {new Date(profile.created_at).toLocaleDateString()}
                    </span>
                  )}
                </div>
                <div className="text-sm text-gray-400 mt-2">{t.photo_hint}</div>
              </div>
            </div>
          </section>

          {/* ── Hiring status ────────────────────────── */}
          {/* Moved here from the dashboard, where it sat above the messages
              on every single visit for a setting that changes a few times a
              year. Outside the edit gate — see handleSearchStatusChange. */}
          <Section id="status" title={t.section_status}>
            <p className="-mt-2 mb-4 text-sm text-gray-500">{t.status_subtitle}</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {SEARCH_STATUS_VALUES.map((value) => {
                const isActive = (profile?.search_status || 'searching') === value;
                const palette = {
                  searching: { active: '#006a62', text: '#006a62' },
                  paused:    { active: '#F4A261', text: '#A6612A' },
                  hidden:    { active: '#1B3A4B', text: '#1B3A4B' },
                }[value];
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => handleSearchStatusChange(value)}
                    disabled={searchStatusSaving}
                    className="px-3 py-3 rounded-xl text-[13px] font-bold leading-tight text-center transition-colors disabled:cursor-wait"
                    style={{
                      border: `2px solid ${isActive ? palette.active : '#E2ECF0'}`,
                      background: isActive ? palette.active : 'white',
                      color: isActive ? 'white' : palette.text,
                    }}
                  >
                    {SEARCH_STATUS_LABELS[value][lang === 'th' ? 'th' : 'en']}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-[12.5px] leading-relaxed text-gray-500">
              {t[`status_hint_${profile?.search_status || 'searching'}`]}
            </p>
          </Section>

          {/* ── Personal information ─────────────────── */}
          <Section title={t.section_personal}>
            {editMode ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label={t.label_first}>
                  <input
                    type="text"
                    value={form.first_name}
                    onChange={e => update('first_name', e.target.value)}
                    className={inputClass}
                  />
                </Field>
                <Field label={t.label_last}>
                  <input
                    type="text"
                    value={form.last_name}
                    onChange={e => update('last_name', e.target.value)}
                    className={inputClass}
                  />
                </Field>
                <Field label={t.label_email} hint={t.email_locked}>
                  <input
                    type="email"
                    value={profile.email}
                    disabled
                    className={`${inputClass} bg-gray-100 text-gray-500 cursor-not-allowed`}
                  />
                </Field>
                <Field label={t.label_phone}>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={e => update('phone', e.target.value)}
                    placeholder="+66 …"
                    className={inputClass}
                  />
                </Field>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ViewField label={t.label_first}>{form.first_name}</ViewField>
                <ViewField label={t.label_last}>{form.last_name}</ViewField>
                <ViewField label={t.label_email}>{profile.email}</ViewField>
                <ViewField label={t.label_phone}>{form.phone}</ViewField>
              </div>
            )}
          </Section>

          {/* ── Location ─────────────────────────────── */}
          <Section title={t.section_location}>
            {editMode ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label={t.label_city}>
                  <select
                    value={form.city}
                    onChange={e => setForm(prev => ({ ...prev, city: e.target.value, area_slugs: '', area_other: '' }))}
                    className={inputClass}
                  >
                    {CITY_OPTIONS.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                  </select>
                </Field>
                <div className="sm:col-span-2">
                  <Field label={t.label_area}>
                    <AreaPicker
                      city={form.city}
                      cityLabel={formatCity(form.city)}
                      slugs={form.area_slugs}
                      other={form.area_other}
                      lang={lang}
                      max={1}
                      accent="#b8641a"
                      anywhereLabel={lang === 'th' ? 'ไม่ระบุ' : lang === 'my' ? "မသတ်မှတ်ထားပါ" : 'Not specified'}
                      onChange={({ slugs, other }) => setForm(prev => ({ ...prev, area_slugs: slugs, area_other: other }))}
                    />
                  </Field>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ViewField label={t.label_city}>{formatCity(form.city)}</ViewField>
                <ViewField label={t.label_area}>{(() => { const a = areaFieldsLatin({ city: form.city, area_slugs: form.area_slugs, area: form.area_other }); return lang === 'th' ? a.areaTh : a.area; })()}</ViewField>
              </div>
            )}
          </Section>

          {/* ── Preferences ──────────────────────────── */}
          <Section title={t.section_preferences}>
            {editMode ? (
              <>
                {/* Looking for chips */}
                <div className="mb-5">
                  <Label>{t.label_looking_for}</Label>
                  <div className="text-sm text-gray-500 mb-3">{t.looking_hint}</div>
                  <div className="flex flex-wrap gap-2">
                    {LOOKING_FOR_OPTIONS.map(opt => {
                      const active = form.looking_for.includes(opt.value);
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => toggleLookingFor(opt.value)}
                          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold border transition-all ${
                            active
                              ? 'bg-[#006a62] text-white border-[#006a62] shadow-sm'
                              : 'bg-white text-gray-700 border-gray-200 hover:border-[#006a62] hover:bg-[#e6f5f3]'
                          }`}
                        >
                          <LineIcon name={opt.iconKey} />
                          {opt[lang] || opt.en}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Specific tasks — appears once at least one category is picked */}
                {skillOptions.length > 0 && (
                  <div className="mb-5">
                    <Label>{t.label_tasks}</Label>
                    <div className="text-sm text-gray-500 mb-3">{t.tasks_hint}</div>
                    <ProfileChipRow
                      options={skillOptions}
                      selected={form.needed_skills}
                      onToggle={(v) => toggleField('needed_skills', v)}
                      lang={lang}
                    />
                  </div>
                )}

                {/* Children's age groups — only when childcare is selected */}
                {showChildAges && (
                  <div className="mb-5">
                    <Label>{t.label_child_ages}</Label>
                    <ProfileChipRow
                      options={CHILD_AGE_GROUPS}
                      selected={form.child_age_groups}
                      onToggle={(v) => toggleField('child_age_groups', v)}
                      lang={lang}
                    />
                  </div>
                )}

                {/* Schedule — days */}
                <div className="mb-5">
                  <Label>{t.label_schedule_days}</Label>
                  <ProfileChipRow
                    options={SCHEDULE_DAYS}
                    selected={form.schedule_days}
                    onToggle={(v) => toggleField('schedule_days', v)}
                    lang={lang}
                  />
                </div>

                {/* Schedule — time of day */}
                <div className="mb-5">
                  <Label>{t.label_schedule_time}</Label>
                  <ProfileChipRow
                    options={SCHEDULE_TIMES}
                    selected={form.schedule_time}
                    onToggle={(v) => toggleField('schedule_time', v)}
                    lang={lang}
                  />
                </div>

                {/* Duration — single-select */}
                <div className="mb-5">
                  <Label>{t.label_duration}</Label>
                  <ProfileChipRow
                    options={DURATIONS}
                    selected={form.duration}
                    onToggle={(v) => update('duration', form.duration === v ? '' : v)}
                    lang={lang}
                    single
                  />
                </div>

                {/* Arrangement */}
                <div className="mb-5">
                  <Label>{t.label_arrangement}</Label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-1">
                    {[
                      { v: '',         iconKey: 'dots',    label: t.arr_unset },
                      { v: 'live_in',  iconKey: 'bed',     label: t.arr_live_in },
                      { v: 'live_out', iconKey: 'walk',    label: t.arr_live_out },
                      { v: 'either',   iconKey: 'check',   label: t.arr_either },
                    ].map(opt => (
                      <button
                        key={opt.v}
                        type="button"
                        onClick={() => update('arrangement_preference', opt.v)}
                        className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                          form.arrangement_preference === opt.v
                            ? 'bg-[#006a62] text-white border-[#006a62] shadow-sm'
                            : 'bg-white text-gray-700 border-gray-200 hover:border-[#006a62] hover:bg-[#e6f5f3]'
                        }`}
                      >
                        <LineIcon name={opt.iconKey} />
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Start timing — see scripts/supabase-employer-start-timing.sql */}
                <div className="mb-5">
                  <Label>{t.label_start_timing}</Label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-1">
                    {[
                      { v: '',                label: t.start_unset },
                      { v: 'immediate',       label: t.start_immediate },
                      { v: 'within_2_weeks',  label: t.start_within_2_weeks },
                      { v: 'within_1_month',  label: t.start_within_1_month },
                      { v: 'flexible',        label: t.start_flexible },
                    ].map(opt => (
                      <button
                        key={opt.v}
                        type="button"
                        onClick={() => update('start_timing', opt.v)}
                        className={`inline-flex items-center justify-center px-3 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                          form.start_timing === opt.v
                            ? 'bg-[#006a62] text-white border-[#006a62] shadow-sm'
                            : 'bg-white text-gray-700 border-gray-200 hover:border-[#006a62] hover:bg-[#e6f5f3]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Age range */}
                <Field label={t.label_age_pref}>
                  <select
                    value={form.preferred_age_range}
                    onChange={e => update('preferred_age_range', e.target.value)}
                    className={inputClass}
                  >
                    {AGE_RANGES.map(r => (
                      <option key={r} value={r === 'any' ? '' : r}>
                        {r === 'any' ? t.age_any : `${r} years`}
                      </option>
                    ))}
                  </select>
                </Field>
              </>
            ) : (
              <>
                <div className="mb-5">
                  <Label>{t.label_looking_for}</Label>
                  <ViewChips
                    options={LOOKING_FOR_OPTIONS}
                    selected={form.looking_for}
                    lang={lang}
                  />
                </div>

                {form.needed_skills.length > 0 && (
                  <div className="mb-5">
                    <Label>{t.label_tasks}</Label>
                    <ViewChips
                      options={skillOptions}
                      selected={form.needed_skills}
                      lang={lang}
                    />
                  </div>
                )}

                {form.child_age_groups.length > 0 && (
                  <div className="mb-5">
                    <Label>{t.label_child_ages}</Label>
                    <ViewChips
                      options={CHILD_AGE_GROUPS}
                      selected={form.child_age_groups}
                      lang={lang}
                    />
                  </div>
                )}

                <div className="mb-5">
                  <Label>{t.label_schedule_days}</Label>
                  <ViewChips
                    options={SCHEDULE_DAYS}
                    selected={form.schedule_days}
                    lang={lang}
                  />
                </div>

                <div className="mb-5">
                  <Label>{t.label_schedule_time}</Label>
                  <ViewChips
                    options={SCHEDULE_TIMES}
                    selected={form.schedule_time}
                    lang={lang}
                  />
                </div>

                <div className="mb-5">
                  <Label>{t.label_duration}</Label>
                  <ViewChips
                    options={DURATIONS}
                    selected={form.duration}
                    lang={lang}
                  />
                </div>

                <div className="mb-5">
                  <Label>{t.label_arrangement}</Label>
                  <ViewChips
                    options={[
                      { value: 'live_in',  iconKey: 'bed',   label: t.arr_live_in },
                      { value: 'live_out', iconKey: 'walk',  label: t.arr_live_out },
                      { value: 'either',   iconKey: 'check', label: t.arr_either },
                    ]}
                    selected={form.arrangement_preference}
                    lang={lang}
                    empty={t.arr_unset}
                  />
                </div>

                <div className="mb-5">
                  <Label>{t.label_start_timing}</Label>
                  <ViewChips
                    options={[
                      { value: 'immediate',       label: t.start_immediate },
                      { value: 'within_2_weeks',  label: t.start_within_2_weeks },
                      { value: 'within_1_month',  label: t.start_within_1_month },
                      { value: 'flexible',        label: t.start_flexible },
                    ]}
                    selected={form.start_timing}
                    lang={lang}
                    empty={t.start_unset}
                  />
                </div>

                <ViewField label={t.label_age_pref}>
                  {form.preferred_age_range ? `${form.preferred_age_range} years` : t.age_any}
                </ViewField>
              </>
            )}
          </Section>

          {/* ── Job descriptions — one box per selected category ───────
              A family looking for a babysitter AND a housekeeper has two
              different jobs to offer; one shared textarea buried the
              childcare details under the household ones. */}
          <Section title={t.section_job} id="job">
            {editMode ? (
              form.looking_for.length === 0 ? (
                <div className="text-sm text-gray-500">{t.job_no_categories}</div>
              ) : (
                <>
                  {form.looking_for.length > 1 && (
                    <div className="text-sm text-gray-500 mb-4">{t.job_per_cat_hint}</div>
                  )}

                  {/* Legacy flat description for multi-category profiles:
                      shown once as copy-from material until the per-category
                      boxes are saved for the first time. */}
                  {profile.job_description &&
                    !(profile.job_details && Object.keys(profile.job_details).length > 0) &&
                    form.looking_for.length > 1 && (
                    <div className="mb-5 p-4 rounded-xl bg-amber-50 border border-amber-200">
                      <div className="text-xs font-bold text-amber-700 uppercase tracking-wide mb-1">
                        {t.job_legacy_label}
                      </div>
                      <div className="text-sm text-gray-700 whitespace-pre-wrap mb-2">
                        {profile.job_description}
                      </div>
                      <div className="text-xs text-amber-700">{t.job_legacy_hint}</div>
                    </div>
                  )}

                  <div className="space-y-5">
                    {LOOKING_FOR_OPTIONS.filter(o => form.looking_for.includes(o.value)).map(opt => (
                      <div key={opt.value}>
                        <label className="flex items-center gap-2 text-sm font-bold text-[#006a62] mb-1.5">
                          <LineIcon name={opt.iconKey} />
                          {opt[lang] || opt.en}
                        </label>
                        <textarea
                          value={form.job_details[opt.value] || ''}
                          onChange={e => update('job_details', { ...form.job_details, [opt.value]: e.target.value })}
                          rows={4}
                          placeholder={JOB_DESCRIPTION_EXAMPLES[opt.value]?.[lang] || JOB_DESCRIPTION_EXAMPLES[opt.value]?.en || ''}
                          className={`${inputClass} resize-y font-sans${
                            jobTextMissing.includes(opt.value) ? ' border-red-400 bg-red-50' : ''
                          }`}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="text-sm text-gray-500 mt-3">{t.job_hint}</div>
                </>
              )
            ) : (() => {
              // View mode: the family's own texts, always the original
              // (untranslated) version.
              const viewEntries = LOOKING_FOR_OPTIONS
                .filter(o => profile.job_details?.[o.value]?.text)
                .map(o => ({
                  value: o.value,
                  iconKey: o.iconKey,
                  label: o[lang] || o.en,
                  text: profile.job_details[o.value].text,
                }));
              if (viewEntries.length === 0) {
                return (
                  <ViewField label={t.label_job_desc}>
                    {profile.job_description
                      ? <span className="whitespace-pre-wrap">{profile.job_description}</span>
                      : null}
                  </ViewField>
                );
              }
              return (
                <div className="space-y-5">
                  {viewEntries.map(entry => (
                    <div key={entry.value}>
                      <div className="flex items-center gap-2 text-sm font-bold text-[#006a62] mb-1">
                        <LineIcon name={entry.iconKey} />
                        {entry.label}
                      </div>
                      <div className="text-sm text-gray-900 whitespace-pre-wrap">{entry.text}</div>
                    </div>
                  ))}
                </div>
              );
            })()}
          </Section>

          {/* ── Email notifications ──────────────────── */}
          <Section id="notifications" title={t.section_notifications}>
            {editMode ? (
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.notify_on_message !== false}
                  onChange={e => update('notify_on_message', e.target.checked)}
                  className="mt-1 w-5 h-5 accent-[#006a62] cursor-pointer"
                />
                <span>
                  <span className="block text-sm font-semibold text-gray-900">
                    {t.notify_label}
                  </span>
                  <span className="block text-xs text-gray-500 mt-1 leading-relaxed">
                    {t.notify_hint}
                  </span>
                </span>
              </label>
            ) : (
              <div className="text-sm text-gray-900">
                {form.notify_on_message !== false ? t.notify_on : t.notify_off}
              </div>
            )}

            {/* Push notifications (separate from email, per-device opt-in).
                Kept outside the edit gate because it manages its own browser
                permission flow and doesn't go through Save. */}
            <div className="mt-4">
              <PushNotificationToggle lang={lang} />
            </div>
          </Section>

          {/* Verifying a phone raises this family's outreach ceiling
              (see lib/spam-signals.js) — it is not required to use the site,
              which is why it belongs down here among the settings and not on
              the dashboard. Hidden until SMS is configured, so nobody meets
              a dead button. */}
          {process.env.NEXT_PUBLIC_PHONE_VERIFICATION_ENABLED === 'true' && (
            <div className="mb-4">
              <PhoneVerificationCard
                role="employer"
                phoneVerifiedAt={profile?.phone_verified_at}
                phoneNumber={profile?.phone_number}
                phoneCountryCode={profile?.phone_country_code}
                lineLinkedAt={profile?.line_linked_at}
                lang={lang}
                onVerified={async () => {
                  const r = await fetchEmployerProfile();
                  if (r?.success) setProfile(r.profile);
                }}
              />
            </div>
          )}


          {/* Save / Cancel — only in edit mode. View mode uses the top-of-page
              Edit button to enter edit mode instead. */}
          {editMode && (
            <div className="mt-2 mb-12 flex justify-end gap-3">
              <button
                type="button"
                onClick={handleCancel}
                disabled={saving}
                className="px-5 py-3 rounded-xl bg-white border border-gray-300 text-gray-700 text-sm font-bold cursor-pointer hover:bg-gray-50 transition-colors disabled:opacity-60"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="px-7 py-3 rounded-xl bg-[#006a62] text-white text-sm font-bold cursor-pointer hover:bg-[#004d47] transition-colors disabled:opacity-60 disabled:cursor-wait"
              >
                {saving ? t.saving : t.save}
              </button>
            </div>
          )}
        </main>
      </div>
    </>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────

const inputClass =
  'w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#006a62]/30 focus:border-[#006a62] transition-colors';

function Section({ title, children, id }) {
  return (
    <section
      id={id}
      className="bg-white rounded-2xl border border-gray-200 p-5 md:p-7 mb-4 scroll-mt-24"
    >
      <h2 className="text-base md:text-lg font-bold font-headline text-gray-900 mb-4">{title}</h2>
      {children}
    </section>
  );
}

// Clean stroke-SVG icons used in pills / pref selectors.
// Kept inline so there's no new dependency and no emoji clutter.
const LINE_ICON_PROPS = {
  width: 16,
  height: 16,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

function LineIcon({ name }) {
  switch (name) {
    case 'baby':
      return (
        <svg {...LINE_ICON_PROPS}>
          <circle cx="12" cy="8" r="4" />
          <path d="M9 10c.5 1 1.5 1.5 3 1.5S14.5 11 15 10" />
          <path d="M5 21v-1a7 7 0 0 1 14 0v1" />
        </svg>
      );
    case 'home':
      return (
        <svg {...LINE_ICON_PROPS}>
          <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1z" />
        </svg>
      );
    case 'chef':
      return (
        <svg {...LINE_ICON_PROPS}>
          <path d="M6 14a4 4 0 1 1 2.4-7.2A4 4 0 0 1 15.6 6.8 4 4 0 1 1 18 14" />
          <path d="M6 14v5a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-5" />
          <path d="M9 20v-6M15 20v-6" />
        </svg>
      );
    case 'car':
      return (
        <svg {...LINE_ICON_PROPS}>
          <path d="M5 17h14M5 17v2M19 17v2" />
          <path d="M6 17l1.5-5.5A2 2 0 0 1 9.5 10h5a2 2 0 0 1 2 1.5L18 17" />
          <circle cx="8" cy="17" r="1.2" />
          <circle cx="16" cy="17" r="1.2" />
        </svg>
      );
    case 'leaf':
      return (
        <svg {...LINE_ICON_PROPS}>
          <path d="M11 20A7 7 0 0 1 4 13c0-5 4-9 16-9 0 8-3 16-9 16Z" />
          <path d="M4 20c5-5 8-7 12-9" />
        </svg>
      );
    case 'heart':
      return (
        <svg {...LINE_ICON_PROPS}>
          <path d="M20.8 6.6a5 5 0 0 0-8.8-2 5 5 0 0 0-8.8 2A5.4 5.4 0 0 0 4.6 12l7.4 8 7.4-8a5.4 5.4 0 0 0 1.4-5.4z" />
        </svg>
      );
    case 'book':
      return (
        <svg {...LINE_ICON_PROPS}>
          <path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z" />
          <path d="M4 19a2 2 0 0 1 2-2h12" />
        </svg>
      );
    case 'paw':
      return (
        <svg {...LINE_ICON_PROPS}>
          <circle cx="6" cy="10" r="1.7" />
          <circle cx="10" cy="6" r="1.7" />
          <circle cx="14" cy="6" r="1.7" />
          <circle cx="18" cy="10" r="1.7" />
          <path d="M8 16a4 4 0 0 1 8 0c0 2-1.5 3-4 3s-4-1-4-3z" />
        </svg>
      );
    case 'dots':
      return (
        <svg {...LINE_ICON_PROPS}>
          <circle cx="6" cy="12" r="1.4" />
          <circle cx="12" cy="12" r="1.4" />
          <circle cx="18" cy="12" r="1.4" />
        </svg>
      );
    case 'bed':
      return (
        <svg {...LINE_ICON_PROPS}>
          <path d="M3 18V8M3 14h18v4M21 18v-4a3 3 0 0 0-3-3h-7v3" />
          <circle cx="7" cy="12" r="1.5" />
        </svg>
      );
    case 'walk':
      return (
        <svg {...LINE_ICON_PROPS}>
          <circle cx="13" cy="4" r="1.6" />
          <path d="M9 21l2-6 2 2 2 5" />
          <path d="M8 11l3-3 3 2 3 1" />
        </svg>
      );
    case 'check':
      return (
        <svg {...LINE_ICON_PROPS}>
          <polyline points="5 12 10 17 19 7" />
        </svg>
      );
    default:
      return null;
  }
}

function Label({ children }) {
  return (
    <label className="block text-sm font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">
      {children}
    </label>
  );
}

function Field({ label, hint, children }) {
  return (
    <div>
      <Label>{label}</Label>
      {children}
      {hint && <div className="text-sm text-gray-500 mt-1.5">{hint}</div>}
    </div>
  );
}

// Read-only display of a labeled value. Used when the page is not in edit
// mode so the profile reads like a profile rather than a giant form.
function ViewField({ label, children, empty }) {
  const hasValue =
    children !== null && children !== undefined && children !== '' &&
    !(Array.isArray(children) && children.length === 0);
  return (
    <div>
      <Label>{label}</Label>
      <div className="text-sm text-gray-900 py-2.5 min-h-[1.5rem]">
        {hasValue ? children : <span className="text-gray-400">{empty || '—'}</span>}
      </div>
    </div>
  );
}

// Read-only chip strip: shows ONLY the chosen options as solid badges.
// Falls back to `empty` text when nothing is selected.
function ViewChips({ options, selected, lang, empty }) {
  const selectedArr = Array.isArray(selected) ? selected : (selected ? [selected] : []);
  const set = new Set(selectedArr);
  const chosen = options.filter(o => set.has(o.value));
  if (chosen.length === 0) {
    return <span className="text-sm text-gray-400">{empty || '—'}</span>;
  }
  return (
    <div className="flex flex-wrap gap-2">
      {chosen.map(o => (
        <span
          key={o.value}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#e6f5f3] text-[#006a62] text-sm font-semibold"
        >
          {o.iconKey ? <LineIcon name={o.iconKey} /> : null}
          {o[lang] || o.en || o.label}
        </span>
      ))}
    </div>
  );
}

// Chip row used for the new task/schedule/duration sections. `single` makes
// it a radio-style selector (compares scalar value), otherwise it's a
// multi-select that compares against an array.
function ProfileChipRow({ options, selected, onToggle, lang, single = false }) {
  const isOn = (v) => single ? selected === v : (Array.isArray(selected) && selected.includes(v));
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(opt => {
        const on = isOn(opt.value);
        const label = opt[lang] || opt.en || opt.label;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onToggle(opt.value)}
            className={`px-4 py-2 rounded-full text-sm font-semibold border transition-all ${
              on
                ? 'bg-[#006a62] text-white border-[#006a62] shadow-sm'
                : 'bg-white text-gray-700 border-gray-200 hover:border-[#006a62] hover:bg-[#e6f5f3]'
            }`}
          >
            {on ? '\u2713 ' : ''}{label}
          </button>
        );
      })}
    </div>
  );
}
