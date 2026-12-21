import { useState, useEffect, useCallback, useRef, useId } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import BrandWordmark from '@/components/BrandWordmark';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/router';

// Client-only: react-easy-crop touches `window`, and the cropper is only
// ever needed once the helper picks a file — keep it out of the SSR bundle.
const PhotoCropModal = dynamic(() => import('@/components/PhotoCropModal'), { ssr: false });
import { fetchProfile as fetchProfileApi, updateProfile as updateProfileApi } from '@/lib/api/helpers';
import { CATEGORIES, SKILLS_BY_CATEGORY, RATES, LANGUAGES, formatCategoryList as formatCategory } from '@/lib/constants/categories';
import { formatCity, formatAdditionalCities, toCitySlug } from '@/lib/constants/cities';
import { AVAILABILITY_LABELS, AVAILABILITY_VALUES } from '@/components/AvailabilityPill';

function formatLanguages(csv) {
  if (!csv) return '';
  return String(csv)
    .split(/[,]+/)
    .map(s => s.trim())
    .filter(Boolean)
    .map(slug => {
      const l = LANGUAGES.find(x => x.value === slug);
      return l ? l.label : slug;
    })
    .join(', ');
}

function formatRate(slug, lang) {
  if (!slug) return '';
  const r = RATES.find(x => x.value === slug);
  return r ? (r[lang] || r.en) : slug;
}

function formatSkills(csv, category, lang) {
  if (!csv) return '';
  const cats = String(category || '').split(/[,]+/).map(c => c.trim()).filter(Boolean);
  const pool = cats.flatMap(c => SKILLS_BY_CATEGORY[c] || []);
  return String(csv)
    .split(/[,]+/)
    .map(s => s.trim())
    .filter(Boolean)
    .map(slug => {
      const skill = pool.find(p => p.value === slug);
      return skill ? (skill[lang] || skill.en) : slug;
    })
    .join(', ');
}
import { logout } from '@/lib/api/auth-client';
import { useLang } from '@/pages/_app';
import { fetchDocuments, uploadDocument, deleteDocument } from '@/lib/api/documents';
import { fetchReferences, addReference, updateReference, deleteReference } from '@/lib/api/references';
import { fetchConversations, fetchMessages, fetchOlderMessages, sendMessage, markAsRead, startConversationAsHelper, deleteConversation, archiveConversation } from '@/lib/api/messages';
import { fetchSettings } from '@/lib/api/settings';
import { fetchEmployers } from '@/lib/api/employers';
import { matchingEmployersFor } from '@/lib/matching';
import { CITIES, CITY_OPTIONS, THAI_PROVINCES, MAX_ADDITIONAL_CITIES, parseAdditionalCities } from '@/lib/constants/cities';
import AreaPicker from '@/components/AreaPicker';
import AreaFilter from '@/components/AreaFilter';
import { areaFilterMatches } from '@/lib/constants/areas';
import { WP_STATUS_OPTIONS, WP_PUBLIC_BADGES, formatWpStatus } from '@/lib/constants/work-permit';
import { NATIONALITY_OPTIONS, formatNationality } from '@/lib/constants/nationalities';
import { GENDER_OPTIONS, formatGender } from '@/lib/constants/gender';
import { HELPER_DURATIONS, parseDurations, formatDurations } from '@/lib/constants/durations';
import WorkPermitNotice from '@/components/WorkPermitNotice';
import { jobDetailEntries } from '@/lib/constants/employer';
import ConversationList from '@/components/messaging/ConversationList';
import ConversationDetail from '@/components/messaging/ConversationDetail';
import EmployerProfileModal from '@/components/messaging/EmployerProfileModal';
import OutcomeReasonModal, { counterpartiesForOutcome } from '@/components/OutcomeReasonModal';
import PushNotificationToggle from '@/components/PushNotificationToggle';
import MatchPanel from '@/components/MatchPanel';
import PushNotificationBanner from '@/components/PushNotificationBanner';
import AndroidAppBanner from '@/components/AndroidAppBanner';
import PhoneVerificationCard from '@/components/PhoneVerificationCard';
import InviteFriendCard from '@/components/InviteFriendCard';
import { readableText } from '@/lib/recent-helpers-display';

const T = {
  en: {
    page_title: 'Dashboard – ThaiHelper',
    loading: 'Loading your dashboard...',
    logout: 'Log Out',
    // Tabs
    tab_dashboard: 'Dashboard',
    tab_messages: 'Messages',
    tab_profile: 'Profile',
    // Nav
    nav_help: 'Help',
    menu_profile: 'Profile',
    menu_settings: 'Settings',
    menu_directory: 'Expert Directory',
    // Availability toggle
    avail_title: 'Your availability',
    avail_subtitle: 'Tell families whether they can contact you about work.',
    avail_hint_available: 'Families can see your profile and message you about jobs.',
    avail_hint_open_to_offers: 'Still listed, badged “Open to offers” — families can message you.',
    avail_hint_working: 'Still listed, badged “Working” — families can still message you.',
    avail_hint_hidden: 'Your profile is hidden from families. No new messages and no emails. Switch back to “Looking for work” whenever you need a job again.',
    avail_hidden_banner: 'Your profile is hidden — families can’t see you or message you, and we won’t email you. Your account and your messages stay saved. Tap “Looking for work” above to go back online any time.',
    notify_title: 'Email notifications',
    notify_label: 'Email me when I receive a new message',
    notify_hint: 'We\'ll email you when an employer writes to you. Unsubscribe any time from the link in every email.',
    notify_saving: 'Saving…',
    notify_saved: 'Saved',
    menu_dashboard: 'Dashboard',
    // Dashboard
    dash_hi_morning: 'Good morning',
    dash_hi_afternoon: 'Good afternoon',
    dash_hi_evening: 'Good evening',
    dash_subtitle_live: 'Your profile is live — families can find you right now.',
    dash_subtitle_incomplete: 'Almost there — finish your profile so families can discover you.',
    dash_status: 'Profile Status',
    dash_status_active: 'Live',
    dash_status_review: 'Under Review',
    dash_stat_messages: 'Messages',
    dash_stat_documents: 'Documents',
    dash_stat_references: 'References',
    dash_stat_unread: 'unread',
    dash_tip_title: 'Profile completeness',
    dash_tip_text: 'Helpers with complete profiles (photo, bio, certificates) get 3× more contact requests from families.',
    dash_tip_btn: 'Edit Profile',
    dash_promo_title: 'Get noticed faster',
    dash_promo_tip1: 'Add a friendly profile photo',
    dash_promo_tip2: 'Write a short bio about yourself',
    dash_promo_tip3: 'Upload certificates & references',
    dash_promo_cta: 'Improve my profile',
    // Messages
    msg_title: 'Your Messages',
    msg_empty_icon: '💬',
    msg_empty_title: 'No messages yet',
    msg_empty_text: 'When families contact you, their messages will appear here.',
    msg_coming_title: 'Coming Soon',
    msg_coming_features: [
      'Direct messages from families',
      'Job offers and interview requests',
      'Schedule coordination',
      'Push notifications',
    ],
    // Profile
    verified: 'Verified',
    not_verified: 'Not verified',
    verify_banner: 'Please check your email and click the verification link to activate your profile.',
    verify_resend: 'Resend email',
    ref_label: 'Ref',
    edit_btn: 'Edit Profile',
    save_btn: 'Save Changes',
    saving: 'Saving...',
    cancel_btn: 'Cancel',
    saved_msg: 'Profile updated successfully!',
    error_save: 'Failed to save changes. Please try again.',
    section_personal: 'Personal Information',
    section_work: 'Work & Experience',
    section_contact: 'Contact Information',
    label_name: 'Name',
    label_age: 'Age',
    label_city: 'City',
    label_area: 'Area / District',
    label_extra_cities: 'Also available in',
    extra_cities_hint: 'Optional — pick up to 5 other locations.',
    extra_cities_max: 'Maximum 5 additional locations.',
    label_category: 'Category',
    label_skills: 'Skills',
    label_experience: 'Experience',
    label_languages: 'Languages',
    label_wp: 'Work Permit Status',
    wp_optional: '(optional)',
    wp_ph: '— Select if you wish —',
    wp_hint: 'This is optional. Your answer is only used to help families find you.',
    label_gender: 'Gender',
    gender_ph: '— Select —',
    gender_hint: 'Families often search specifically for a woman or a man for a role — this helps them find you.',
    label_nationality: 'Nationality',
    nat_ph: '— Select nationality —',
    nat_hint: 'Used to determine work permit needs and to help families find the right match.',
    label_rate: 'Hourly Rate',
    label_durations: 'Job lengths you accept',
    dur_hint: 'Families filter by this — tick every length you would take.',
    label_education: 'Education',
    label_certificates: 'Certificates',
    label_bio: 'About Me',
    label_phone: 'Phone',
    label_whatsapp: 'WhatsApp',
    label_email: 'Email',
    photo_size_err: 'Photo must be smaller than 5 MB.',
    crop_title: 'Position your photo',
    crop_hint: 'Drag and zoom so your face is centred in the circle.',
    crop_zoom: 'Zoom',
    crop_cancel: 'Cancel',
    crop_confirm: 'Use photo',
    not_set: 'Not set',
    yes: 'Yes',
    no: 'No',
    chars: 'characters',
    login_required: 'Please log in to view your dashboard.',
    login_btn: 'Go to Login',
    back_home: '← Back to home',
    // Documents
    doc_title: 'Documents & Certificates',
    doc_upload: 'Upload Document',
    doc_uploading: 'Uploading...',
    doc_empty: 'Upload certificates, IDs or reference letters to strengthen your profile.',
    doc_type_certificate: 'Certificate',
    doc_type_id: 'ID Document',
    doc_type_reference: 'Reference Letter',
    doc_type_resume: 'CV / Resume',
    doc_type_other: 'Other',
    doc_delete_confirm: 'Delete this document?',
    doc_max_size: 'Max 10 MB · PDF, JPG, PNG, WEBP',
    // References
    ref_title: 'Professional References',
    ref_add: 'Add Reference',
    ref_empty: 'Add references from previous employers to build trust with families.',
    ref_name: 'Name',
    ref_relationship: 'Relationship',
    ref_contact: 'Contact Info',
    ref_text: 'Reference Text',
    ref_rel_employer: 'Employer',
    ref_rel_colleague: 'Colleague',
    ref_rel_trainer: 'Trainer',
    ref_rel_other: 'Other',
    ref_save: 'Save',
    ref_cancel: 'Cancel',
    ref_delete_confirm: 'Delete this reference?',
    // Messaging
    msg_no_conv: 'No conversations yet',
    msg_no_conv_text: 'When families contact you, their messages will appear here.',
    msg_back: 'Back',
    msg_placeholder: 'Type a message...',
    msg_send: 'Send',
    msg_show_original: 'Show original',
    msg_show_translated: 'Show translated',
    msg_join_video_call: 'Join video call',
    msg_offplatform_title: 'Keep the job details in this chat',
    msg_offplatform_body: 'Swapping phone numbers is allowed. But what you agree somewhere else leaves no record here, so neither of you can show later what was promised — and we cannot help if something goes wrong. Keep offers, rates and dates in the chat.',
    msg_offplatform_confirm_title: 'You are sharing contact details',
    msg_offplatform_confirm_body: 'That is allowed, and many people do it. Just keep the job itself — rates, dates and what you agree — in this chat, so you both have a record of it.',
    msg_offplatform_confirm_send: 'Send',
    msg_offplatform_confirm_cancel: 'Keep it in the chat',
    msg_unread: 'unread',
    msg_translation_failed: '',
    msg_too_long: 'Message is too long (max {n} characters).',
    msg_send_error: 'Failed to send message. Please try again.',
    msg_delete_error: 'Could not delete the conversation. Please try again.',
    msg_load_older: 'Load older messages',
    msg_loading_older: 'Loading…',
    err_profile_hidden: 'Your profile is hidden, so you can’t start new chats. Your existing conversations still work. Make your profile visible again to contact families.',
    msg_empty_title: 'Say hi to {name} 👋',
    msg_empty_hint: 'Send your first reply to get the conversation started.',
    msg_delete: 'Delete conversation',
    msg_read: 'Read',
    msg_sent: 'Sent',
    msg_open_maps: 'Open in Maps',
    msg_archive: 'Archive',
    msg_unarchive: 'Back to inbox',
    msg_archived: 'Archived',
    msg_archive_error: 'Could not archive the conversation. Please try again.',
    msg_delete_confirm: 'Delete?',
    msg_delete_yes: 'Yes',
    msg_delete_no: 'No',
    msg_contact_blocked: 'For your safety, please don\'t share phone numbers, emails or links in messages. Keep the conversation here — both sides are protected this way.',
    msg_verify_required_title: 'Verify your email to start messaging',
    msg_verify_required_body: 'Your profile will only show up to families once your email is verified — and then you can also send messages.',
    err_contact_spam: 'For safety, contact details can only be shared in a limited number of chats. Please contact support if you need this raised.',
    err_blocked_contact: 'This contact detail belongs to an account we blocked for scam activity, so your message was not sent. If you meant to share your own LINE or phone number, please check you copied the right one.',
    // Says the family cannot be reached, never that it is blocked or
    // suspended — another account's moderation state is not hers to receive.
    // Not her fault and not her problem to fix, so it does not ask her to do
    // anything: it just stops her waiting for a reply that cannot come.
    err_recipient_unavailable: 'This family cannot receive messages at the moment, so your message was not sent. It is nothing to do with you — you may get a reply later if they come back.',
    err_outreach_limit: 'You have started a lot of new chats recently. To keep everyone safe, please continue in your existing conversations for now. Contact support if you need this raised.',
    err_outreach_limit_phone: 'You have started a lot of new chats recently. Verifying your phone number raises this limit — scroll down to “Phone verification” on this page, it takes two minutes.',
    msg_verify_resend: 'Resend verification email',
    msg_verify_resent: 'Verification email sent — please check your inbox.',
    msg_verify_resend_error: 'Could not resend the email. Please try again later.',
    msg_quick_replies_label: 'Quick replies',
    msg_quick_reply_1: 'Hi! I saw the job and I\'m very interested in helping your family. Could you tell me more about what you\'re looking for?',
    msg_quick_reply_2: 'Hi! I\'m available and ready to help. Could you tell me about the schedule and start date you have in mind?',
    msg_quick_reply_3: 'Hi! Thank you for your post. I have experience working with families in Thailand and I\'d love to hear more about you and the work you need.',
    // Browse employers
    tab_browse: 'Browse',
    match_panel_title: 'Families looking for you',
    match_panel_sub: 'They need the work you do, in a city you work in. You write the first message.',
    match_panel_hint: 'Jobs are never added to your profile — you reach a family by messaging them.',
    match_panel_empty: 'No family matches your profile right now',
    match_panel_empty_sub: 'New families register every day. We email you as soon as one is looking for what you do.',
    match_panel_see_all: 'See all {n}',
    match_panel_looking: 'Looking for',
    match_filter_mine: 'Only families that match me',
    browse_title: 'Browse Employers',
    browse_results: 'employers found',
    browse_no_results: 'No employers found',
    browse_no_results_sub: 'Check back soon — new employers register every day.',
    browse_filter_title: 'Filters',
    browse_filter_city: 'All Cities',
    browse_filter_city_label: 'City',
    browse_filter_looking_label: 'Looking For',
    browse_filter_looking_all: 'All Types',
    browse_filter_area_label: 'Area',
    browse_filter_area_ph: 'Search by area...',
    browse_filter_reset: 'Reset filters',
    browse_filter_show: 'Filters',
    browse_filter_show_results: 'Show {n} results',
    browse_card_looking: 'Looking for',
    browse_card_arrangement: 'Arrangement',
    browse_card_age_pref: 'Preferred age',
    browse_card_message: 'Send Message',
    browse_card_messaging: 'Opening...',
    browse_card_register: 'Register as Helper to Contact',
    browse_live_in: 'Live-in',
    browse_live_out: 'Live-out',
    browse_either: 'Either',
    emp_profile_title: 'Employer',
    emp_profile_description: 'Job Description',
    emp_profile_jobs: 'Jobs',
    profile_location: 'Location',
  },
  th: {
    page_title: 'แดชบอร์ด – ThaiHelper',
    loading: 'กำลังโหลดแดชบอร์ด...',
    logout: 'ออกจากระบบ',
    tab_dashboard: 'แดชบอร์ด',
    tab_messages: 'ข้อความ',
    tab_profile: 'โปรไฟล์',
    nav_help: 'ช่วยเหลือ',
    menu_profile: 'โปรไฟล์',
    menu_settings: 'ตั้งค่า',
    menu_directory: 'รายชื่อผู้เชี่ยวชาญ',
    avail_title: 'สถานะของคุณในขณะนี้',
    avail_subtitle: 'บอกครอบครัวว่าตอนนี้ติดต่อคุณเรื่องงานได้หรือไม่',
    avail_hint_available: 'ครอบครัวเห็นโปรไฟล์ของคุณและส่งข้อความเรื่องงานถึงคุณได้',
    avail_hint_open_to_offers: 'ยังแสดงอยู่พร้อมป้าย “เปิดรับข้อเสนอ” ครอบครัวยังส่งข้อความถึงคุณได้',
    avail_hint_working: 'ยังแสดงอยู่พร้อมป้าย “มีงานแล้ว” ครอบครัวยังส่งข้อความถึงคุณได้',
    avail_hint_hidden: 'โปรไฟล์ของคุณถูกซ่อนจากครอบครัวแล้ว จะไม่มีข้อความใหม่และไม่มีอีเมลถึงคุณ เมื่อต้องการหางานอีกครั้ง กดปุ่ม “กำลังหางาน” ได้ทุกเมื่อ',
    avail_hidden_banner: 'โปรไฟล์ของคุณถูกซ่อนอยู่ — ครอบครัวจะไม่เห็นคุณ ส่งข้อความถึงคุณไม่ได้ และเราจะไม่ส่งอีเมลหาคุณ บัญชีและข้อความของคุณยังถูกเก็บไว้ทั้งหมด เมื่ออยากหางานอีกครั้ง เพียงกด “กำลังหางาน” ด้านบน',
    notify_title: 'การแจ้งเตือนทางอีเมล',
    notify_label: 'ส่งอีเมลหาฉันเมื่อได้รับข้อความใหม่',
    notify_hint: 'เราจะส่งอีเมลเมื่อมีนายจ้างส่งข้อความถึงคุณ ยกเลิกได้ทุกเมื่อจากลิงก์ในทุกอีเมล',
    notify_saving: 'กำลังบันทึก…',
    notify_saved: 'บันทึกแล้ว',
    menu_dashboard: 'แดชบอร์ด',
    dash_hi_morning: 'อรุณสวัสดิ์',
    dash_hi_afternoon: 'สวัสดีตอนบ่าย',
    dash_hi_evening: 'สวัสดีตอนเย็น',
    dash_subtitle_live: 'โปรไฟล์ของคุณเปิดใช้งานแล้ว — ครอบครัวสามารถค้นหาคุณได้ทันที',
    dash_subtitle_incomplete: 'ใกล้เสร็จแล้ว — ทำโปรไฟล์ให้สมบูรณ์เพื่อให้ครอบครัวค้นพบคุณ',
    dash_status: 'สถานะโปรไฟล์',
    dash_status_active: 'เปิดใช้งาน',
    dash_status_review: 'กำลังตรวจสอบ',
    dash_stat_messages: 'ข้อความ',
    dash_stat_documents: 'เอกสาร',
    dash_stat_references: 'ข้อมูลอ้างอิง',
    dash_stat_unread: 'ยังไม่ได้อ่าน',
    dash_tip_title: 'ความสมบูรณ์ของโปรไฟล์',
    dash_tip_text: 'ผู้ช่วยที่มีโปรไฟล์สมบูรณ์ (รูปภาพ, เกี่ยวกับตัวเอง, ใบรับรอง) ได้รับการติดต่อจากครอบครัวมากขึ้น 3 เท่า',
    dash_tip_btn: 'แก้ไขโปรไฟล์',
    dash_promo_title: 'ทำให้คุณโดดเด่นเร็วขึ้น',
    dash_promo_tip1: 'เพิ่มรูปโปรไฟล์ที่เป็นมิตร',
    dash_promo_tip2: 'เขียนแนะนำตัวสั้นๆ เกี่ยวกับคุณ',
    dash_promo_tip3: 'อัปโหลดใบรับรองและข้อมูลอ้างอิง',
    dash_promo_cta: 'ปรับปรุงโปรไฟล์ของฉัน',
    msg_title: 'ข้อความของคุณ',
    msg_empty_icon: '💬',
    msg_empty_title: 'ยังไม่มีข้อความ',
    msg_empty_text: 'เมื่อครอบครัวติดต่อคุณ ข้อความจะปรากฏที่นี่',
    msg_coming_title: 'เร็วๆ นี้',
    msg_coming_features: [
      'ข้อความโดยตรงจากครอบครัว',
      'ข้อเสนองานและคำขอสัมภาษณ์',
      'การนัดหมายตารางเวลา',
      'การแจ้งเตือนแบบพุช',
    ],
    verified: 'ยืนยันแล้ว',
    not_verified: 'ยังไม่ยืนยัน',
    verify_banner: 'กรุณาตรวจสอบอีเมลของคุณและคลิกลิงก์ยืนยันเพื่อเปิดใช้งานโปรไฟล์',
    verify_resend: 'ส่งอีเมลอีกครั้ง',
    ref_label: 'อ้างอิง',
    edit_btn: 'แก้ไขโปรไฟล์',
    save_btn: 'บันทึกการเปลี่ยนแปลง',
    saving: 'กำลังบันทึก...',
    cancel_btn: 'ยกเลิก',
    saved_msg: 'อัปเดตโปรไฟล์เรียบร้อย!',
    error_save: 'บันทึกไม่สำเร็จ กรุณาลองใหม่',
    section_personal: 'ข้อมูลส่วนตัว',
    section_work: 'การทำงานและประสบการณ์',
    section_contact: 'ข้อมูลติดต่อ',
    label_name: 'ชื่อ',
    label_age: 'อายุ',
    label_city: 'เมือง',
    label_area: 'ย่าน / เขต',
    label_extra_cities: 'ทำงานในพื้นที่อื่นด้วย',
    extra_cities_hint: 'ไม่บังคับ — เลือกได้สูงสุด 5 พื้นที่',
    extra_cities_max: 'เลือกได้สูงสุด 5 พื้นที่',
    label_category: 'ประเภท',
    label_skills: 'ทักษะ',
    label_experience: 'ประสบการณ์',
    label_languages: 'ภาษา',
    label_wp: 'สถานะใบอนุญาตทำงาน',
    wp_optional: '(ไม่บังคับ)',
    wp_ph: '— เลือกหากต้องการ —',
    wp_hint: 'ไม่บังคับ คำตอบของคุณจะใช้เพื่อช่วยให้ครอบครัวค้นพบคุณเท่านั้น',
    label_gender: 'เพศ',
    gender_ph: '— เลือก —',
    gender_hint: 'ครอบครัวมักค้นหาผู้หญิงหรือผู้ชายสำหรับงานนั้นโดยเฉพาะ ข้อมูลนี้ช่วยให้พวกเขาพบคุณ',
    label_nationality: 'สัญชาติ',
    nat_ph: '— เลือกสัญชาติ —',
    nat_hint: 'ใช้เพื่อพิจารณาความจำเป็นของใบอนุญาตทำงาน และช่วยให้ครอบครัวหาผู้ช่วยที่เหมาะกับตน',
    label_rate: 'ค่าจ้างต่อชั่วโมง',
    label_durations: 'ระยะเวลางานที่คุณรับ',
    dur_hint: 'ครอบครัวใช้ข้อนี้กรองการค้นหา — เลือกทุกระยะเวลาที่คุณรับได้',
    label_education: 'การศึกษา',
    label_certificates: 'ใบรับรอง',
    label_bio: 'เกี่ยวกับฉัน',
    label_phone: 'เบอร์โทร',
    label_whatsapp: 'WhatsApp',
    label_email: 'อีเมล',
    photo_size_err: 'รูปภาพต้องมีขนาดไม่เกิน 5 MB',
    crop_title: 'จัดตำแหน่งรูปของคุณ',
    crop_hint: 'เลื่อนและซูมให้ใบหน้าอยู่กลางวงกลม',
    crop_zoom: 'ซูม',
    crop_cancel: 'ยกเลิก',
    crop_confirm: 'ใช้รูปนี้',
    not_set: 'ไม่ได้ระบุ',
    yes: 'ใช่',
    no: 'ไม่',
    chars: 'ตัวอักษร',
    login_required: 'กรุณาเข้าสู่ระบบเพื่อดูแดชบอร์ด',
    login_btn: 'ไปหน้าเข้าสู่ระบบ',
    back_home: '← กลับหน้าแรก',
    // Documents
    doc_title: 'เอกสารและใบรับรอง',
    doc_upload: 'อัปโหลดเอกสาร',
    doc_uploading: 'กำลังอัปโหลด...',
    doc_empty: 'อัปโหลดใบรับรอง, บัตรประจำตัว หรือจดหมายอ้างอิงเพื่อเสริมโปรไฟล์ของคุณ',
    doc_type_certificate: 'ใบรับรอง',
    doc_type_id: 'เอกสารประจำตัว',
    doc_type_reference: 'จดหมายอ้างอิง',
    doc_type_resume: 'ประวัติย่อ (CV)',
    doc_type_other: 'อื่นๆ',
    doc_delete_confirm: 'ลบเอกสารนี้?',
    doc_max_size: 'สูงสุด 10 MB · PDF, JPG, PNG, WEBP',
    // References
    ref_title: 'ข้อมูลอ้างอิงจากการทำงาน',
    ref_add: 'เพิ่มข้อมูลอ้างอิง',
    ref_empty: 'เพิ่มข้อมูลอ้างอิงจากนายจ้างเดิมเพื่อสร้างความน่าเชื่อถือ',
    ref_name: 'ชื่อ',
    ref_relationship: 'ความสัมพันธ์',
    ref_contact: 'ข้อมูลติดต่อ',
    ref_text: 'ข้อความอ้างอิง',
    ref_rel_employer: 'นายจ้าง',
    ref_rel_colleague: 'เพื่อนร่วมงาน',
    ref_rel_trainer: 'ผู้ฝึกอบรม',
    ref_rel_other: 'อื่นๆ',
    ref_save: 'บันทึก',
    ref_cancel: 'ยกเลิก',
    ref_delete_confirm: 'ลบข้อมูลอ้างอิงนี้?',
    // Messaging
    msg_no_conv: 'ยังไม่มีการสนทนา',
    msg_no_conv_text: 'เมื่อครอบครัวติดต่อคุณ ข้อความจะปรากฏที่นี่',
    msg_back: 'กลับ',
    msg_placeholder: 'พิมพ์ข้อความ...',
    msg_send: 'ส่ง',
    msg_show_original: 'แสดงต้นฉบับ',
    msg_show_translated: 'แสดงคำแปล',
    msg_join_video_call: 'เข้าร่วมวิดีโอคอล',
    msg_offplatform_title: 'เก็บรายละเอียดงานไว้ในแชทนี้',
    msg_offplatform_body: 'การแลกเบอร์โทรศัพท์กันทำได้ตามปกติ แต่สิ่งที่ตกลงกันนอกแอปจะไม่มีบันทึกไว้ที่นี่ ทั้งสองฝ่ายจึงไม่สามารถยืนยันภายหลังได้ว่าตกลงอะไรกันไว้ และเราไม่สามารถช่วยเหลือได้หากเกิดปัญหา กรุณาพูดคุยเรื่องข้อเสนองาน ค่าจ้าง และวันทำงานในแชทนี้',
    msg_offplatform_confirm_title: 'คุณกำลังแชร์ข้อมูลติดต่อ',
    msg_offplatform_confirm_body: 'ทำได้ตามปกติ และหลายคนก็ทำ เพียงขอให้พูดคุยรายละเอียดงาน ค่าจ้าง วันทำงาน และข้อตกลงต่าง ๆ ไว้ในแชทนี้ เพื่อให้ทั้งสองฝ่ายมีบันทึกไว้เป็นหลักฐาน',
    msg_offplatform_confirm_send: 'ส่ง',
    msg_offplatform_confirm_cancel: 'คุยต่อในแชท',
    msg_unread: 'ยังไม่ได้อ่าน',
    msg_translation_failed: '',
    msg_too_long: 'ข้อความยาวเกินไป (สูงสุด {n} ตัวอักษร)',
    msg_send_error: 'ส่งข้อความไม่สำเร็จ กรุณาลองอีกครั้ง',
    msg_delete_error: 'ไม่สามารถลบการสนทนาได้ กรุณาลองอีกครั้ง',
    msg_load_older: 'โหลดข้อความเก่ากว่านี้',
    msg_loading_older: 'กำลังโหลด…',
    err_profile_hidden: 'โปรไฟล์ของคุณถูกซ่อนอยู่ จึงเริ่มแชทใหม่ไม่ได้ การสนทนาที่มีอยู่ยังใช้งานได้ กรุณาเปิดโปรไฟล์ให้แสดงอีกครั้งเพื่อติดต่อครอบครัว',
    msg_empty_title: 'ทักทาย {name} กันเถอะ 👋',
    msg_empty_hint: 'ส่งข้อความตอบกลับแรกเพื่อเริ่มการสนทนา',
    msg_delete: 'ลบบทสนทนา',
    msg_read: 'อ่านแล้ว',
    msg_sent: 'ส่งแล้ว',
    msg_open_maps: 'เปิดในแผนที่',
    msg_archive: 'เก็บถาวร',
    msg_unarchive: 'ย้ายกลับไปที่กล่องข้อความ',
    msg_archived: 'ที่เก็บถาวร',
    msg_archive_error: 'เก็บบทสนทนาถาวรไม่สำเร็จ กรุณาลองอีกครั้ง',
    msg_delete_confirm: 'ลบ?',
    msg_delete_yes: 'ใช่',
    msg_delete_no: 'ไม่',
    msg_contact_blocked: 'เพื่อความปลอดภัยของคุณ กรุณาอย่าแชร์เบอร์โทร อีเมล หรือลิงก์ในข้อความ การสนทนาควรอยู่ที่นี่ ทั้งสองฝ่ายจะได้รับการคุ้มครอง',
    msg_verify_required_title: 'ยืนยันอีเมลเพื่อเริ่มส่งข้อความ',
    msg_verify_required_body: 'โปรไฟล์ของคุณจะปรากฏต่อครอบครัวเมื่อยืนยันอีเมลแล้วเท่านั้น จากนั้นคุณจะส่งข้อความได้ด้วย',
    err_contact_spam: 'เพื่อความปลอดภัย สามารถแบ่งปันข้อมูลติดต่อได้ในจำนวนแชทที่จำกัด หากต้องการเพิ่มวงเงิน กรุณาติดต่อทีมงาน',
    err_blocked_contact: 'ข้อมูลติดต่อนี้เป็นของบัญชีที่เราระงับไปเนื่องจากพฤติกรรมหลอกลวง ระบบจึงไม่ได้ส่งข้อความของคุณ หากคุณต้องการแชร์ LINE หรือเบอร์โทรของคุณเอง กรุณาตรวจสอบว่าคัดลอกมาถูกต้อง',
    err_recipient_unavailable: 'ขณะนี้ครอบครัวนี้ไม่สามารถรับข้อความได้ ระบบจึงไม่ได้ส่งข้อความของคุณ ไม่ใช่ความผิดของคุณ หากเขากลับมา คุณอาจได้รับคำตอบภายหลัง',
    err_outreach_limit: 'คุณเริ่มแชทใหม่จำนวนมากในช่วงนี้ เพื่อความปลอดภัยของทุกคน กรุณาสนทนาต่อในแชทที่มีอยู่ก่อน หากต้องการเพิ่มวงเงิน กรุณาติดต่อทีมงาน',
    err_outreach_limit_phone: 'คุณเริ่มแชทใหม่จำนวนมากในช่วงนี้ การยืนยันเบอร์โทรศัพท์จะเพิ่มวงเงินนี้ เลื่อนลงไปที่หัวข้อ “Phone verification” ในหน้านี้ ใช้เวลาสองนาที',
    msg_verify_resend: 'ส่งอีเมลยืนยันอีกครั้ง',
    msg_verify_resent: 'ส่งอีเมลยืนยันแล้ว กรุณาตรวจสอบกล่องจดหมายของคุณ',
    msg_verify_resend_error: 'ส่งอีเมลไม่สำเร็จ กรุณาลองอีกครั้งภายหลัง',
    msg_quick_replies_label: 'ข้อความสำเร็จรูป',
    msg_quick_reply_1: 'สวัสดีค่ะ ฉันเห็นประกาศงานแล้วและสนใจที่จะช่วยเหลือครอบครัวของคุณ ขอทราบรายละเอียดเพิ่มเติมเกี่ยวกับสิ่งที่คุณกำลังมองหาได้ไหมคะ',
    msg_quick_reply_2: 'สวัสดีค่ะ ฉันว่างและพร้อมช่วยเหลือ ขอทราบเกี่ยวกับตารางเวลาและวันที่เริ่มงานที่คุณคิดไว้ได้ไหมคะ',
    msg_quick_reply_3: 'สวัสดีค่ะ ขอบคุณสำหรับโพสต์ของคุณ ฉันมีประสบการณ์ทำงานกับครอบครัวในประเทศไทยและอยากทราบเพิ่มเติมเกี่ยวกับคุณและงานที่ต้องการค่ะ',
    // Browse employers
    tab_browse: 'ค้นหา',
    match_panel_title: 'ครอบครัวที่กำลังมองหาคุณ',
    match_panel_sub: 'พวกเขาต้องการงานที่คุณทำ ในจังหวัดที่คุณทำงาน คุณเป็นคนส่งข้อความก่อน',
    match_panel_hint: 'งานจะไม่ถูกเพิ่มเข้าไปในโปรไฟล์ของคุณ — คุณติดต่อครอบครัวได้ด้วยการส่งข้อความ',
    match_panel_empty: 'ตอนนี้ยังไม่มีครอบครัวที่ตรงกับโปรไฟล์ของคุณ',
    match_panel_empty_sub: 'มีครอบครัวใหม่สมัครทุกวัน เราจะส่งอีเมลแจ้งคุณทันทีที่มีครอบครัวต้องการงานที่คุณทำ',
    match_panel_see_all: 'ดูทั้งหมด {n} ครอบครัว',
    match_panel_looking: 'กำลังหา',
    match_filter_mine: 'เฉพาะครอบครัวที่ตรงกับฉัน',
    browse_title: 'ค้นหานายจ้าง',
    browse_results: 'นายจ้างที่พบ',
    browse_no_results: 'ไม่พบนายจ้าง',
    browse_no_results_sub: 'กลับมาดูอีกครั้ง — มีนายจ้างใหม่ลงทะเบียนทุกวัน',
    browse_filter_title: 'ตัวกรอง',
    browse_filter_city: 'ทุกจังหวัด',
    browse_filter_city_label: 'จังหวัด',
    browse_filter_looking_label: 'กำลังหา',
    browse_filter_looking_all: 'ทุกประเภท',
    browse_filter_area_label: 'ย่าน',
    browse_filter_area_ph: 'ค้นหาตามย่าน...',
    browse_filter_reset: 'ล้างตัวกรอง',
    browse_filter_show: 'ตัวกรอง',
    browse_filter_show_results: 'แสดง {n} รายการ',
    browse_card_looking: 'กำลังหา',
    browse_card_arrangement: 'รูปแบบ',
    browse_card_age_pref: 'อายุที่ต้องการ',
    browse_card_message: 'ส่งข้อความ',
    browse_card_messaging: 'กำลังเปิด...',
    browse_card_register: 'ลงทะเบียนเป็นผู้ช่วยเพื่อติดต่อ',
    browse_live_in: 'อยู่ประจำ',
    browse_live_out: 'ไป-กลับ',
    browse_either: 'ทั้งสองแบบ',
    emp_profile_title: 'นายจ้าง',
    emp_profile_description: 'รายละเอียดงาน',
    emp_profile_jobs: 'งานที่เปิดรับ',
    profile_location: 'สถานที่',
  },
  my: {
    page_title: "ဒိုင်ခွက် – ThaiHelper",
    loading: "သင့်ဒက်ရှ်ဘုတ်ကို တင်နေသည်...",
    logout: "ထွက်ရန်",
    // Tabs
    tab_dashboard: "ဒက်ရှ်ဘုတ်",
    tab_messages: "မက်ဆေ့ချ်များ",
    tab_profile: "ပရိုဖိုင်",
    // Nav
    nav_help: "ကူညီကြပါ",
    menu_profile: "ပရိုဖိုင်",
    menu_settings: "ဆက်တင်များ",
    menu_directory: "ကျွမ်းကျင်သူလမ်းညွှန်",
    // Availability toggle
    avail_title: "သင့်ရရှိနိုင်မှု",
    avail_subtitle: "အလုပ်နဲ့ပတ်သက်ပြီး မိသားစုတွေကို ဆက်သွယ်လို့ရမလားဆိုတာ ပြောပြပါ။",
    avail_hint_available: "မိသားစုများသည် သင့်ပရိုဖိုင်ကို မြင်နိုင်ပြီး အလုပ်အကိုင်များအကြောင်း မက်ဆေ့ချ်ပို့နိုင်ပါသည်။",
    avail_hint_open_to_offers: "“ကမ်းလှမ်းချက်များကို ဖွင့်လှစ်ထားပါသည်” ဟု အမှတ်အသားပြုထားဆဲဖြစ်ပြီး မိသားစုများက သင့်ထံ မက်ဆေ့ချ်ပို့နိုင်ပါသည်။",
    avail_hint_working: "“အလုပ်လုပ်နေသည်” ဟု စာရင်းသွင်းထားဆဲဖြစ်ပြီး တံဆိပ်ကပ်ထားဆဲဖြစ်သည် — မိသားစုများသည် သင့်ထံ မက်ဆေ့ခ်ျပို့နိုင်ဆဲဖြစ်သည်။",
    avail_hint_hidden: "မိသားစုများထံမှ သင့်ပရိုဖိုင်ကို ဝှက်ထားသည်။ မက်ဆေ့ချ်အသစ်များနှင့် အီးမေးလ်များ မရှိပါ။ အလုပ်တစ်ခု ထပ်မံလိုအပ်သည့်အခါတိုင်း \"အလုပ်ရှာဖွေနေသည်\" သို့ ပြန်ပြောင်းပါ။",
    avail_hidden_banner: "သင့်ပရိုဖိုင်ကို ဝှက်ထားသည် — မိသားစုများက သင့်ကို မမြင်နိုင်၊ မက်ဆေ့ချ်ပို့၍မရပါ၊ ထို့အပြင် ကျွန်ုပ်တို့သည်လည်း အီးမေးလ်ပို့မည်မဟုတ်ပါ။ သင့်အကောင့်နှင့် သင့်မက်ဆေ့ချ်များကို သိမ်းဆည်းထားမည်ဖြစ်သည်။ အချိန်မရွေး အွန်လိုင်းပြန်ဝင်ရန် အထက်ပါ “အလုပ်ရှာဖွေနေသည်” ကို နှိပ်ပါ။",
    notify_title: "အီးမေးလ်အကြောင်းကြားချက်များ",
    notify_label: "မက်ဆေ့ချ်အသစ်တစ်ခုရရှိပါက ကျွန်ုပ်ထံ အီးမေးလ်ပို့ပါ",
    notify_hint: "အလုပ်ရှင်တစ်ဦးမှ သင့်ထံ စာရေးသည့်အခါ ကျွန်ုပ်တို့ အီးမေးလ်ပို့ပေးပါမည်။ အီးမေးလ်တိုင်းရှိ လင့်ခ်မှ အချိန်မရွေး စာရင်းသွင်းမှု ရပ်ဆိုင်းနိုင်ပါသည်။",
    notify_saving: "သိမ်းဆည်းနေသည်…",
    notify_saved: "သိမ်းဆည်းပြီးပါပြီ",
    menu_dashboard: "ဒက်ရှ်ဘုတ်",
    // Dashboard
    dash_hi_morning: "မင်္ဂလာနံနက်ခင်းပါ",
    dash_hi_afternoon: "မင်္ဂလာနေ့လည်ခင်းပါ",
    dash_hi_evening: "မင်္ဂလာညနေခင်းပါ",
    dash_subtitle_live: "သင့်ပရိုဖိုင်ကို တိုက်ရိုက်ကြည့်ရှုနိုင်ပါပြီ — မိသားစုများက သင့်ကို ယခုချက်ချင်း ရှာဖွေနိုင်ပါသည်။",
    dash_subtitle_incomplete: "နီးပြီ — မိသားစုများက သင့်ကို ရှာဖွေတွေ့ရှိနိုင်ရန် သင့်ပရိုဖိုင်ကို အပြီးသတ်ပါ။",
    dash_status: "ပရိုဖိုင် အခြေအနေ",
    dash_status_active: "တိုက်ရိုက်ထုတ်လွှင့်မှု",
    dash_status_review: "ပြန်လည်သုံးသပ်နေဆဲ",
    dash_stat_messages: "မက်ဆေ့ချ်များ",
    dash_stat_documents: "စာရွက်စာတမ်းများ",
    dash_stat_references: "ကိုးကားချက်များ",
    dash_stat_unread: "မဖတ်ရသေးသော",
    dash_tip_title: "ပရိုဖိုင် ပြည့်စုံမှု",
    dash_tip_text: "ပရိုဖိုင်အပြည့်အစုံ (ဓာတ်ပုံ၊ အတ္ထုပ္ပတ္တိ၊ လက်မှတ်များ) ရှိသော အကူအညီပေးသူများသည် မိသားစုများထံမှ ဆက်သွယ်ရန် တောင်းဆိုမှု ၃ ဆ ပိုမိုရရှိမည်ဖြစ်သည်။",
    dash_tip_btn: "ပရိုဖိုင်ကို တည်းဖြတ်ပါ",
    dash_promo_title: "ပိုမိုမြန်ဆန်စွာ သတိပြုမိလာစေရန်",
    dash_promo_tip1: "ဖော်ရွေသော ပရိုဖိုင်ဓာတ်ပုံ ထည့်ပါ",
    dash_promo_tip2: "သင့်အကြောင်း အတ္ထုပ္ပတ္တိတိုတိုရေးပါ",
    dash_promo_tip3: "လက်မှတ်များနှင့် ရည်ညွှန်းချက်များကို အပ်လုဒ်လုပ်ပါ",
    dash_promo_cta: "ကျွန်ုပ်၏ပရိုဖိုင်ကို ပိုမိုကောင်းမွန်အောင်ပြုလုပ်ပါ",
    // Messages
    msg_title: "သင့်ရဲ့ မက်ဆေ့ချ်တွေ",
    msg_empty_icon: '💬',
    msg_empty_title: "မက်ဆေ့ချ်များ မရှိသေးပါ",
    msg_empty_text: "မိသားစုများက သင့်ထံ ဆက်သွယ်သောအခါ ၎င်းတို့၏ မက်ဆေ့ချ်များကို ဤနေရာတွင် ပေါ်လာပါမည်။",
    msg_coming_title: "မကြာမီလာမည်",
    msg_coming_features: [
      "မိသားစုများမှ တိုက်ရိုက်သတင်းစကားများ",
      "အလုပ်အကိုင်ကမ်းလှမ်းချက်များနှင့် အင်တာဗျူးတောင်းဆိုမှုများ",
      "အချိန်ဇယားညှိနှိုင်းခြင်း",
      "တွန်းပို့အကြောင်းကြားချက်များ",
    ],
    // Profile
    verified: "အတည်ပြုပြီး",
    not_verified: "အတည်မပြုရသေးပါ",
    verify_banner: "သင့်ပရိုဖိုင်ကို အသက်သွင်းရန် သင့်အီးမေးလ်ကို စစ်ဆေးပြီး အတည်ပြုချက်လင့်ခ်ကို နှိပ်ပါ။",
    verify_resend: "အီးမေးလ်ပြန်ပို့ပါ",
    ref_label: "ကိုးကားချက်",
    edit_btn: "ပရိုဖိုင်ကို တည်းဖြတ်ပါ",
    save_btn: "ပြောင်းလဲမှုများကို သိမ်းဆည်းပါ",
    saving: "သိမ်းဆည်းနေသည်...",
    cancel_btn: "ပယ်ဖျက်ရန်",
    saved_msg: "ပရိုဖိုင်ကို အောင်မြင်စွာ အပ်ဒိတ်လုပ်လိုက်ပါပြီ။",
    error_save: "ပြောင်းလဲမှုများကို သိမ်းဆည်း၍မရပါ။ ထပ်မံကြိုးစားပါ။",
    section_personal: "ကိုယ်ပိုင်သတင်းအချက်အလက်များ",
    section_work: "အလုပ်နှင့် အတွေ့အကြုံ",
    section_contact: "ဆက်သွယ်ရန်အချက်အလက်များ",
    label_name: "အမည်",
    label_age: "အသက်အရွယ်",
    label_city: "မြို့",
    label_area: "ဧရိယာ / ခရိုင်",
    label_extra_cities: "တွင်လည်း ရရှိနိုင်ပါသည်",
    extra_cities_hint: "ရွေးချယ်နိုင်သည် — အခြားနေရာ ၅ ခုအထိ ကောက်ယူပါ။",
    extra_cities_max: "အများဆုံး နောက်ထပ်နေရာ ၅ ခု။",
    label_category: "အမျိုးအစား",
    label_skills: "ကျွမ်းကျင်မှုများ",
    label_experience: "အတွေ့အကြုံ",
    label_languages: "ဘာသာစကားများ",
    label_wp: "အလုပ်လုပ်ခွင့် အခြေအနေ",
    wp_optional: "(ရွေးချယ်နိုင်သည်)",
    wp_ph: "— လိုချင်ရင် ရွေးပါ —",
    wp_hint: "ဒါက ရွေးချယ်နိုင်ပါတယ်။ သင့်အဖြေကို မိသားစုတွေက သင့်ကိုရှာတွေ့နိုင်အောင် ကူညီပေးဖို့အတွက်သာ အသုံးပြုပါတယ်။",
    label_gender: "ကျား၊မ",
    gender_ph: "— ရွေးချယ်ပါ —",
    gender_hint: "မိသားစုများသည် အခန်းကဏ္ဍတစ်ခုအတွက် အမျိုးသမီးတစ်ဦး သို့မဟုတ် အမျိုးသားတစ်ဦးကို သီးသန့်ရှာဖွေလေ့ရှိသည် — ၎င်းသည် ၎င်းတို့အား သင့်အား ရှာတွေ့ရန် ကူညီပေးသည်။",
    label_nationality: "နိုင်ငံသားဖြစ်မှု",
    nat_ph: "— နိုင်ငံသား ရွေးချယ်ပါ —",
    nat_hint: "အလုပ်လုပ်ခွင့်လိုအပ်ချက်များကို ဆုံးဖြတ်ရန်နှင့် မိသားစုများကို သင့်တော်သောကိုက်ညီမှုကို ရှာဖွေရန် ကူညီရန်အတွက် အသုံးပြုသည်။",
    label_rate: "တစ်နာရီလျှင် နှုန်းထား",
    label_durations: "သင်လက်ခံသောအလုပ်ကြာချိန်များ",
    dur_hint: "မိသားစုများသည် ဤအရာဖြင့် စစ်ထုတ်ပါ — သင်သွားမည့် အရှည်တိုင်းကို အမှန်ခြစ်ပါ။",
    label_education: "ပညာရေး",
    label_certificates: "လက်မှတ်များ",
    label_bio: "ကိုယ့်အကြောင်း",
    label_phone: "ဖုန်း",
    label_whatsapp: 'WhatsApp',
    label_email: "အီးမေးလ်",
    photo_size_err: "ဓာတ်ပုံသည် 5 MB ထက် သေးငယ်ရမည်။",
    crop_title: "သင့်ဓာတ်ပုံကို နေရာချပါ",
    crop_hint: "သင့်မျက်နှာကို စက်ဝိုင်းအလယ်တွင် ထားရှိရန် ဆွဲယူ၍ ဇူးမ်ဆွဲပါ။",
    crop_zoom: "ဇူးမ်",
    crop_cancel: "ပယ်ဖျက်ရန်",
    crop_confirm: "ဓာတ်ပုံကိုသုံးပါ",
    not_set: "မသတ်မှတ်ရသေးပါ",
    yes: "ဟုတ်ကဲ့",
    no: "မဟုတ်ပါ",
    chars: "ဇာတ်ကောင်များ",
    login_required: "သင့်ဒက်ရှ်ဘုတ်ကိုကြည့်ရှုရန် ကျေးဇူးပြု၍ လော့ဂ်အင်ဝင်ပါ။",
    login_btn: "အကောင့်ဝင်ရန်သို့ သွားပါ",
    back_home: "← အိမ်သို့ပြန်သွားပါ",
    // Documents
    doc_title: "စာရွက်စာတမ်းများနှင့် အသိအမှတ်ပြုလက်မှတ်များ",
    doc_upload: "စာရွက်စာတမ်းကို အပ်လုဒ်လုပ်ပါ",
    doc_uploading: "အပ်လုဒ်လုပ်နေသည်...",
    doc_empty: "သင့်ပရိုဖိုင်ကို အားကောင်းစေရန်အတွက် လက်မှတ်များ၊ ID များ သို့မဟုတ် ရည်ညွှန်းစာများကို အပ်လုဒ်လုပ်ပါ။",
    doc_type_certificate: "လက်မှတ်",
    doc_type_id: "မှတ်ပုံတင်စာရွက်စာတမ်း",
    doc_type_reference: "ရည်ညွှန်းစာ",
    doc_type_resume: "CV / ကိုယ်ရေးရာဇဝင်အကျဉ်း",
    doc_type_other: "အခြား",
    doc_delete_confirm: "ဤစာရွက်စာတမ်းကို ဖျက်မလား။",
    doc_max_size: "အများဆုံး ၁၀ MB · PDF၊ JPG၊ PNG၊ WEBP",
    // References
    ref_title: "ပရော်ဖက်ရှင်နယ် ကိုးကားချက်များ",
    ref_add: "ကိုးကားချက်ထည့်ပါ",
    ref_empty: "မိသားစုများနှင့် ယုံကြည်မှုတည်ဆောက်ရန်အတွက် ယခင်အလုပ်ရှင်များထံမှ ကိုးကားချက်များကို ထည့်ပါ။",
    ref_name: "အမည်",
    ref_relationship: "ဆက်ဆံရေး",
    ref_contact: "ဆက်သွယ်ရန် အချက်အလက်",
    ref_text: "ကိုးကားစာသား",
    ref_rel_employer: "အလုပ်ရှင်",
    ref_rel_colleague: "လုပ်ဖော်ကိုင်ဖက်",
    ref_rel_trainer: "သင်တန်းဆရာ",
    ref_rel_other: "အခြား",
    ref_save: "သိမ်းဆည်းပါ",
    ref_cancel: "ပယ်ဖျက်ရန်",
    ref_delete_confirm: "ဤကိုးကားချက်ကို ဖျက်ပစ်မလား။",
    // Messaging
    msg_no_conv: "စကားပြောဆိုမှုများ မရှိသေးပါ",
    msg_no_conv_text: "မိသားစုများက သင့်ထံ ဆက်သွယ်သောအခါ ၎င်းတို့၏ မက်ဆေ့ချ်များကို ဤနေရာတွင် ပေါ်လာပါမည်။",
    msg_back: "နောက်သို့",
    msg_placeholder: "မက်ဆေ့ချ်တစ်ခု ရိုက်ထည့်ပါ...",
    msg_send: "ပို့ပါ",
    msg_show_original: "မူရင်းကို ပြပါ",
    msg_show_translated: "ဘာသာပြန်ဆိုထားသည်များကို ပြပါ",
    msg_join_video_call: "ဗီဒီယိုခေါ်ဆိုမှုတွင် ပါဝင်ပါ",
    msg_offplatform_title: "အလုပ်အသေးစိတ်အချက်အလက်များကို ဤချတ်တွင် သိမ်းဆည်းထားပါ",
    msg_offplatform_body: "ဖုန်းနံပါတ်များ လဲလှယ်ခြင်းကို ခွင့်ပြုပါသည်။ သို့သော် အခြားနေရာတွင် သင်သဘောတူထားသည်များသည် ဤနေရာတွင် မှတ်တမ်းမချန်ထားခဲ့ပါ၊ ထို့ကြောင့် သင်တို့နှစ်ဦးစလုံး ကတိပေးထားသည့်အရာကို နောက်မှပြသနိုင်မည်မဟုတ်ပါ - တစ်စုံတစ်ခု မှားယွင်းသွားပါက ကျွန်ုပ်တို့ ကူညီနိုင်မည်မဟုတ်ပါ။ ချတ်တွင် ကမ်းလှမ်းချက်များ၊ နှုန်းထားများနှင့် ရက်စွဲများကို သိမ်းဆည်းထားပါ။",
    msg_offplatform_confirm_title: "သင်သည် ဆက်သွယ်ရန် အသေးစိတ်အချက်အလက်များကို မျှဝေနေသည်",
    msg_offplatform_confirm_body: "အဲဒါကို ခွင့်ပြုထားပြီး လူအတော်များများလည်း လုပ်ကြပါတယ်။ အလုပ်ရဲ့ နှုန်းထားတွေ၊ ရက်စွဲတွေနဲ့ သင်သဘောတူတာတွေကို ဒီချတ်မှာ သိမ်းထားလိုက်ရုံပါပဲ။ ဒါမှ နှစ်ယောက်စလုံး မှတ်တမ်းတစ်ခု သိမ်းထားနိုင်မှာပါ။",
    msg_offplatform_confirm_send: "ပို့ပါ",
    msg_offplatform_confirm_cancel: "ချတ်ထဲမှာ သိမ်းထားပါ",
    msg_unread: "မဖတ်ရသေးသော",
    msg_translation_failed: '',
    msg_too_long: "မက်ဆေ့ချ်သည် အလွန်ရှည်သည် (အများဆုံး စာလုံး {n} လုံး)။",
    msg_send_error: "မက်ဆေ့ချ်ပို့၍မရပါ။ ထပ်ကြိုးစားပါ။",
    msg_delete_error: "စကားဝိုင်းကို ဖျက်၍မရပါ။ ထပ်ကြိုးစားပါ။",
    msg_load_older: "မက်ဆေ့ချ်အဟောင်းများကို တင်ပါ",
    msg_loading_older: "တင်နေသည်…",
    err_profile_hidden: "သင့်ပရိုဖိုင်ကို ဝှက်ထားသောကြောင့် သင်သည် ချတ်အသစ်များ စတင်၍မရပါ။ သင်၏ရှိပြီးသား စကားဝိုင်းများသည် အလုပ်လုပ်နေဆဲဖြစ်သည်။ မိသားစုများကို ဆက်သွယ်ရန် သင့်ပရိုဖိုင်ကို ပြန်လည်မြင်သာအောင် ပြုလုပ်ပါ။",
    msg_empty_title: "{name} ကို နှုတ်ဆက်လိုက်ပါ 👋",
    msg_empty_hint: "စကားဝိုင်းစတင်ရန် သင့်ပထမဆုံးပြန်ကြားချက်ကို ပို့ပါ။",
    msg_delete: "စကားဝိုင်းကို ဖျက်ပါ",
    msg_read: 'ဖတ်ပြီး',
    msg_sent: 'ပို့ပြီး',
    msg_open_maps: 'မြေပုံတွင် ဖွင့်ပါ',
    msg_archive: 'သိမ်းဆည်းပါ',
    msg_unarchive: 'စာဝင်ပုံးသို့ ပြန်ရွှေ့ပါ',
    msg_archived: 'သိမ်းဆည်းထားသည်များ',
    msg_archive_error: 'စကားဝိုင်းကို သိမ်းဆည်း၍မရပါ။ ထပ်ကြိုးစားပါ။',
    msg_delete_confirm: "ဖျက်မလား။",
    msg_delete_yes: "ဟုတ်ကဲ့",
    msg_delete_no: "မဟုတ်ပါ",
    msg_contact_blocked: "သင့်လုံခြုံရေးအတွက် မက်ဆေ့ချ်များတွင် ဖုန်းနံပါတ်များ၊ အီးမေးလ်များ သို့မဟုတ် လင့်ခ်များကို မျှဝေခြင်းမပြုပါနှင့်။ ဤနည်းဖြင့် စကားဝိုင်းကို ဤနေရာတွင်ထားပါ - နှစ်ဖက်စလုံးကို ဤနည်းဖြင့် ကာကွယ်ထားပါသည်။",
    msg_verify_required_title: "မက်ဆေ့ဂျ်ပို့ရန် သင့်အီးမေးလ်ကို အတည်ပြုပါ",
    msg_verify_required_body: "သင့်အီးမေးလ်ကို အတည်ပြုပြီးသည်နှင့် သင့်ပရိုဖိုင်သည် မိသားစုများထံသာ ပေါ်လာမည်ဖြစ်ပြီး ထို့နောက်တွင် သင်သည် မက်ဆေ့ချ်များ ပေးပို့နိုင်ပါသည်။",
    err_contact_spam: "လုံခြုံရေးအတွက်၊ ဆက်သွယ်ရန်အသေးစိတ်အချက်အလက်များကို ကန့်သတ်ထားသော ချတ်အရေအတွက်တွင်သာ မျှဝေနိုင်ပါသည်။ ဤအချက်ကို မေးမြန်းရန်လိုအပ်ပါက ပံ့ပိုးမှုဌာနကို ဆက်သွယ်ပါ။",
    err_blocked_contact: "ဤဆက်သွယ်ရန်အသေးစိတ်အချက်အလက်သည် လိမ်လည်မှုလုပ်ဆောင်ချက်အတွက် ကျွန်ုပ်တို့ပိတ်ဆို့ထားသော အကောင့်နှင့်သက်ဆိုင်သောကြောင့် သင့်မက်ဆေ့ချ်ကို မပို့ခဲ့ပါ။ သင့်ကိုယ်ပိုင် LINE သို့မဟုတ် ဖုန်းနံပါတ်ကို မျှဝေရန် ရည်ရွယ်ပါက၊ သင်ကူးယူထားသော ဖုန်းနံပါတ်မှန်ကန်ကြောင်း စစ်ဆေးပါ။",
    // Says the family cannot be reached, never that it is blocked or
    // suspended — another account's moderation state is not hers to receive.
    // Not her fault and not her problem to fix, so it does not ask her to do
    // anything: it just stops her waiting for a reply that cannot come.
    err_recipient_unavailable: "ဒီမိသားစုဟာ လောလောဆယ်မှာ မက်ဆေ့ချ်တွေကို လက်ခံရယူနိုင်ခြင်းမရှိတဲ့အတွက် သင့်ရဲ့မက်ဆေ့ချ်ကို မပို့နိုင်ခဲ့ပါဘူး။ ဒါဟာ သင်နဲ့ ဘာမှမဆိုင်ပါဘူး — သူတို့ပြန်လာရင် နောက်မှ ပြန်ကြားချက်ရနိုင်ပါတယ်။",
    err_outreach_limit: "မကြာသေးမီက သင်သည် ချတ်အသစ်များစွာကို စတင်ခဲ့သည်။ လူတိုင်း ဘေးကင်းစေရန်အတွက်၊ လက်ရှိစကားပြောဆိုမှုများတွင် ဆက်လက်လုပ်ဆောင်ပါ။ ဤကိစ္စကို မေးမြန်းရန်လိုအပ်ပါက ပံ့ပိုးမှုကို ဆက်သွယ်ပါ။",
    err_outreach_limit_phone: "မကြာသေးမီက သင်သည် ချတ်အသစ်များစွာကို စတင်ခဲ့သည်။ သင့်ဖုန်းနံပါတ်ကို အတည်ပြုခြင်းဖြင့် ဤကန့်သတ်ချက်ကို မြှင့်တင်လိုက်သည် — ဤစာမျက်နှာရှိ “ဖုန်းအတည်ပြုခြင်း” သို့ ဆင်းသွားပါ၊ ၎င်းသည် နှစ်မိနစ်ကြာပါသည်။",
    msg_verify_resend: "အတည်ပြုချက်အီးမေးလ်ကို ပြန်ပို့ပါ",
    msg_verify_resent: "အတည်ပြုအီးမေးလ်ပို့ပြီးပါပြီ — သင့်ဝင်စာပုံးကို စစ်ဆေးပါ။",
    msg_verify_resend_error: "အီးမေးလ်ကို ပြန်ပို့၍မရပါ။ နောက်မှ ထပ်ကြိုးစားပါ။",
    msg_quick_replies_label: "အမြန်ပြန်ကြားချက်များ",
    msg_quick_reply_1: "မင်္ဂလာပါ။ အလုပ်ကို ကျွန်တော်တွေ့ပြီး ခင်ဗျားရဲ့မိသားစုကို ကူညီဖို့ အရမ်းစိတ်ဝင်စားပါတယ်။ ဘာကိုရှာနေလဲဆိုတာ ပိုပြောပြပေးနိုင်မလား။",
    msg_quick_reply_2: "မင်္ဂလာပါ။ ကျွန်တော်/ကျွန်မ အကူအညီပေးဖို့ အသင့်ရှိနေပါတယ်။ အချိန်ဇယားနဲ့ စတင်မယ့်ရက်ကို ပြောပြပေးနိုင်မလား။",
    msg_quick_reply_3: "မင်္ဂလာပါ။ ပို့စ်အတွက် ကျေးဇူးတင်ပါတယ်။ ထိုင်းနိုင်ငံက မိသားစုတွေနဲ့ အလုပ်လုပ်ဖူးတဲ့ အတွေ့အကြုံရှိပြီး ခင်ဗျားနဲ့ ခင်ဗျားလိုအပ်တဲ့ အလုပ်အကြောင်း ပိုသိချင်ပါတယ်။",
    // Browse employers
    tab_browse: "ကြည့်ရှုပါ",
    match_panel_title: "သင့်ကိုရှာဖွေနေသော မိသားစုများ",
    match_panel_sub: "မင်းအလုပ်လုပ်တဲ့မြို့မှာ မင်းလုပ်တဲ့အလုပ်ကို သူတို့လိုအပ်တယ်။ ပထမဆုံး မက်ဆေ့ချ်ကို မင်းရေးတယ်။",
    match_panel_hint: "အလုပ်အကိုင်များကို သင့်ပရိုဖိုင်တွင် ဘယ်တော့မှ မထည့်သွင်းပါ — မိသားစုတစ်စုကို မက်ဆေ့ချ်ပို့ခြင်းဖြင့် ဆက်သွယ်နိုင်ပါသည်။",
    match_panel_empty: "သင့်ပရိုဖိုင်နှင့် ကိုက်ညီသော မိသားစု လောလောဆယ်တွင် မရှိပါ။",
    match_panel_empty_sub: "မိသားစုအသစ်များ နေ့စဉ်မှတ်ပုံတင်ပါသည်။ သင်ဘာလုပ်သည်ကို ရှာဖွေနေသည်နှင့် သင့်ထံ အီးမေးလ်ပို့ပါသည်။",
    match_panel_see_all: "{n} အားလုံးကိုကြည့်ပါ",
    match_panel_looking: "ကိုလိုက်ရှာသည်",
    match_filter_mine: "ကျွန်မနဲ့ လိုက်ဖက်တဲ့ မိသားစုတွေသာ",
    browse_title: "အလုပ်ရှင်များကို ကြည့်ရှုပါ",
    browse_results: "အလုပ်ရှင်များတွေ့ရှိ",
    browse_no_results: "အလုပ်ရှင်များ မတွေ့ရှိပါ",
    browse_no_results_sub: "မကြာမီ ပြန်လည်စစ်ဆေးပါ — အလုပ်ရှင်အသစ်များသည် နေ့စဉ် မှတ်ပုံတင်ကြသည်။",
    browse_filter_title: "စစ်ထုတ်ကိရိယာများ",
    browse_filter_city: "မြို့အားလုံး",
    browse_filter_city_label: "မြို့",
    browse_filter_looking_label: "ကိုလိုက်ရှာသည်",
    browse_filter_looking_all: "အမျိုးအစားအားလုံး",
    browse_filter_area_label: "ဧရိယာ",
    browse_filter_area_ph: "ဧရိယာအလိုက် ရှာဖွေရန်...",
    browse_filter_reset: "စစ်ထုတ်မှုများကို ပြန်လည်သတ်မှတ်ပါ",
    browse_filter_show: "စစ်ထုတ်ကိရိယာများ",
    browse_filter_show_results: "ရလဒ် {n} ခု ပြပါ",
    browse_card_looking: "ကိုလိုက်ရှာသည်",
    browse_card_arrangement: "စီစဉ်မှု",
    browse_card_age_pref: "နှစ်သက်ရာအသက်အရွယ်",
    browse_card_message: "မက်ဆေ့ချ်ပို့ပါ",
    browse_card_messaging: "ဖွင့်ပွဲ...",
    browse_card_register: "ဆက်သွယ်ရန် အကူအညီပေးသူအဖြစ် မှတ်ပုံတင်ပါ",
    browse_live_in: "နေထိုင်သူ",
    browse_live_out: "တိုက်ရိုက်ထုတ်လွှင့်မှု",
    browse_either: "တစ်ခုခု",
    emp_profile_title: "အလုပ်ရှင်",
    emp_profile_description: "လုပ်ငန်းတာဝန်သတ်မှတ်ချက်",
    emp_profile_jobs: "အလုပ်အကိုင်များ",
    profile_location: "တည်နေရာ",
  },
};

export default function Profile() {
  const router = useRouter();
  const { lang, setLang: changeLang } = useLang();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [authError, setAuthError] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [saveError, setSaveError] = useState('');
  const [editData, setEditData] = useState({});
  const [photoPreview, setPhotoPreview] = useState('');
  // Object URL of a freshly-picked file, shown in the crop modal. While
  // set, the cropper is open; cleared (and revoked) once cropped/cancelled.
  const [cropSrc, setCropSrc] = useState('');
  // Documents & References
  const [documents, setDocuments] = useState([]);
  const [references, setReferences] = useState([]);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [docType, setDocType] = useState('certificate');
  const [showRefForm, setShowRefForm] = useState(false);
  const [editingRef, setEditingRef] = useState(null);
  const [refForm, setRefForm] = useState({ reference_name: '', relationship: 'employer', contact_info: '', reference_text: '' });
  const [refInputMode, setRefInputMode] = useState('text'); // 'text' or 'file'
  const [refFile, setRefFile] = useState(null);
  const [uploadingRef, setUploadingRef] = useState(false);
  // Browse employers
  const [employers, setEmployers] = useState([]);
  const [employersLoading, setEmployersLoading] = useState(true);
  const [empFilterCity, setEmpFilterCity] = useState('');
  const [empFilterLooking, setEmpFilterLooking] = useState('');
  const [empFilterArea, setEmpFilterArea] = useState('');
  // Show only families whose city and service overlap this helper's profile.
  // Off by default so the tab still means "browse everyone"; the dashboard
  // panel and the match emails switch it on.
  const [empFilterMatchOnly, setEmpFilterMatchOnly] = useState(false);
  const [empMobileFiltersOpen, setEmpMobileFiltersOpen] = useState(false);
  const [startingEmpConv, setStartingEmpConv] = useState(null);
  // Messaging
  const [conversations, setConversations] = useState([]);
  const [selectedConv, setSelectedConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [msgInput, setMsgInput] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  // Synchronous in-flight guard. setSendingMsg(true) is async (React
  // batches state) so two rapid Enters can both see sendingMsg ===
  // false and both POST. sendingMsgRef updates immediately and is the
  // real gate; state is for the UI spinner.
  const sendingMsgRef = useRef(false);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  // A thread opens on its newest 200 messages. These two say whether it
  // reaches back further and whether that older window is on its way.
  const [hasOlderMsgs, setHasOlderMsgs] = useState(false);
  const [loadingOlderMsgs, setLoadingOlderMsgs] = useState(false);
  const [msgToast, setMsgToast] = useState(''); // translation-failed / error banner
  // Why the last send was refused. Kept apart from msgToast because it is the
  // one message that has to appear next to the composer rather than at the top
  // of the tab, and because it must not auto-clear — see ConversationDetail.
  const [sendError, setSendError] = useState('');
  const [viewingEmployer, setViewingEmployer] = useState(null); // employer profile modal
  // Resend-verify state for the messaging tab banner
  const [resendingVerify, setResendingVerify] = useState(false);
  const [resendVerifyResult, setResendVerifyResult] = useState(null); // 'sent' | 'error' | null
  // Settings (reserved for future use)
  // Menu dropdown
  const [menuOpen, setMenuOpen] = useState(false);
  // Responsive breakpoint
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClick = (e) => {
      if (!e.target.closest('[data-profile-menu]')) setMenuOpen(false);
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [menuOpen]);

  const t = T[lang] || T.en;

  useEffect(() => { fetchProfile(); loadSupabaseData(); }, []);

  const loadSupabaseData = async () => {
    try {
      const [docsRes, refsRes, convsRes, settingsRes, empsRes] = await Promise.allSettled([
        fetchDocuments(),
        fetchReferences(),
        fetchConversations('helper'),
        fetchSettings(),
        fetchEmployers(),
      ]);
      if (docsRes.status === 'fulfilled') setDocuments(docsRes.value.documents || []);
      if (refsRes.status === 'fulfilled') setReferences(refsRes.value.references || []);
      if (convsRes.status === 'fulfilled') setConversations(convsRes.value.conversations || []);
      // settingsRes reserved for future use
      if (empsRes.status === 'fulfilled') {
        setEmployers(empsRes.value.employers || []);
      }
      setEmployersLoading(false);
    } catch (err) {
      console.error('Failed to load Supabase data:', err);
    }
  };

  // Clear both session cookies so the homepage SSR redirect (which sends any
  // session-bearing visitor to /profile or /employer-dashboard) doesn't trap
  // a user with a stale/invalid token on this lock screen.
  const clearStaleSessionCookies = () => {
    fetch('/api/auth', { method: 'DELETE' }).catch(() => {});
    fetch('/api/employer-auth', { method: 'DELETE' }).catch(() => {});
  };

  const fetchProfile = async () => {
    try {
      const data = await fetchProfileApi();
      if (data.authError) { clearStaleSessionCookies(); setAuthError(true); setLoading(false); return; }
      if (data.success) { setProfile(data.profile); } else { clearStaleSessionCookies(); setAuthError(true); }
    } catch { clearStaleSessionCookies(); setAuthError(true); }
    finally { setLoading(false); }
  };

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const startEditing = () => {
    setEditData({
      firstName: profile.firstName || '', lastName: profile.lastName || '',
      dateOfBirth: profile.dateOfBirth || '',
      // The server hands back `area` as the finished line; the form edits
      // its two parts (clicked areas + "Other") and sends only those.
      city: toCitySlug(profile.city) || '', areaSlugs: profile.areaSlugs || '', areaOther: profile.areaOther || '',
      additionalCities: profile.additionalCities || '',
      // Seed the chip-selector fields too so toggling preserves prior values.
      // Strip the legacy "multiple" so the orange refine banner triggers a
      // fresh selection rather than showing a non-option as already-checked.
      category: String(profile.category || '')
        .split(/[,]+/).map(s => s.trim()).filter(s => s && s !== 'multiple').join(', '),
      skills: profile.skills || '',
      languages: Array.isArray(profile.languages)
        ? profile.languages.join(', ')
        : (profile.languages || ''),
      experience: profile.experience || '', rate: profile.rate || '',
      acceptedDurations: profile.acceptedDurations || '',
      education: profile.education || '', certificates: profile.certificates || '',
      bio: profile.bio || '', whatsapp: profile.whatsapp || '',
      wpStatus: profile.wpStatus || '',
      nationality: profile.nationality || '',
      gender: profile.gender || '',
    });
    setPhotoPreview(''); setEditing(true); setSavedMsg(''); setSaveError('');
  };

  const cancelEditing = () => { setEditing(false); setEditData({}); setPhotoPreview(''); setSaveError(''); };
  const handleFieldChange = (field, value) => { setEditData(prev => ({ ...prev, [field]: value })); };

  // Step 1: pick a file → open the crop modal. We don't upload the raw
  // file any more; the helper first frames their face (see PhotoCropModal).
  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { alert(t.photo_size_err); e.target.value = ''; return; }
    setCropSrc(URL.createObjectURL(file));
    // Reset the input so picking the SAME file again still fires onChange.
    e.target.value = '';
  };

  const closeCropper = () => {
    if (cropSrc) URL.revokeObjectURL(cropSrc);
    setCropSrc('');
  };

  // Step 2: cropper returns a square JPEG blob → preview + upload it.
  const handleCroppedPhoto = async (blob) => {
    closeCropper();
    const previewUrl = URL.createObjectURL(blob);
    setPhotoPreview(previewUrl);

    try {
      const formData = new FormData();
      formData.append('file', blob, 'profile.jpg');
      const res = await fetch('/api/photo', { method: 'POST', body: formData });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Photo upload failed');
      }
      const { url } = await res.json();
      setPhotoPreview(url);
      setEditData(prev => ({ ...prev, photo: url }));
    } catch (err) {
      alert(err.message);
      setPhotoPreview('');
    }
  };

  const handleSave = async () => {
    // If the helper edited their category, require at least one selected
    // (and never let an empty string overwrite a previously saved value).
    if ('category' in editData) {
      const cleaned = String(editData.category || '')
        .split(/[,]+/)
        .map(s => s.trim())
        .filter(s => s && s !== 'multiple');
      if (cleaned.length === 0) {
        setSaveError(lang === 'th'
          ? 'กรุณาเลือกอย่างน้อยหนึ่งประเภทบริการ'
          : lang === 'my' ? "သိမ်းဆည်းခြင်းမပြုမီ ဝန်ဆောင်မှုအမျိုးအစား အနည်းဆုံး တစ်ခုကို ရွေးချယ်ပါ။" : 'Please pick at least one service category before saving.');
        return;
      }
      editData.category = cleaned.join(', ');

      // Prune skills to only those that belong to one of the still-selected
      // categories. Otherwise switching from "nanny" to "chef" leaves the
      // old infant_care slug behind in DB, hidden from the chip UI.
      if ('skills' in editData) {
        const allowed = new Set(cleaned.flatMap(c => (SKILLS_BY_CATEGORY[c] || []).map(s => s.value)));
        editData.skills = String(editData.skills || '')
          .split(/[,]+/)
          .map(s => s.trim())
          .filter(s => allowed.has(s))
          .join(', ');
      }
    }
    setSaving(true); setSaveError('');
    try {
      await updateProfileApi(editData);
      await fetchProfile(); setEditing(false);
      setSavedMsg(t.saved_msg); setTimeout(() => setSavedMsg(''), 4000);
    } catch { setSaveError(t.error_save); }
    finally { setSaving(false); }
  };

  // ─── Availability status quick toggle ─────────────────────────────────
  // 4-way toggle (available / open_to_offers / working / hidden). Saves
  // immediately on click — no edit form, no save button. 'hidden' takes the
  // profile offline without deleting anything; see AvailabilityPill.
  const [availSaving, setAvailSaving] = useState(false);
  // "Why are you switching off?" — opens after working / hidden is saved.
  // See components/OutcomeReasonModal.jsx.
  const [outcomeModalOpen, setOutcomeModalOpen] = useState(false);
  const handleAvailabilityChange = async (nextValue) => {
    if (availSaving) return;
    if (profile?.availabilityStatus === nextValue) return;
    const previous = profile?.availabilityStatus || 'available';
    setAvailSaving(true);
    setProfile(prev => prev ? { ...prev, availabilityStatus: nextValue } : prev);
    try {
      await updateProfileApi({ availabilityStatus: nextValue });
      // Ask why — only once the status is saved. 'open_to_offers' is left
      // alone: it means "still listening", not "done".
      if (nextValue === 'working' || nextValue === 'hidden') setOutcomeModalOpen(true);
    } catch (err) {
      console.error('Availability toggle failed:', err);
      setProfile(prev => prev ? { ...prev, availabilityStatus: previous } : prev);
      setMsgToast(t.error_save);
      setTimeout(() => setMsgToast(''), 5000);
    } finally {
      setAvailSaving(false);
    }
  };

  // ─── Email notification toggle ────────────────────────────────────────
  // Separate from the main edit flow because it's a simple one-tap switch
  // that should save immediately without asking the user to click "Save".
  const [notifySaving, setNotifySaving] = useState(false);
  const [notifySaved, setNotifySaved] = useState(false);
  const handleToggleNotify = async (nextValue) => {
    if (notifySaving) return;
    setNotifySaving(true);
    setNotifySaved(false);
    // Optimistic update on the local profile
    setProfile(prev => prev ? { ...prev, notifyOnMessage: nextValue } : prev);
    try {
      await updateProfileApi({ notifyOnMessage: nextValue });
      setNotifySaved(true);
      setTimeout(() => setNotifySaved(false), 2000);
    } catch (err) {
      console.error('Notify toggle failed:', err);
      // Roll back + tell the user it didn't stick
      setProfile(prev => prev ? { ...prev, notifyOnMessage: !nextValue } : prev);
      setMsgToast(t.error_save);
      setTimeout(() => setMsgToast(''), 5000);
    } finally {
      setNotifySaving(false);
    }
  };

  // Document handlers
  const handleDocUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingDoc(true);
    try {
      const result = await uploadDocument(file, docType);
      setDocuments(prev => [result.document, ...prev]);
    } catch (err) {
      alert(err.message);
    } finally {
      setUploadingDoc(false);
      e.target.value = '';
    }
  };

  const handleDocDelete = async (id) => {
    if (!confirm(t.doc_delete_confirm)) return;
    try {
      await deleteDocument(id);
      setDocuments(prev => prev.filter(d => d.id !== id));
    } catch (err) {
      alert(err.message);
    }
  };

  // Reference handlers
  const resetRefForm = () => {
    setRefForm({ reference_name: '', relationship: 'employer', contact_info: '', reference_text: '' });
    setShowRefForm(false);
    setEditingRef(null);
    setRefInputMode('text');
    setRefFile(null);
    setUploadingRef(false);
  };

  const handleRefSave = async () => {
    if (!refForm.reference_name.trim()) return;
    setUploadingRef(true);
    try {
      // If file mode and a file is selected, upload it first
      let finalForm = { ...refForm };
      if (refInputMode === 'file' && refFile) {
        const uploadResult = await uploadDocument(refFile, 'reference');
        finalForm.reference_text = `[Uploaded: ${refFile.name}]`;
        // Reload documents to show the new reference doc
        fetchDocuments().then(r => setDocuments(r.documents || []));
      }

      if (editingRef) {
        const result = await updateReference(editingRef, finalForm);
        setReferences(prev => prev.map(r => r.id === editingRef ? result.reference : r));
      } else {
        const result = await addReference(finalForm);
        setReferences(prev => [result.reference, ...prev]);
      }
      resetRefForm();
    } catch (err) {
      alert(err.message);
    } finally {
      setUploadingRef(false);
    }
  };

  const handleRefEdit = (ref) => {
    setRefForm({
      reference_name: ref.reference_name,
      relationship: ref.relationship || 'other',
      contact_info: ref.contact_info || '',
      reference_text: ref.reference_text || '',
    });
    setEditingRef(ref.id);
    setShowRefForm(true);
  };

  const handleRefDelete = async (id) => {
    if (!confirm(t.ref_delete_confirm)) return;
    try {
      await deleteReference(id);
      setReferences(prev => prev.filter(r => r.id !== id));
    } catch (err) {
      alert(err.message);
    }
  };

  // Delete conversation handler — only mutate local state after the API
  // call succeeds, so a failed request doesn't make a still-existing
  // conversation "disappear" from the UI only to reappear on reload.
  const handleDeleteConversation = async (conversationId) => {
    try {
      await deleteConversation(conversationId, 'helper');
      setConversations(prev => prev.filter(c => c.id !== conversationId));
      if (selectedConv?.id === conversationId) {
        setSelectedConv(null);
        setMessages([]);
      }
    } catch (err) {
      console.error('Delete conversation failed:', err);
      setMsgToast(t.msg_delete_error || 'Could not delete the conversation. Please try again.');
      setTimeout(() => setMsgToast(''), 5000);
    }
  };

  const handleArchiveConversation = async (conversationId, archived) => {
    try {
      await archiveConversation(conversationId, archived, 'helper');
      setConversations(prev => prev.map(c => c.id === conversationId ? { ...c, archived } : c));
    } catch (err) {
      console.error('Archive conversation failed:', err);
      setMsgToast(t.msg_archive_error);
      setTimeout(() => setMsgToast(''), 5000);
    }
  };

  // Messaging handlers
  const openConversation = async (conv) => {
    setSelectedConv(conv);
    setSendError('');
    setLoadingMsgs(true);
    setHasOlderMsgs(false);
    try {
      const res = await fetchMessages(conv.id, 1, 'helper');
      setMessages(res.messages || []);
      setHasOlderMsgs(!!res.hasMore);
      if (conv.unread_count > 0) {
        await markAsRead(conv.id, 'helper');
        setConversations(prev => prev.map(c => c.id === conv.id ? { ...c, unread_count: 0 } : c));
      }
    } catch (err) {
      console.error('Failed to load messages:', err);
    } finally {
      setLoadingMsgs(false);
    }
  };

  // One window further back, from the oldest message currently on screen.
  // Merged by id, not concatenated: the cursor is inclusive server-side, and
  // the 10s poll may have added something since the request went out.
  const loadOlderMessages = async () => {
    if (loadingOlderMsgs || !selectedConv) return;
    const oldest = messages[0];
    if (!oldest) return;
    setLoadingOlderMsgs(true);
    try {
      const res = await fetchOlderMessages(selectedConv.id, oldest.created_at, 'helper');
      setMessages(prev => {
        const byId = new Map(prev.map(m => [m.id, m]));
        for (const m of (res.messages || [])) if (!byId.has(m.id)) byId.set(m.id, m);
        return [...byId.values()].sort((a, b) =>
          new Date(a.created_at) - new Date(b.created_at)
        );
      });
      setHasOlderMsgs(!!res.hasMore);
    } catch (err) {
      // The button stays where it is so it can simply be pressed again.
      console.error('Failed to load older messages:', err);
    } finally {
      setLoadingOlderMsgs(false);
    }
  };

  const handleSendMessage = async () => {
    // Double-send protection. setSendingMsg state is async — two rapid
    // Enter presses can both see sendingMsg === false and both POST.
    // sendingMsgRef updates synchronously and is the real gate.
    if (sendingMsgRef.current) return;
    const content = msgInput.trim();
    if (!content || !selectedConv) return;
    sendingMsgRef.current = true;
    setMsgInput('');
    setSendingMsg(true);
    setSendError('');
    try {
      const res = await sendMessage(selectedConv.id, content, 'helper');
      // Dedupe by ID: a slow send lets the 10s message poll fetch this
      // same row (already inserted server-side) before the POST resolves,
      // so it may already be in state. Without this guard it shows twice.
      setMessages(prev =>
        prev.some(m => m.id === res.message.id) ? prev : [...prev, res.message]
      );

      // If this was the first message, the conversation won't be in the
      // sidebar yet (empty convs are filtered out). Refresh the list.
      const inList = conversations.some(c => c.id === selectedConv.id);
      if (!inList) {
        try {
          const data = await fetchConversations('helper');
          setConversations(data.conversations || []);
        } catch { /* non-critical */ }
      }
    } catch (err) {
      // Restore the message so the user doesn't lose what they typed.
      setMsgInput(content);
      if (err.code === 'message_too_long') {
        setSendError(
          (t.msg_too_long || 'Message is too long (max {n} characters).').replace('{n}', err.max || 4000)
        );
      } else if (err.code === 'blocked_contact') {
        setSendError(t.err_blocked_contact);
      } else if (err.code === 'contact_sharing_limit') {
        setSendError(t.err_contact_spam);
      } else if (err.code === 'outreach_limit_phone') {
        setSendError(t.err_outreach_limit_phone);
      } else if (err.code === 'outreach_limit') {
        // The outreach cap can now land on the first message in a thread, not
        // only on opening it (see /api/messages.js), so this path needs the
        // same wording the "start a chat" path already uses.
        setSendError(t.err_outreach_limit);
      } else if (err.code === 'recipient_unavailable') {
        setSendError(t.err_recipient_unavailable);
      } else if (err.code === 'email_not_verified') {
        setSendError(t.msg_verify_required_body || 'Please verify your email first.');
        // Re-fetch profile so the verify-banner appears if the user cleared the cookie
        fetchProfile();
      } else {
        setSendError(t.msg_send_error || 'Failed to send message.');
      }
      // Deliberately no auto-clear: it sits beside the composer, and the
      // person it is for may be reading it in her second language.
    } finally {
      sendingMsgRef.current = false;
      setSendingMsg(false);
    }
  };

  const handleResendVerify = async () => {
    setResendingVerify(true);
    setResendVerifyResult(null);
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        credentials: 'include',
      });
      if (res.ok) {
        setResendVerifyResult('sent');
      } else {
        setResendVerifyResult('error');
      }
    } catch {
      setResendVerifyResult('error');
    } finally {
      setResendingVerify(false);
    }
  };

  // ── Messaging polling ───────────────────────────────────────────────
  // Refresh conversation list every 15s while on Messages tab (and no
  // conversation is open) so new incoming messages appear live.
  useEffect(() => {
    if (activeTab !== 'messages') return;
    if (selectedConv) return;
    const id = setInterval(async () => {
      try {
        const data = await fetchConversations('helper');
        setConversations(data.conversations || []);
      } catch { /* ignore */ }
    }, 15000);
    return () => clearInterval(id);
  }, [activeTab, selectedConv]);

  // Poll the open conversation's messages every 10s for live replies.
  // Deduplicate by ID to prevent showing the same message twice when
  // optimistic updates race with the polling response.
  useEffect(() => {
    if (!selectedConv) return;
    const id = setInterval(async () => {
      try {
        const res = await fetchMessages(selectedConv.id, 1, 'helper');
        setMessages(prev => {
          if (!res.messages) return prev;
          // The fresh copy wins, or a message read by the other side would
          // stay on "sent" here until the page is reloaded.
          const byId = new Map(prev.map(m => [m.id, m]));
          for (const m of res.messages) byId.set(m.id, m);
          return [...byId.values()].sort((a, b) =>
            new Date(a.created_at) - new Date(b.created_at)
          );
        });
      } catch { /* ignore */ }
    }, 10000);
    return () => clearInterval(id);
  }, [selectedConv]);

  // Deep links from the match emails and LINE pushes:
  //   /profile?message=EMP-XXXXXX → open the chat with that family straight
  //     away, so she lands in the composer instead of on her own dashboard
  //     wondering where to click. Waits for the employer list so the composer
  //     header can show a real name.
  //   /profile?matches=1 → open the browse tab narrowed to the families whose
  //     city and service match her profile.
  // The parameter is stripped afterwards so a reload is not a second attempt.
  //
  // This has to live above the early returns for the logged-out and loading
  // states: a hook below them exists on some renders and not others, and
  // React refuses to render a component whose hook count changes.
  const deepLinkHandled = useRef(false);
  useEffect(() => {
    if (deepLinkHandled.current) return;
    if (!router.isReady || !profile || employersLoading) return;

    const ref = router.query.message;
    const wantsMatches = router.query.matches;

    if (ref && typeof ref === 'string') {
      deepLinkHandled.current = true;
      router.replace('/profile', undefined, { shallow: true });
      handleMessageEmployer(ref);
      return;
    }

    if (wantsMatches) {
      deepLinkHandled.current = true;
      router.replace('/profile', undefined, { shallow: true });
      setEmpFilterMatchOnly(true);
      setActiveTab('browse');
    }
    // handleMessageEmployer is a stable function declaration in this component.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady, router.query.message, router.query.matches, profile, employersLoading]);

  // Check profile completeness
  // Counts core profile fields + at least one uploaded document + at least one
  // reference. WhatsApp is no longer a separate contact channel (on-platform
  // messaging only), and the free-text "certificates" field is replaced by
  // actual document uploads.
  const getCompleteness = (p) => {
    if (!p) return 0;
    const coreFields = ['firstName', 'lastName', 'age', 'city', 'category', 'bio', 'email', 'photo', 'education'];
    const filledCore = coreFields.filter(f => p[f] && p[f].toString().trim()).length;
    const hasDoc = documents.length > 0 ? 1 : 0;
    const hasRef = references.length > 0 ? 1 : 0;
    const total = coreFields.length + 2; // +1 doc, +1 ref
    return Math.round(((filledCore + hasDoc + hasRef) / total) * 100);
  };

  // ─── AUTH ERROR ─────────────────────────────────────────────────────────────
  if (authError) {
    return (
      <>
        <Head><title>{t.page_title}</title><meta name="robots" content="noindex, nofollow" /></Head>
        <div className="register-body">
          <nav className="register-nav"><BrandWordmark /></nav>
          <div className="register-container" style={{ maxWidth: '480px', marginLeft: 'auto', marginRight: 'auto' }}>
            <div className="card" style={{ padding: '40px 32px', textAlign: 'center' }}>
              <div style={{ marginBottom: '16px', color: '#006a62', display: 'flex', justifyContent: 'center' }}><IconLock /></div>
              <h1 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}>{t.login_required}</h1>
              <Link href={`/login?next=${encodeURIComponent(router.asPath)}`} className="btn-next" style={{ display: 'inline-block', marginTop: '16px', textDecoration: 'none' }}>{t.login_btn}</Link>
              <div style={{ marginTop: '14px' }}>
                <Link href="/" style={{ fontSize: '14px', color: '#006a62', textDecoration: 'none', fontWeight: 600 }}>{t.back_home}</Link>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  // ─── LOADING ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <>
        <Head><title>{t.page_title}</title><meta name="robots" content="noindex, nofollow" /></Head>
        <div className="register-body">
          <nav className="register-nav"><BrandWordmark /></nav>
          <div className="register-container" style={{ maxWidth: '600px', marginLeft: 'auto', marginRight: 'auto' }}>
            <div className="card" style={{ padding: '60px 32px', textAlign: 'center' }}>
              <div style={{ margin: '0 auto 16px', width: '40px', height: '40px', border: '3px solid #e5e7eb', borderTop: '3px solid #006a62', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              <p style={{ color: 'var(--gray-500)' }}>{t.loading}</p>
            </div>
          </div>
        </div>
        <style jsx>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
      </>
    );
  }

  const p = profile;
  const photoSrc = photoPreview || p.photo || null;
  const completeness = getCompleteness(p);
  const totalUnread = conversations.reduce((sum, c) => sum + (c.unread_count || 0), 0);

  // ─── Families looking for someone like her ──────────────────────────────
  // The same rule the match emails use (lib/matching.js), applied to the
  // browse list she already has loaded. A helper who gets told "a family in
  // Bangkok is looking for a housekeeper" should be able to find that family
  // without rebuilding the filter from memory.
  const matchingEmployers = matchingEmployersFor(
    { city: p.city, additionalCities: p.additionalCities, category: p.category },
    employers
  );
  const matchRefs = new Set(matchingEmployers.map(e => e.ref).filter(Boolean));

  // ─── Browse employers: filtered list ────────────────────────────────────
  const filteredEmployers = employers.filter(e => {
    if (empFilterMatchOnly && !(e.ref && matchRefs.has(e.ref))) return false;
    // Slug comparison — see employers-browse.js for why both spellings exist.
    // City + area in one rule: a family that named no area shows under every
    // area of its city, and Hua Hin finds "Prachuap Khiri Khan → Hua Hin".
    if (!areaFilterMatches(e, empFilterCity, empFilterArea)) return false;
    if (empFilterLooking && !e.lookingFor?.toLowerCase().includes(empFilterLooking.toLowerCase())) return false;
    return true;
  });

  const empActiveFilterCount =
    (empFilterMatchOnly ? 1 : 0) + (empFilterCity ? 1 : 0) +
    (empFilterLooking ? 1 : 0) + (empFilterArea ? 1 : 0);

  const resetEmpFilters = () => {
    setEmpFilterMatchOnly(false);
    setEmpFilterCity('');
    setEmpFilterLooking('');
    setEmpFilterArea('');
  };

  // Open the browse tab already narrowed to her matches.
  const showMyMatches = () => {
    setEmpFilterMatchOnly(true);
    setEmpFilterCity('');
    setEmpFilterLooking('');
    setEmpFilterArea('');
    setActiveTab('browse');
    if (editing) cancelEditing();
  };

  const arrangementLabel = (val) => {
    if (val === 'live_in') return t.browse_live_in;
    if (val === 'live_out') return t.browse_live_out;
    if (val === 'either') return t.browse_either;
    return val || '';
  };

  // Unique "looking for" values for the filter dropdown
  const lookingForOptions = [...new Set(
    employers
      .flatMap(e => (e.lookingFor || '').split(/,\s*/))
      .filter(Boolean)
      .map(s => s.trim())
  )].sort();

  async function handleMessageEmployer(employerRef) {
    setStartingEmpConv(employerRef);
    try {
      const { conversation_id } = await startConversationAsHelper(employerRef);

      // Try to find this conversation in the (filtered) list
      let conv = null;
      try {
        const data = await fetchConversations('helper');
        setConversations(data.conversations || []);
        conv = (data.conversations || []).find(c => c.id === conversation_id);
      } catch { /* ignore — we'll fall through to the synthetic conv below */ }

      setActiveTab('messages');

      if (conv) {
        // Conversation already has messages — open it normally
        openConversation(conv);
      } else {
        // Empty/new conversation: the GET /api/conversations filter hides
        // conversations with zero messages, so we synthesize a conv object
        // so the composer opens and the helper can send their first message.
        const emp = employers.find(e => e.ref === employerRef);
        const syntheticConv = {
          id: conversation_id,
          created_at: new Date().toISOString(),
          last_message_at: new Date().toISOString(),
          unread_count: 0,
          last_message: null,
          counterparty: emp ? {
            ref: emp.ref,
            firstName: emp.firstName,
            lastName: emp.lastName || '',
            photo: emp.photo || null,
            city: emp.city,
          } : { ref: employerRef, firstName: 'Employer', lastName: '', photo: null },
        };
        setSelectedConv(syntheticConv);
        setMessages([]);
        setLoadingMsgs(false);
      }
    } catch (err) {
      console.error('Failed to start conversation:', err);
      if (err.code === 'outreach_limit_phone') {
        setMsgToast(t.err_outreach_limit_phone);
      } else if (err.code === 'outreach_limit') {
        setMsgToast(t.err_outreach_limit);
      } else if (err.code === 'profile_hidden') {
        setMsgToast(t.err_profile_hidden);
      } else {
        setMsgToast(err.message || 'Failed to start conversation');
      }
    }
    setStartingEmpConv(null);
  }

  // ─── MAIN RENDER ────────────────────────────────────────────────────────────
  return (
    <>
      <Head><title>{t.page_title}</title><meta name="robots" content="noindex, nofollow" /></Head>
      <style jsx>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>

      {cropSrc && (
        <PhotoCropModal
          src={cropSrc}
          t={t}
          onCancel={closeCropper}
          onConfirm={handleCroppedPhoto}
        />
      )}

      <div style={{ minHeight: '100vh', background: '#f8f9fa' }}>
        {/* Top Nav – Putzperle style */}
        <nav style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: isMobile ? '14px 18px' : '18px 40px',
          background: 'white', borderBottom: '1px solid #e5e7eb',
          position: 'sticky', top: 0, zIndex: 50,
        }}>
          <button
            onClick={() => { setActiveTab('dashboard'); if (editing) cancelEditing(); }}
            style={{ fontSize: isMobile ? '22px' : '26px', fontWeight: 800, background: 'none', border: 'none', cursor: 'pointer', color: '#1B3A4B', padding: 0, letterSpacing: '-0.5px', fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Thai<span style={{ color: '#006a62' }}>Helper</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '18px' : '36px' }}>
            {/* Help */}
            <a
              href="mailto:support@thaihelper.app"
              aria-label={t.nav_help}
              style={{ fontSize: '16px', fontWeight: 500, color: '#374151', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <IconHelp />
              {!isMobile && t.nav_help}
            </a>

            {/* Browse Employers */}
            <button
              onClick={() => { setActiveTab('browse'); if (editing) cancelEditing(); }}
              aria-label={t.tab_browse}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                fontSize: '16px', fontWeight: 500,
                color: activeTab === 'browse' ? '#006a62' : '#374151',
                display: 'flex', alignItems: 'center', gap: '8px', padding: 0,
              }}
            >
              <IconSearch />
              {!isMobile && t.tab_browse}
            </button>

            {/* Messages */}
            <button
              onClick={() => { setActiveTab('messages'); if (editing) cancelEditing(); }}
              aria-label={t.tab_messages}
              style={{
                position: 'relative', background: 'none', border: 'none', cursor: 'pointer',
                fontSize: '16px', fontWeight: 500,
                color: activeTab === 'messages' ? '#006a62' : '#374151',
                display: 'flex', alignItems: 'center', gap: '8px', padding: 0,
              }}
            >
              <IconMessage />
              {!isMobile && t.tab_messages}
              {totalUnread > 0 && (
                <span style={{
                  position: 'absolute', top: '-6px', right: isMobile ? '-8px' : '-12px',
                  minWidth: '18px', height: '18px', borderRadius: '9px',
                  background: '#dc2626', color: 'white',
                  fontSize: '11px', fontWeight: 700,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  padding: '0 5px', border: '2px solid white',
                }}>{totalUnread}</span>
              )}
            </button>

            {/* Profile avatar with dropdown */}
            <div data-profile-menu style={{ position: 'relative' }}>
              <button
                onClick={(e) => { e.stopPropagation(); setMenuOpen(o => !o); }}
                style={{
                  width: '46px', height: '46px', borderRadius: '50%', overflow: 'hidden',
                  background: '#e6f5f3', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  border: '2px solid #006a62', cursor: 'pointer', padding: 0,
                }}
                aria-label="Profile menu"
              >
                {photoSrc ? (
                  <img src={photoSrc} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <span style={{ fontSize: '17px', fontWeight: 700, color: '#006a62' }}>
                    {(p.firstName || '').charAt(0).toUpperCase()}{(p.lastName || '').charAt(0).toUpperCase()}
                  </span>
                )}
              </button>

              {menuOpen && (
                <div style={{
                  position: 'absolute', top: 'calc(100% + 12px)', right: 0,
                  minWidth: isMobile ? '260px' : '280px',
                  maxWidth: 'calc(100vw - 32px)',
                  background: 'white',
                  borderRadius: '16px', boxShadow: '0 16px 48px rgba(0,0,0,0.14)',
                  border: '1px solid #e5e7eb', overflow: 'hidden', zIndex: 100,
                }}>
                  {/* User info header */}
                  <div style={{ padding: '20px 22px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div style={{ width: '52px', height: '52px', borderRadius: '50%', overflow: 'hidden', background: '#e6f5f3', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #006a62', flexShrink: 0 }}>
                      {photoSrc ? (
                        <img src={photoSrc} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <span style={{ fontSize: '18px', fontWeight: 700, color: '#006a62' }}>
                          {(p.firstName || '').charAt(0).toUpperCase()}{(p.lastName || '').charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: '15px', fontWeight: 600, color: '#1a1a1a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.firstName} {p.lastName}</div>
                      {p.email && <div style={{ fontSize: '13px', color: '#999', marginTop: '3px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.email}</div>}
                    </div>
                  </div>

                  {/* Menu items */}
                  <div style={{ padding: '8px 0' }}>
                    <MenuItem icon={<IconDashboard />} label={t.menu_dashboard} onClick={() => { setActiveTab('dashboard'); setMenuOpen(false); if (editing) cancelEditing(); }} />
                    <MenuItem icon={<IconSearch />} label={t.browse_title} onClick={() => { setActiveTab('browse'); setMenuOpen(false); if (editing) cancelEditing(); }} />
                    <MenuItem icon={<IconUser />} label={t.menu_profile} onClick={() => { setActiveTab('profile'); setMenuOpen(false); }} />
                    <MenuItem icon={<IconCompass />} label={t.menu_directory} onClick={() => { setMenuOpen(false); router.push('/directory'); }} />


                    {/* Language quick switch */}
                    <div style={{ padding: '12px 22px 10px', borderTop: '1px solid #f3f4f6', marginTop: '6px' }}>
                      <div style={{ fontSize: '12px', fontWeight: 700, color: '#999', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '10px' }}>Language</div>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        {[{ c: 'en', l: 'EN' }, { c: 'th', l: 'TH' }].map(x => (
                          <button
                            key={x.c}
                            onClick={() => changeLang(x.c)}
                            style={{
                              flex: 1, padding: '8px 12px', borderRadius: '8px',
                              border: lang === x.c ? '2px solid #006a62' : '1px solid #e5e7eb',
                              background: lang === x.c ? '#e6f5f3' : 'white',
                              color: lang === x.c ? '#006a62' : '#666',
                              fontSize: '14px', fontWeight: 700, cursor: 'pointer',
                            }}
                          >{x.l}</button>
                        ))}
                      </div>
                    </div>

                    <div style={{ borderTop: '1px solid #f3f4f6', marginTop: '6px' }}>
                      <MenuItem icon={<IconLogout />} label={t.logout} onClick={handleLogout} danger />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </nav>

        {/* Content */}
        <div style={{ maxWidth: '800px', margin: '0 auto', padding: isMobile ? '18px 14px' : '24px 16px' }}>

          {/* Success message */}
          {savedMsg && (
            <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '12px', padding: '12px 16px', marginBottom: '16px', color: '#059669', fontSize: '15px', textAlign: 'center', fontWeight: 600 }}>
              {savedMsg}
            </div>
          )}

          {/* Push notifications opt-in — shown at the very top whenever the
              user hasn't decided yet. Self-hides after grant or "Later". */}
          <PushNotificationBanner lang={lang} />

          {/* Android app install CTA — only shows on Android devices for
              helpers whose email is on the Play Store closed-test whitelist.
              Dismissible for 7 days. */}
          <AndroidAppBanner lang={lang} />

          {/* ─── DASHBOARD TAB ──────────────────────────────────────────── */}
          {activeTab === 'dashboard' && (
            <>
              {/* Hero card – gradient with greeting + ring */}
              <div style={{
                position: 'relative', overflow: 'hidden',
                background: 'linear-gradient(135deg, #006a62 0%, #00897e 50%, #00b29c 100%)',
                borderRadius: '20px',
                padding: isMobile ? '22px 22px 24px' : '32px 36px',
                marginBottom: '20px',
                color: 'white',
                boxShadow: '0 12px 32px rgba(0, 106, 98, 0.25)',
              }}>
                {/* Decorative blobs */}
                <div aria-hidden style={{ position: 'absolute', top: '-60px', right: '-60px', width: '200px', height: '200px', borderRadius: '50%', background: 'rgba(255,255,255,0.08)' }} />
                <div aria-hidden style={{ position: 'absolute', bottom: '-80px', left: '-40px', width: '180px', height: '180px', borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />

                <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: isMobile ? '16px' : '28px', flexDirection: isMobile ? 'column' : 'row', textAlign: isMobile ? 'center' : 'left' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '5px 12px', borderRadius: '999px', background: 'rgba(255,255,255,0.18)', backdropFilter: 'blur(8px)', fontSize: '12px', fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', marginBottom: '12px' }}>
                      <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#7dffb0', boxShadow: '0 0 0 3px rgba(125,255,176,0.3)' }} />
                      {t.dash_status_active} · {p.helper_ref || p.ref || ''}
                    </div>
                    <h1 style={{ fontSize: isMobile ? '24px' : '30px', fontWeight: 800, margin: '0 0 8px', lineHeight: 1.15, letterSpacing: '-0.5px' }}>
                      {getGreeting(t)}, {p.firstName} 👋
                    </h1>
                    <p style={{ fontSize: isMobile ? '14px' : '15px', margin: 0, opacity: 0.92, lineHeight: 1.5, maxWidth: '460px' }}>
                      {completeness === 100 ? t.dash_subtitle_live : t.dash_subtitle_incomplete}
                    </p>
                  </div>

                  {/* Completeness ring */}
                  <CompletenessRing percent={completeness} />
                </div>
              </div>

              {/* No number yet → ask here, first thing after the greeting.
                  She is NOT logged out and nothing blocks her: she can scroll
                  straight past it, and it disappears for good once the number
                  is in. Two reasons are named because they are the two she
                  feels — getting back in without her email, and hearing that
                  a family wrote. */}
              {process.env.NEXT_PUBLIC_PHONE_VERIFICATION_ENABLED === 'true' && !profile?.phoneVerifiedAt && (
                <div style={{ marginBottom: '20px' }}>
                  <PhoneVerificationCard
                    role="helper"
                    prompt
                    phoneVerifiedAt={profile?.phoneVerifiedAt}
                    phoneNumber={profile?.phoneNumber}
                    phoneCountryCode={profile?.phoneCountryCode}
                    lang={lang}
                    onVerified={fetchProfile}
                  />
                </div>
              )}

              {/* Availability quick toggle */}
              <div style={{ marginBottom: '20px', background: 'white', borderRadius: '16px', border: '1px solid #E2ECF0', padding: isMobile ? '16px' : '20px' }}>
                <div style={{ marginBottom: '12px' }}>
                  <div style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', color: '#1B3A4B', marginBottom: '4px' }}>
                    {t.avail_title}
                  </div>
                  <div style={{ fontSize: '13px', color: '#6B8999' }}>
                    {t.avail_subtitle}
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)', gap: '8px' }}>
                  {AVAILABILITY_VALUES.map((s) => {
                    const isActive = (p.availabilityStatus || 'available') === s;
                    const palette = {
                      available:      { active: '#006a62', text: '#006a62', soft: 'rgba(0,106,98,0.08)' },
                      open_to_offers: { active: '#F4A261', text: '#A6612A', soft: 'rgba(244,162,97,0.12)' },
                      working:        { active: '#1B3A4B', text: '#1B3A4B', soft: 'rgba(27,58,75,0.08)' },
                      hidden:         { active: '#6B8999', text: '#6B8999', soft: 'rgba(107,137,153,0.10)' },
                    }[s];
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => handleAvailabilityChange(s)}
                        disabled={availSaving}
                        style={{
                          padding: isMobile ? '10px 8px' : '12px 14px',
                          borderRadius: '12px',
                          border: `2px solid ${isActive ? palette.active : '#E2ECF0'}`,
                          background: isActive ? palette.active : 'white',
                          color: isActive ? 'white' : palette.text,
                          fontWeight: 700,
                          fontSize: isMobile ? '12px' : '13px',
                          cursor: availSaving ? 'wait' : 'pointer',
                          transition: 'all 0.15s',
                          fontFamily: 'inherit',
                          textAlign: 'center',
                          lineHeight: 1.25,
                        }}
                        onMouseEnter={(e) => { if (!isActive && !availSaving) e.currentTarget.style.background = palette.soft; }}
                        onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.background = 'white'; }}
                      >
                        {AVAILABILITY_LABELS[s][lang === 'th' ? 'th' : 'en']}
                      </button>
                    );
                  })}
                </div>
                {/* One-line hint describing what the active status does. */}
                <div style={{ marginTop: '10px', fontSize: '12.5px', color: '#6B8999', lineHeight: 1.5 }}>
                  {t[`avail_hint_${p.availabilityStatus || 'available'}`]}
                </div>
                {/* Hidden is easy to forget about — say so plainly, and make
                    clear the account itself is still there. */}
                {p.availabilityStatus === 'hidden' && (
                  <div style={{
                    display: 'flex', gap: '10px', alignItems: 'flex-start',
                    marginTop: '12px', padding: '12px 14px',
                    background: '#F1F5F7', border: '1px solid #D8E3E8',
                    borderRadius: '12px',
                  }}>
                    <span style={{ fontSize: '18px', lineHeight: 1.3 }} aria-hidden>🔒</span>
                    <p style={{ margin: 0, fontSize: '13px', color: '#1B3A4B', lineHeight: 1.55 }}>
                      {t.avail_hidden_banner}
                    </p>
                  </div>
                )}
              </div>

              {/* Stats row – real metrics */}
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(3, 1fr)' : 'repeat(3, 1fr)', gap: isMobile ? '8px' : '12px', marginBottom: '20px' }}>
                <MiniStat
                  label={t.dash_stat_messages}
                  value={conversations.length}
                  badge={totalUnread > 0 ? `${totalUnread} ${t.dash_stat_unread}` : null}
                  icon={<IconMessage />}
                  accent="#006a62"
                  bg="#e6f5f3"
                  onClick={() => setActiveTab('messages')}
                  isMobile={isMobile}
                />
                <MiniStat
                  label={t.dash_stat_documents}
                  value={documents.length}
                  icon={<IconFile size={20} />}
                  accent="#6366f1"
                  bg="#eef2ff"
                  isMobile={isMobile}
                />
                <MiniStat
                  label={t.dash_stat_references}
                  value={references.length}
                  icon={<IconUser />}
                  accent="#f59e0b"
                  bg="#fef3c7"
                  isMobile={isMobile}
                />
              </div>

              {/* Families looking for her — the answer to "I don't see any
                  work in my profile". The match emails name a family; this
                  is where she finds all of them again. */}
              <MatchPanel
                t={t}
                lang={lang}
                loading={employersLoading}
                matches={matchingEmployers}
                onMessage={handleMessageEmployer}
                startingEmpConv={startingEmpConv}
                onSeeAll={showMyMatches}
                isMobile={isMobile}
              />

              {/* Profile completeness */}
              <div style={{ background: 'white', borderRadius: '16px', padding: isMobile ? '20px' : '24px', marginBottom: '16px', border: '1px solid #e5e7eb' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: '#1a1a1a' }}>{t.dash_tip_title}</h3>
                  <span style={{ fontSize: '15px', fontWeight: 700, color: completeness === 100 ? '#059669' : '#f59e0b' }}>{completeness}%</span>
                </div>
                <div style={{ height: '8px', background: '#f3f4f6', borderRadius: '4px', overflow: 'hidden', marginBottom: '12px' }}>
                  <div style={{ height: '100%', width: `${completeness}%`, background: completeness === 100 ? '#059669' : '#006a62', borderRadius: '4px', transition: 'width 0.5s' }} />
                </div>
                <p style={{ fontSize: '14px', color: '#666', margin: '0 0 16px', lineHeight: 1.5 }}>{t.dash_tip_text}</p>
                <button onClick={() => { setActiveTab('profile'); startEditing(); }} style={{
                  padding: '8px 20px', borderRadius: '8px', border: 'none',
                  background: '#006a62', color: 'white', fontSize: '14px', fontWeight: 600, cursor: 'pointer',
                }}>
                  {t.dash_tip_btn}
                </button>
              </div>

              {/* ─── DOCUMENTS SECTION ──────────────────────────────── */}
              <div style={{ background: 'white', borderRadius: '16px', padding: isMobile ? '20px' : '24px', marginBottom: '16px', border: '1px solid #e5e7eb' }}>
                <h3 style={{ fontSize: '17px', fontWeight: 700, margin: '0 0 12px', color: '#1a1a1a' }}>{t.doc_title}</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', width: '100%' }}>
                  <select value={docType} onChange={e => setDocType(e.target.value)} style={{ flex: 1, minWidth: 0, padding: '8px 12px', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '14px', background: 'white' }}>
                    <option value="certificate">{t.doc_type_certificate}</option>
                    <option value="resume">{t.doc_type_resume}</option>
                    <option value="id">{t.doc_type_id}</option>
                    <option value="reference">{t.doc_type_reference}</option>
                    <option value="other">{t.doc_type_other}</option>
                  </select>
                  <label style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#006a62', color: 'white', fontSize: '14px', fontWeight: 600, cursor: uploadingDoc ? 'wait' : 'pointer', opacity: uploadingDoc ? 0.6 : 1, whiteSpace: 'nowrap', flexShrink: 0 }}>
                    {uploadingDoc ? t.doc_uploading : t.doc_upload}
                    <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={handleDocUpload} disabled={uploadingDoc} style={{ display: 'none' }} />
                  </label>
                </div>
                <p style={{ fontSize: '12px', color: '#999', margin: '0 0 16px' }}>{t.doc_max_size}</p>

                {documents.length === 0 ? (
                  <p style={{ fontSize: '15px', color: '#999', textAlign: 'center', padding: '24px 0' }}>{t.doc_empty}</p>
                ) : (
                  <div style={{ display: 'grid', gap: '8px' }}>
                    {documents.map(doc => (
                      <div key={doc.id} style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '14px', background: '#f9fafb', borderRadius: '10px' }}>
                        <span style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#e6f5f3', color: '#006a62', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          {doc.mime_type?.includes('pdf') ? <IconFile size={22} /> : <IconImage size={22} />}
                        </span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: '15px', fontWeight: 600, color: '#333', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doc.file_name}</div>
                          <div style={{ fontSize: '12px', color: '#999' }}>
                            <span style={{ padding: '1px 6px', borderRadius: '4px', background: '#e6f5f3', color: '#006a62', fontWeight: 600, marginRight: '8px' }}>
                              {t[`doc_type_${doc.file_type}`] || doc.file_type}
                            </span>
                            {doc.file_size ? `${(doc.file_size / 1024).toFixed(0)} KB` : ''}
                            {' · '}{new Date(doc.uploaded_at).toLocaleDateString()}
                          </div>
                        </div>
                        <button onClick={() => handleDocDelete(doc.id)} style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: '16px', padding: '4px 8px' }} title="Delete">✕</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* ─── REFERENCES SECTION ─────────────────────────────── */}
              <div style={{ background: 'white', borderRadius: '16px', padding: isMobile ? '20px' : '24px', marginBottom: '16px', border: '1px solid #e5e7eb' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '17px', fontWeight: 700, margin: 0, color: '#1a1a1a' }}>{t.ref_title}</h3>
                  {!showRefForm && (
                    <button onClick={() => { resetRefForm(); setShowRefForm(true); }} style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#006a62', color: 'white', fontSize: '14px', fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0 }}>+ {t.ref_add}</button>
                  )}
                </div>

                {showRefForm && (
                  <div style={{ background: '#f9fafb', borderRadius: '12px', padding: '16px', marginBottom: '16px' }}>
                    <div style={{ display: 'grid', gap: '10px' }}>
                      <div>
                        <label htmlFor="f-refform-reference-name" style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#888', marginBottom: '4px' }}>{t.ref_name} *</label>
                        <input id="f-refform-reference-name" type="text" value={refForm.reference_name} onChange={e => setRefForm(prev => ({ ...prev, reference_name: e.target.value }))} style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '15px' }} />
                      </div>
                      <div>
                        <label htmlFor="f-refform-relationship" style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#888', marginBottom: '4px' }}>{t.ref_relationship}</label>
                        <select id="f-refform-relationship" value={refForm.relationship} onChange={e => setRefForm(prev => ({ ...prev, relationship: e.target.value }))} style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '15px', background: 'white' }}>
                          <option value="employer">{t.ref_rel_employer}</option>
                          <option value="colleague">{t.ref_rel_colleague}</option>
                          <option value="trainer">{t.ref_rel_trainer}</option>
                          <option value="other">{t.ref_rel_other}</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="f-refform-contact-info" style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#888', marginBottom: '4px' }}>{t.ref_contact}</label>
                        <input id="f-refform-contact-info" type="text" value={refForm.contact_info} onChange={e => setRefForm(prev => ({ ...prev, contact_info: e.target.value }))} placeholder="Email or phone" style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '15px' }} />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#888', marginBottom: '8px' }}>{t.ref_text}</label>
                        <div style={{ display: 'flex', gap: '4px', marginBottom: '8px' }}>
                          <button
                            type="button"
                            onClick={() => { setRefInputMode('text'); setRefFile(null); }}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '7px 14px', borderRadius: '6px', border: refInputMode === 'text' ? '2px solid #006a62' : '1px solid #e5e7eb', background: refInputMode === 'text' ? '#e6f5f3' : 'white', color: refInputMode === 'text' ? '#006a62' : '#666', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}
                          >
                            <IconType size={14} /> {lang === 'th' ? 'พิมพ์ข้อความ' : lang === 'my' ? "စာသားရိုက်ထည့်ပါ" : 'Type Text'}
                          </button>
                          <button
                            type="button"
                            onClick={() => { setRefInputMode('file'); setRefForm(prev => ({ ...prev, reference_text: '' })); }}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '7px 14px', borderRadius: '6px', border: refInputMode === 'file' ? '2px solid #006a62' : '1px solid #e5e7eb', background: refInputMode === 'file' ? '#e6f5f3' : 'white', color: refInputMode === 'file' ? '#006a62' : '#666', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}
                          >
                            <IconUpload size={14} /> {lang === 'th' ? 'อัปโหลด PDF' : lang === 'my' ? "PDF ကို အပ်လုဒ်လုပ်ပါ" : 'Upload PDF'}
                          </button>
                        </div>
                        {refInputMode === 'text' ? (
                          <textarea value={refForm.reference_text} onChange={e => setRefForm(prev => ({ ...prev, reference_text: e.target.value }))} rows={3} style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '15px', resize: 'vertical', fontFamily: 'inherit' }} />
                        ) : (
                          <div style={{ border: '2px dashed #e5e7eb', borderRadius: '8px', padding: '16px', textAlign: 'center' }}>
                            {refFile ? (
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', color: '#333' }}>
                                <IconFile size={16} />
                                <span style={{ fontSize: '15px' }}>{refFile.name}</span>
                                <button type="button" onClick={() => setRefFile(null)} style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: '16px', marginLeft: '4px' }}>✕</button>
                              </div>
                            ) : (
                              <label style={{ cursor: 'pointer', display: 'block' }}>
                                <div style={{ color: '#006a62', marginBottom: '6px', display: 'flex', justifyContent: 'center' }}><IconFolderOpen /></div>
                                <span style={{ fontSize: '15px', color: '#006a62', fontWeight: 600 }}>{lang === 'th' ? 'เลือกไฟล์' : lang === 'my' ? "ဖိုင်ကို ရွေးချယ်ပါ" : 'Choose file'}</span>
                                <p style={{ fontSize: '13px', color: '#999', marginTop: '4px' }}>PDF, JPG, PNG (max 10 MB)</p>
                                <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={e => setRefFile(e.target.files[0] || null)} style={{ display: 'none' }} />
                              </label>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
                      <button onClick={resetRefForm} style={{ padding: '6px 16px', borderRadius: '8px', border: '1px solid #e5e7eb', background: 'white', color: '#666', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>{t.ref_cancel}</button>
                      <button onClick={handleRefSave} disabled={uploadingRef} style={{ padding: '6px 16px', borderRadius: '8px', border: 'none', background: '#006a62', color: 'white', fontSize: '13px', fontWeight: 600, cursor: uploadingRef ? 'wait' : 'pointer', opacity: uploadingRef ? 0.6 : 1 }}>{uploadingRef ? (lang === 'th' ? 'กำลังบันทึก...' : lang === 'my' ? "သိမ်းဆည်းနေသည်..." : 'Saving...') : t.ref_save}</button>
                    </div>
                  </div>
                )}

                {references.length === 0 && !showRefForm ? (
                  <p style={{ fontSize: '15px', color: '#999', textAlign: 'center', padding: '24px 0' }}>{t.ref_empty}</p>
                ) : (
                  <div style={{ display: 'grid', gap: '8px' }}>
                    {references.map(ref => (
                      <div key={ref.id} style={{ padding: '14px', background: '#f9fafb', borderRadius: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <div>
                            <div style={{ fontSize: '15px', fontWeight: 600, color: '#333' }}>{ref.reference_name}</div>
                            <div style={{ fontSize: '13px', color: '#999', marginTop: '2px' }}>
                              <span style={{ padding: '1px 6px', borderRadius: '4px', background: '#eef2ff', color: '#6366f1', fontWeight: 600 }}>
                                {t[`ref_rel_${ref.relationship}`] || ref.relationship}
                              </span>
                              {ref.contact_info && <span style={{ marginLeft: '8px' }}>{ref.contact_info}</span>}
                            </div>
                            {ref.reference_text && (
                              <p style={{ fontSize: '14px', color: '#555', margin: '8px 0 0', lineHeight: 1.5, fontStyle: 'italic' }}>{ref.reference_text}</p>
                            )}
                          </div>
                          <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
                            <button onClick={() => handleRefEdit(ref)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px 6px', color: '#666', display: 'flex', alignItems: 'center' }} title="Edit"><IconEdit size={16} /></button>
                            <button onClick={() => handleRefDelete(ref.id)} style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: '16px', padding: '2px 6px' }}>✕</button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Get noticed faster – tips card */}
              {completeness < 100 && (
                <div style={{
                  position: 'relative', overflow: 'hidden',
                  background: 'linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)',
                  borderRadius: '16px',
                  padding: isMobile ? '22px' : '28px',
                  border: '1px solid #fed7aa',
                }}>
                  <div aria-hidden style={{ position: 'absolute', top: '-30px', right: '-30px', fontSize: '120px', opacity: 0.12 }}>✨</div>
                  <h3 style={{ fontSize: '17px', fontWeight: 800, margin: '0 0 14px', color: '#9a3412', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>✨</span> {t.dash_promo_title}
                  </h3>
                  <ul style={{ margin: '0 0 18px', padding: 0, listStyle: 'none', display: 'grid', gap: '10px' }}>
                    {[t.dash_promo_tip1, t.dash_promo_tip2, t.dash_promo_tip3].map((tip, i) => (
                      <li key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '15px', color: '#7c2d12' }}>
                        <span style={{ width: '20px', height: '20px', borderRadius: '50%', background: '#f97316', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 800, flexShrink: 0 }}>✓</span>
                        {tip}
                      </li>
                    ))}
                  </ul>
                  <button onClick={() => { setActiveTab('profile'); startEditing(); }} style={{
                    padding: '10px 22px', borderRadius: '10px', border: 'none',
                    background: '#f97316', color: 'white', fontSize: '15px', fontWeight: 700, cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(249,115,22,0.3)',
                  }}>
                    {t.dash_promo_cta}
                  </button>
                </div>
              )}

              {/* ─── INVITE A FRIEND ────────────────────────────────── */}
              <InviteFriendCard inviteCode={profile?.inviteCode} lang={lang} isMobile={isMobile} />

              {/* ─── EMAIL NOTIFICATIONS SECTION ────────────────────── */}
              <div style={{
                background: 'white', borderRadius: '16px',
                padding: isMobile ? '20px' : '24px', marginTop: '16px',
                border: '1px solid #e5e7eb',
              }}>
                <h3 style={{ fontSize: '17px', fontWeight: 700, margin: '0 0 14px', color: '#1a1a1a' }}>
                  {t.notify_title}
                </h3>
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={profile?.notifyOnMessage !== false}
                    onChange={e => handleToggleNotify(e.target.checked)}
                    disabled={notifySaving}
                    style={{ marginTop: '3px', width: '20px', height: '20px', accentColor: '#006a62', cursor: notifySaving ? 'wait' : 'pointer' }}
                  />
                  <span style={{ flex: 1 }}>
                    <span style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#1a1a1a' }}>
                      {t.notify_label}
                    </span>
                    <span style={{ display: 'block', fontSize: '12px', color: '#6b7280', marginTop: '4px', lineHeight: 1.5 }}>
                      {t.notify_hint}
                    </span>
                    {notifySaving && (
                      <span style={{ display: 'inline-block', fontSize: '11px', color: '#9ca3af', marginTop: '6px' }}>
                        {t.notify_saving}
                      </span>
                    )}
                    {notifySaved && !notifySaving && (
                      <span style={{ display: 'inline-block', fontSize: '11px', color: '#059669', marginTop: '6px', fontWeight: 600 }}>
                        ✓ {t.notify_saved}
                      </span>
                    )}
                  </span>
                </label>
              </div>

              {/* ─── PUSH NOTIFICATIONS SECTION ─────────────────────── */}
              <PushNotificationToggle lang={lang} />

              {/* Already verified: the card stays here, at the bottom, as a
                  plain settings card for changing the number. The ASK lives
                  at the top of this tab instead (see above) — buried down
                  here behind the word "optional" it collected 94 numbers in
                  ten weeks out of ~1000 helpers who have none.
                  Hidden until SMS is configured, so nobody meets a dead button. */}
              {process.env.NEXT_PUBLIC_PHONE_VERIFICATION_ENABLED === 'true' && profile?.phoneVerifiedAt && (
              <PhoneVerificationCard
                role="helper"
                phoneVerifiedAt={profile?.phoneVerifiedAt}
                phoneNumber={profile?.phoneNumber}
                phoneCountryCode={profile?.phoneCountryCode}
                lang={lang}
                onVerified={fetchProfile}
              />
              )}
            </>
          )}

          {/* ─── BROWSE EMPLOYERS TAB ─────────────────────────────────── */}
          {activeTab === 'browse' && (
            <BrowseEmployersTab
              t={t}
              lang={lang}
              loading={employersLoading}
              employers={filteredEmployers}
              totalCount={filteredEmployers.length}
              empFilterMatchOnly={empFilterMatchOnly} setEmpFilterMatchOnly={setEmpFilterMatchOnly}
              matchCount={matchingEmployers.length}
              empFilterCity={empFilterCity} setEmpFilterCity={setEmpFilterCity}
              empFilterLooking={empFilterLooking} setEmpFilterLooking={setEmpFilterLooking}
              empFilterArea={empFilterArea} setEmpFilterArea={setEmpFilterArea}
              empActiveFilterCount={empActiveFilterCount}
              resetEmpFilters={resetEmpFilters}
              lookingForOptions={lookingForOptions}
              arrangementLabel={arrangementLabel}
              onMessageEmployer={handleMessageEmployer}
              startingEmpConv={startingEmpConv}
              empMobileFiltersOpen={empMobileFiltersOpen}
              setEmpMobileFiltersOpen={setEmpMobileFiltersOpen}
            />
          )}

          {/* ─── MESSAGES TAB ───────────────────────────────────────────── */}
          {activeTab === 'messages' && (
            <>
              {msgToast && (
                <div style={{
                  background: '#fff7ed',
                  border: '1px solid #fed7aa',
                  color: '#9a3412',
                  padding: '12px 16px',
                  borderRadius: '12px',
                  marginBottom: '16px',
                  fontSize: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}>
                  <span>{msgToast}</span>
                  <button
                    onClick={() => setMsgToast('')}
                    style={{
                      background: 'none', border: 'none', color: '#9a3412',
                      cursor: 'pointer', fontSize: '18px', padding: 0, lineHeight: 1,
                    }}
                  >×</button>
                </div>
              )}
              {!selectedConv ? (
                <>
                  {/* Back-to-dashboard link — otherwise there's no obvious way
                      out of the messages list once you're in. The header logo
                      is clickable too but that's not discoverable for users. */}
                  <button
                    onClick={() => { setActiveTab('dashboard'); if (editing) cancelEditing(); }}
                    style={{
                      background: 'none', border: 'none', padding: 0, marginBottom: '12px',
                      color: '#006a62', fontSize: '14px', fontWeight: 600, cursor: 'pointer',
                      display: 'inline-flex', alignItems: 'center', gap: '6px',
                    }}
                  >
                    <span aria-hidden="true">←</span> {t.menu_dashboard}
                  </button>
                  <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#1a1a1a', marginBottom: '24px' }}>{t.msg_title}</h1>
                  <ConversationList conversations={conversations} onSelect={openConversation} onDelete={handleDeleteConversation} onArchive={handleArchiveConversation} lang={lang} t={t} />
                </>
              ) : (
                <ConversationDetail
                  conversation={selectedConv}
                  messages={messages}
                  currentRole="helper"
                  canSend={true}
                  verifyRequired={!!p && !p.emailVerified}
                  onResendVerify={handleResendVerify}
                  resendingVerify={resendingVerify}
                  resendVerifyResult={resendVerifyResult}
                  quickReplies={[t.msg_quick_reply_1, t.msg_quick_reply_2, t.msg_quick_reply_3]}
                  sendError={sendError}
                  onDismissSendError={() => setSendError('')}
                  loading={loadingMsgs}
                  hasOlder={hasOlderMsgs}
                  loadingOlder={loadingOlderMsgs}
                  onLoadOlder={loadOlderMessages}
                  msgInput={msgInput}
                  setMsgInput={setMsgInput}
                  onSend={handleSendMessage}
                  sending={sendingMsg}
                  onBack={() => { setSelectedConv(null); setMessages([]); setHasOlderMsgs(false); setSendError(''); }}
                  onViewProfile={(cp) => {
                    // Look up full employer data from loaded employers list
                    const full = employers.find(e => e.ref === cp.ref);
                    setViewingEmployer(full || {
                      ref: cp.ref,
                      firstName: cp.firstName,
                      lastName: cp.lastName,
                      city: cp.city,
                    });
                  }}
                  lang={lang}
                  t={t}
                />
              )}
            </>
          )}

          {/* ─── PROFILE TAB ────────────────────────────────────────────── */}
          {activeTab === 'profile' && (
            <>
              {/* Page title — matches Dashboard h1 scale */}
              <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#1a1a1a', marginBottom: '24px' }}>
                {t.tab_profile}
              </h1>

              {/* Email verification warning */}
              {p && !p.emailVerified && (
                <div style={{
                  background: '#fef3c7', border: '1px solid #f59e0b',
                  borderRadius: '12px', padding: '14px 18px',
                  marginBottom: '16px',
                  display: 'flex', alignItems: 'center', gap: '12px',
                  flexWrap: 'wrap',
                }}>
                  <span style={{ fontSize: '22px' }}>✉️</span>
                  <p style={{ flex: 1, margin: 0, fontSize: '14px', color: '#92400e', lineHeight: 1.5 }}>
                    {t.verify_banner}
                  </p>
                </div>
              )}

              {/* Profile Header */}
              <div style={{ background: 'white', borderRadius: '16px', padding: isMobile ? '22px' : '28px', border: '1px solid #e5e7eb', marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '14px' : '20px' }}>
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    <div style={{ width: isMobile ? '72px' : '88px', height: isMobile ? '72px' : '88px', borderRadius: '50%', overflow: 'hidden', background: '#e6f5f3', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '3px solid #006a62' }}>
                      {photoSrc ? <img src={photoSrc} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span style={{ fontSize: isMobile ? '22px' : '26px', fontWeight: 700, color: '#006a62' }}>{(p.firstName || '').charAt(0).toUpperCase()}{(p.lastName || '').charAt(0).toUpperCase()}</span>}
                    </div>
                    {editing && (
                      <label style={{ position: 'absolute', bottom: '-2px', right: '-2px', background: '#006a62', color: 'white', borderRadius: '50%', width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: '15px', border: '2px solid white' }}>
                        <svg {...iconProps} width="14" height="14"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></svg>
                        <input type="file" accept="image/*" onChange={handlePhotoChange} style={{ display: 'none' }} />
                      </label>
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h2 style={{ fontSize: isMobile ? '19px' : '22px', fontWeight: 700, color: '#1a1a1a', margin: '0 0 6px', wordBreak: 'break-word' }}>{p.firstName} {p.lastName}</h2>
                    <p style={{ fontSize: isMobile ? '14px' : '15px', color: '#666', margin: '0 0 10px' }}>{formatCategory(p.category, lang)} &middot; {formatCity(p.city)}{p.area ? ` — ${lang === 'th' ? p.area : (p.areaEn || p.area)}` : ''}</p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {p.emailVerified ? (
                        <span style={{ fontSize: '13px', fontWeight: 600, padding: '3px 10px', borderRadius: '20px', background: '#ecfdf5', color: '#059669' }}>{t.verified} ✓</span>
                      ) : (
                        <span style={{ fontSize: '13px', fontWeight: 600, padding: '3px 10px', borderRadius: '20px', background: '#fef3c7', color: '#92400e' }}>⚠ {t.not_verified}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Edit / Save buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '14px', gap: '8px' }}>
                {editing ? (
                  <>
                    <button onClick={cancelEditing} style={{ padding: '10px 22px', borderRadius: '8px', border: '1px solid #e5e7eb', background: 'white', color: '#666', fontSize: '15px', fontWeight: 600, cursor: 'pointer' }}>{t.cancel_btn}</button>
                    <button onClick={handleSave} disabled={saving} style={{ padding: '10px 22px', borderRadius: '8px', border: 'none', background: '#006a62', color: 'white', fontSize: '15px', fontWeight: 600, cursor: 'pointer', opacity: saving ? 0.6 : 1 }}>{saving ? t.saving : t.save_btn}</button>
                  </>
                ) : (
                  <button onClick={startEditing} style={{ padding: '10px 22px', borderRadius: '8px', border: 'none', background: '#006a62', color: 'white', fontSize: '15px', fontWeight: 600, cursor: 'pointer' }}>{t.edit_btn}</button>
                )}
              </div>

              {saveError && (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', padding: '12px 16px', marginBottom: '14px', color: '#dc2626', fontSize: '15px' }}>{saveError}</div>
              )}

              {/* Banner: ask for gender. Every helper who registered before
                  the column existed (all 1074 of them at launch) has it
                  empty, and an empty value means they match no gender filter
                  at all — so this is not a nice-to-have nudge, it is the
                  difference between appearing in a family's filtered search
                  and not. Disappears the moment they save a value. */}
              {!p.gender && !editing && (
                <div style={{
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  borderRadius: '12px',
                  padding: '16px 20px',
                  marginBottom: '14px',
                  display: 'flex',
                  flexDirection: isMobile ? 'column' : 'row',
                  alignItems: isMobile ? 'flex-start' : 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}>
                  <div style={{ fontSize: '14px', color: '#1e40af', lineHeight: 1.5 }}>
                    <strong>
                      {lang === 'th' ? 'เพิ่มเพศของคุณในโปรไฟล์' : lang === 'my' ? "သင့်ပရိုဖိုင်တွင် သင့်လိင်ကို ထည့်ပါ" : 'Add your gender to your profile'}
                    </strong>
                    <br/>
                    {lang === 'th'
                      ? 'ครอบครัวสามารถกรองการค้นหาตามเพศได้แล้ว หากคุณยังไม่ได้ระบุ โปรไฟล์ของคุณจะไม่ปรากฏในผลการค้นหาเหล่านั้น ใช้เวลาเพียงไม่กี่วินาที'
                      : lang === 'my' ? "မိသားစုများသည် ယခုအခါ ၎င်းတို့၏ ရှာဖွေမှုကို ကျား၊မ အလိုက် စစ်ထုတ်နိုင်ပါပြီ။ သင် ၎င်းကို မဖြည့်မချင်း သင်၏ ပရိုဖိုင်သည် ထိုရှာဖွေမှုများတွင် မပေါ်ပါ။ ၎င်းသည် စက္ကန့်အနည်းငယ် ကြာပါသည်။" : 'Families can now filter their search by gender. Until you fill this in, your profile won’t appear in those searches. It takes a few seconds.'}
                  </div>
                  <button
                    onClick={() => { startEditing(); }}
                    style={{
                      background: '#2563eb', color: 'white', border: 'none',
                      borderRadius: '8px', padding: '10px 18px', fontSize: '14px',
                      fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap',
                    }}
                  >
                    {lang === 'th' ? 'เพิ่มเดี๋ยวนี้' : lang === 'my' ? "အခုပဲထည့်လိုက်ပါ" : 'Add it now'}
                  </button>
                </div>
              )}

              {/* Banner: ask which job lengths she accepts. Same reasoning as
                  the gender banner above — the browse filter is exclusive, so
                  an empty value is not "no preference", it is "absent from
                  every filtered search". Every helper who registered before
                  the column existed starts here.

                  It was going to wait behind the gender banner — one ask at a
                  time reads better than two. The numbers killed that: on
                  7 December, 971 of the 1137 listed helpers still had no
                  gender, nine weeks after that banner went up. Queueing
                  behind it would have shown this one to 166 people and left
                  the job-length filter hidden more or less for good. So both
                  can be up at once, and whichever she answers first takes its
                  own banner away. */}
              {!p.acceptedDurations && !editing && (
                <div style={{
                  background: '#e6f5f3',
                  border: '1px solid #99cdc8',
                  borderRadius: '12px',
                  padding: '16px 20px',
                  marginBottom: '14px',
                  display: 'flex',
                  flexDirection: isMobile ? 'column' : 'row',
                  alignItems: isMobile ? 'flex-start' : 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}>
                  <div style={{ fontSize: '14px', color: '#00534d', lineHeight: 1.5 }}>
                    <strong>
                      {lang === 'th' ? 'ระบุว่าคุณรับงานระยะเวลาใดบ้าง' : lang === 'my' ? "ဘယ်အလုပ်ကြာချိန်ယူလဲပြောပါ" : 'Say which job lengths you take'}
                    </strong>
                    <br/>
                    {lang === 'th'
                      ? 'ครอบครัวสามารถกรองหาผู้ช่วยที่รับงานระยะสั้นได้แล้ว เช่น งานช่วงวันหยุดไม่กี่สัปดาห์ หรืองานจ้างครั้งเดียว หากคุณยังไม่ได้ระบุ โปรไฟล์ของคุณจะไม่ปรากฏในผลการค้นหาเหล่านั้น ใช้เวลาเพียงไม่กี่วินาที'
                      : lang === 'my' ? "မိသားစုများသည် ယခုအခါ အလုပ်တိုများယူသော အကူအညီပေးသူများကို စစ်ထုတ်နိုင်ပါပြီ - အားလပ်ရက် ရက်သတ္တပတ်အနည်းငယ် သို့မဟုတ် တစ်ကြိမ်တည်း ဘွတ်ကင်လုပ်ခြင်း။ သင်အဖြေမပေးရမချင်း ထိုရှာဖွေမှုများတွင် သင်ပေါ်လာမည်မဟုတ်ပါ။ ၎င်းသည် စက္ကန့်အနည်းငယ်ကြာပါသည်။" : 'Families can now filter for helpers who take short jobs — a few weeks of holiday cover, or a one-off booking. Until you answer, you won’t appear in those searches. It takes a few seconds.'}
                  </div>
                  <button
                    onClick={() => { startEditing(); }}
                    style={{
                      background: '#006a62', color: 'white', border: 'none',
                      borderRadius: '8px', padding: '10px 18px', fontSize: '14px',
                      fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap',
                    }}
                  >
                    {lang === 'th' ? 'เพิ่มเดี๋ยวนี้' : lang === 'my' ? "အခုပဲထည့်လိုက်ပါ" : 'Add it now'}
                  </button>
                </div>
              )}

              {/* Banner: ask helpers who registered with the legacy "multiple"
                  bucket to refine their category to one or more specific
                  services. Disappears once they save a non-multiple value. */}
              {String(p.category || '').toLowerCase().includes('multiple') && !editing && (
                <div style={{
                  background: '#fff7ed',
                  border: '1px solid #fed7aa',
                  borderRadius: '12px',
                  padding: '16px 20px',
                  marginBottom: '14px',
                  display: 'flex',
                  flexDirection: isMobile ? 'column' : 'row',
                  alignItems: isMobile ? 'flex-start' : 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}>
                  <div style={{ fontSize: '14px', color: '#9a3412', lineHeight: 1.5 }}>
                    <strong>
                      {lang === 'th' ? 'อัปเดตประเภทบริการของคุณ' : lang === 'my' ? "ကျေးဇူးပြု၍ သင့်အမျိုးအစားကို ပြန်လည်ပြင်ဆင်ပါ" : 'Please refine your category'}
                    </strong>
                    <br/>
                    {lang === 'th'
                      ? 'เราเลิกใช้ "Multiple Services" แล้ว — กรุณาเลือกบริการเฉพาะที่คุณให้ได้ เพื่อให้ครอบครัวค้นหาคุณเจอได้ดีขึ้น'
                      : lang === 'my' ? "ကျွန်ုပ်တို့သည် \"ဝန်ဆောင်မှုများစွာ\" ကို အသုံးမပြုတော့ပါ — မိသားစုများက သင့်အား ပိုမိုလွယ်ကူစွာ ရှာဖွေနိုင်စေရန် သင်ပေးဆောင်သည့် သီးခြားဝန်ဆောင်မှုများကို ရွေးချယ်ပါ။" : 'We no longer use "Multiple Services" — please pick the specific services you offer so families can find you more easily.'}
                  </div>
                  <button
                    onClick={() => { setEditing(true); }}
                    style={{
                      background: '#ea580c', color: 'white', border: 'none',
                      borderRadius: '8px', padding: '10px 18px', fontSize: '14px',
                      fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap',
                    }}
                  >
                    {lang === 'th' ? 'อัปเดตเดี๋ยวนี้' : lang === 'my' ? "ယခု အပ်ဒိတ်လုပ်ပါ" : 'Update now'}
                  </button>
                </div>
              )}

              {/* Profile Details */}
              <div style={{ background: 'white', borderRadius: '16px', padding: isMobile ? '22px' : '28px', border: '1px solid #e5e7eb' }}>
                {/* Personal */}
                <SectionTitle>{t.section_personal}</SectionTitle>
                {editing ? (
                  <div style={{ display: 'grid', gap: '14px', marginBottom: '28px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                      <EditField label="First Name" value={editData.firstName} onChange={v => handleFieldChange('firstName', v)} />
                      <EditField label="Last Name" value={editData.lastName} onChange={v => handleFieldChange('lastName', v)} />
                    </div>
                    <EditField
                      label={lang === 'th' ? 'วันเกิด' : lang === 'my' ? "မွေးနေ့" : 'Date of Birth'}
                      type="date"
                      value={editData.dateOfBirth || ''}
                      onChange={v => handleFieldChange('dateOfBirth', v)}
                      max={new Date(new Date().setFullYear(new Date().getFullYear() - 18)).toISOString().slice(0, 10)}
                      min={new Date(new Date().setFullYear(new Date().getFullYear() - 80)).toISOString().slice(0, 10)}
                    />
                    {/* City was a free-text line here, which is how "Bangkok ",
                        "Rangsit" and a city in South Africa got into the
                        column. Same list as the signup form now; a stored
                        value that is not on it stays selectable so opening
                        the form never changes it by itself. */}
                    <div>
                      <label htmlFor="f-edit-city" style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#888', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{t.label_city}</label>
                      <select
                        id="f-edit-city"
                        value={editData.city || ''}
                        onChange={e => setEditData(prev => ({ ...prev, city: e.target.value, areaSlugs: '', areaOther: '' }))}
                        style={{ width: '100%', padding: '12px 16px', borderRadius: '10px', border: '1px solid #e5e7eb', fontSize: '15px', fontFamily: 'inherit', background: 'white' }}
                      >
                        {editData.city && !CITY_OPTIONS.some(c => c.slug === editData.city) && !THAI_PROVINCES.some(c => c.slug === editData.city) && (
                          <option value={editData.city}>{formatCity(editData.city)}</option>
                        )}
                        {CITY_OPTIONS.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                        {THAI_PROVINCES.filter(pv => !CITY_OPTIONS.some(c => c.slug === pv.slug)).map(pv => (
                          <option key={pv.slug} value={pv.slug}>{pv.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="f-edit-area" style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#888', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{t.label_area}</label>
                      <AreaPicker
                        id="f-edit-area"
                        city={editData.city}
                        cityLabel={formatCity(editData.city)}
                        slugs={editData.areaSlugs}
                        other={editData.areaOther}
                        lang={lang}
                        onChange={({ slugs, other }) => setEditData(prev => ({ ...prev, areaSlugs: slugs, areaOther: other }))}
                      />
                    </div>
                    <ExtraCitiesChips
                      label={t.label_extra_cities}
                      hint={t.extra_cities_hint}
                      maxHint={t.extra_cities_max}
                      primarySlug={editData.city}
                      value={editData.additionalCities ?? ''}
                      onChange={v => handleFieldChange('additionalCities', v)}
                    />
                  </div>
                ) : (
                  <div style={{ display: 'grid', gap: isMobile ? '16px' : '10px', marginBottom: '28px' }}>
                    <ProfileField label={t.label_name} value={`${p.firstName} ${p.lastName}`} t={t} isMobile={isMobile} />
                    <ProfileField label={t.label_age} value={p.age} t={t} isMobile={isMobile} />
                    <ProfileField label={t.label_city} value={formatCity(p.city)} t={t} isMobile={isMobile} />
                    <ProfileField label={t.label_area} value={lang === 'th' ? p.area : (p.areaEn || p.area)} t={t} isMobile={isMobile} />
                    {p.additionalCities && (
                      <ProfileField
                        label={t.label_extra_cities}
                        value={formatAdditionalCities(p.additionalCities, p.city)}
                        t={t}
                        isMobile={isMobile}
                      />
                    )}
                  </div>
                )}

                {/* Work */}
                <SectionTitle>{t.section_work}</SectionTitle>
                {editing ? (
                  <div style={{ display: 'grid', gap: '14px', marginBottom: '28px' }}>
                    <CategoryChips
                      label={t.label_category}
                      lang={lang}
                      value={editData.category ?? (p.category || '')}
                      onChange={v => handleFieldChange('category', v)}
                    />
                    {/* Skills — chips drawn from the categories the helper
                        currently has selected. Pruned client-side when a
                        category gets unchecked above. */}
                    {(() => {
                      const cats = String(editData.category ?? p.category ?? '')
                        .split(/[,]+/)
                        .map(c => c.trim())
                        .filter(c => c && c !== 'multiple');
                      const seen = new Set();
                      const skillOptions = [];
                      for (const c of cats) {
                        for (const s of (SKILLS_BY_CATEGORY[c] || [])) {
                          if (!seen.has(s.value)) { seen.add(s.value); skillOptions.push(s); }
                        }
                      }
                      if (skillOptions.length === 0) {
                        return <ProfileField label={t.label_skills} value={p.skills} t={t} />;
                      }
                      return (
                        <ChipMultiSelect
                          label={t.label_skills}
                          lang={lang}
                          value={editData.skills ?? (p.skills || '')}
                          onChange={v => handleFieldChange('skills', v)}
                          options={skillOptions}
                        />
                      );
                    })()}
                    <EditField label={t.label_experience} value={editData.experience} onChange={v => handleFieldChange('experience', v)} />
                    <ChipMultiSelect
                      label={t.label_languages}
                      lang={lang}
                      value={editData.languages ?? (p.languages || '')}
                      onChange={v => handleFieldChange('languages', v)}
                      options={LANGUAGES}
                    />
                    {/* Gender — the browse filter families lean on hardest.
                        Everyone who registered before the column existed
                        lands here with it empty; the banner above points
                        them at it. */}
                    <div>
                      <label htmlFor="f-gender" style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#888', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        {t.label_gender}
                      </label>
                      <select id="f-gender"
                        value={editData.gender ?? ''}
                        onChange={e => handleFieldChange('gender', e.target.value)}
                        style={{ width: '100%', padding: '12px 16px', borderRadius: '10px', border: '1px solid #e5e7eb', fontSize: '15px', fontFamily: 'inherit', background: '#fff' }}
                      >
                        <option value="">{t.gender_ph}</option>
                        {GENDER_OPTIONS.map(o => (
                          <option key={o.value} value={o.value}>
                            {o.emoji} {(o[lang] || o.en)}
                          </option>
                        ))}
                      </select>
                      <div style={{ marginTop: 6, fontSize: '13px', color: '#bbb' }}>{t.gender_hint}</div>
                    </div>

                    {/* Nationality */}
                    <div>
                      <label htmlFor="f-o-value" style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#888', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        {t.label_nationality}
                      </label>
                      <select id="f-o-value"
                        value={editData.nationality ?? ''}
                        onChange={e => handleFieldChange('nationality', e.target.value)}
                        style={{ width: '100%', padding: '12px 16px', borderRadius: '10px', border: '1px solid #e5e7eb', fontSize: '15px', fontFamily: 'inherit', background: '#fff' }}
                      >
                        <option value="">{t.nat_ph}</option>
                        {NATIONALITY_OPTIONS.map(o => (
                          <option key={o.value} value={o.value}>
                            {o.flag} {(o[lang] || o.en)}
                          </option>
                        ))}
                      </select>
                      <div style={{ marginTop: 6, fontSize: '13px', color: '#bbb' }}>{t.nat_hint}</div>
                      {/* Nationality × category guidance — helper-facing only. */}
                      <WorkPermitNotice
                        nationality={editData.nationality ?? p.nationality ?? ''}
                        categories={editData.category ?? p.category ?? ''}
                        lang={lang}
                      />
                    </div>

                    {/* Work permit status (optional) */}
                    <div>
                      <label htmlFor="f-o-value-2" style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#888', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        {t.label_wp} <span style={{ color: '#bbb', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>{t.wp_optional}</span>
                      </label>
                      <select id="f-o-value-2"
                        value={editData.wpStatus ?? ''}
                        onChange={e => handleFieldChange('wpStatus', e.target.value)}
                        style={{ width: '100%', padding: '12px 16px', borderRadius: '10px', border: '1px solid #e5e7eb', fontSize: '15px', fontFamily: 'inherit', background: '#fff' }}
                      >
                        <option value="">{t.wp_ph}</option>
                        {WP_STATUS_OPTIONS.map(o => (
                          <option key={o.value} value={o.value}>{(o[lang] || o.en)}</option>
                        ))}
                      </select>
                      <div style={{ marginTop: 6, fontSize: '13px', color: '#bbb' }}>{t.wp_hint}</div>
                    </div>
                    <RateSelect
                      label={t.label_rate}
                      lang={lang}
                      value={editData.rate ?? (p.rate || '')}
                      onChange={v => handleFieldChange('rate', v)}
                    />
                    {/* Job lengths she accepts — the helper-side half of the
                        family's "how long does your job run?". Stored as CSV
                        so it travels through editData like every other field
                        here. */}
                    <div>
                      <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#888', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        {t.label_durations}
                      </label>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {(() => {
                          const current = parseDurations(editData.acceptedDurations ?? (p.acceptedDurations || ''));
                          return HELPER_DURATIONS.map(o => {
                            const selected = current.includes(o.value);
                            return (
                              <button
                                key={o.value}
                                type="button"
                                onClick={() => {
                                  const next = selected
                                    ? current.filter(d => d !== o.value)
                                    : [...current, o.value];
                                  handleFieldChange('acceptedDurations', next.join(', '));
                                }}
                                style={{
                                  padding: '8px 14px',
                                  borderRadius: '999px',
                                  border: `1.5px solid ${selected ? '#006a62' : '#e5e7eb'}`,
                                  background: selected ? '#e6f5f3' : '#fff',
                                  color: selected ? '#006a62' : '#4b5563',
                                  fontSize: '13px',
                                  fontWeight: selected ? 600 : 500,
                                  cursor: 'pointer',
                                  transition: 'all 0.15s',
                                }}
                              >
                                {selected ? '✓ ' : '+ '}{o[lang] || o.en}
                              </button>
                            );
                          });
                        })()}
                      </div>
                      <div style={{ marginTop: 6, fontSize: '13px', color: '#bbb' }}>{t.dur_hint}</div>
                    </div>
                    <EditField label={t.label_education} value={editData.education} onChange={v => handleFieldChange('education', v)} placeholder="e.g. Bachelor's Degree..." />
                    <EditField label={t.label_certificates} value={editData.certificates} onChange={v => handleFieldChange('certificates', v)} placeholder="e.g. First Aid, Childcare..." />
                    <div>
                      <label htmlFor="f-editdata-bio" style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#888', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{t.label_bio}</label>
                      <textarea id="f-editdata-bio" value={editData.bio} onChange={e => handleFieldChange('bio', e.target.value)} maxLength={500} rows={5} style={{ width: '100%', padding: '12px 16px', borderRadius: '10px', border: '1px solid #e5e7eb', fontSize: '15px', resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.6 }} />
                      <div style={{ fontSize: '13px', color: '#bbb', textAlign: 'right', marginTop: '4px' }}>{(editData.bio || '').length} / 500 {t.chars}</div>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gap: isMobile ? '16px' : '10px', marginBottom: '28px' }}>
                    <ProfileField label={t.label_category} value={formatCategory(p.category, lang)} t={t} isMobile={isMobile} />
                    <ProfileField label={t.label_skills} value={formatSkills(p.skills, p.category, lang)} t={t} isMobile={isMobile} />
                    <ProfileField label={t.label_experience} value={p.experience} t={t} isMobile={isMobile} />
                    <ProfileField label={t.label_languages} value={(() => { const raw = Array.isArray(p.languages) ? p.languages.join(', ') : (p.languages || ''); const v = raw.includes('[Ljava.lang') ? '' : raw; return formatLanguages(v); })()} t={t} isMobile={isMobile} />
                    {p.gender && (() => {
                      const opt = GENDER_OPTIONS.find(o => o.value === p.gender);
                      const label = opt ? `${opt.emoji} ${formatGender(p.gender, lang)}` : '';
                      return <ProfileField label={t.label_gender} value={label} t={t} isMobile={isMobile} />;
                    })()}
                    {p.nationality && p.nationality !== 'prefer_not_say' && (() => {
                      const opt = NATIONALITY_OPTIONS.find(o => o.value === p.nationality);
                      const label = opt ? `${opt.flag} ${formatNationality(p.nationality, lang)}` : '';
                      return <ProfileField label={t.label_nationality} value={label} t={t} isMobile={isMobile} />;
                    })()}
                    {WP_PUBLIC_BADGES.includes(p.wpStatus) && (
                      <ProfileField label={t.label_wp} value={formatWpStatus(p.wpStatus, lang)} t={t} isMobile={isMobile} />
                    )}
                    <ProfileField label={t.label_rate} value={formatRate(p.rate, lang)} t={t} isMobile={isMobile} />
                    {p.acceptedDurations && (
                      <ProfileField label={t.label_durations} value={formatDurations(p.acceptedDurations, lang)} t={t} isMobile={isMobile} />
                    )}
                    <ProfileField label={t.label_education} value={p.education} t={t} isMobile={isMobile} />
                    <ProfileField label={t.label_certificates} value={p.certificates} t={t} isMobile={isMobile} />
                    <ProfileField label={t.label_bio} value={p.bio} t={t} multiline isMobile={isMobile} />
                  </div>
                )}

                {/* Contact */}
                <SectionTitle>{t.section_contact}</SectionTitle>
                {editing ? (
                  <div style={{ display: 'grid', gap: '14px' }}>
                    <EditField label={t.label_phone} value={editData.whatsapp} onChange={v => handleFieldChange('whatsapp', v)} />
                    <ProfileField label={t.label_email} value={p.email} t={t} isMobile={isMobile} />
                  </div>
                ) : (
                  <div style={{ display: 'grid', gap: isMobile ? '16px' : '10px' }}>
                    <ProfileField label={t.label_phone} value={p.whatsapp} t={t} isMobile={isMobile} />
                    <ProfileField label={t.label_email} value={p.email} t={t} isMobile={isMobile} />
                  </div>
                )}
              </div>

            </>
          )}


        </div>
      </div>

      {/* Employer profile modal — triggered from conversation header */}
      {viewingEmployer && (
        <EmployerProfileModal
          employer={viewingEmployer}
          onClose={() => setViewingEmployer(null)}
          t={t}
        />
      )}

      {outcomeModalOpen && (
        <OutcomeReasonModal
          role="helper"
          lang={lang}
          counterparties={counterpartiesForOutcome(conversations)}
          onClose={() => setOutcomeModalOpen(false)}
        />
      )}
    </>
  );
}

// ─── COMPONENTS ──────────────────────────────────────────────────────────────

function MenuItem({ icon, label, onClick, danger }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: '100%', display: 'flex', alignItems: 'center', gap: '14px',
        padding: '12px 22px', border: 'none', background: 'none',
        cursor: 'pointer', fontSize: '15px', fontWeight: 500,
        color: danger ? '#dc2626' : '#374151', textAlign: 'left',
        transition: 'background 0.15s',
      }}
      onMouseEnter={(e) => e.currentTarget.style.background = '#f9fafb'}
      onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
    >
      <span style={{ width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: danger ? '#dc2626' : '#4b5563' }}>{icon}</span>
      {label}
    </button>
  );
}

// ─── ICONS (Lucide-style inline SVG) ─────────────────────────────────────────
const iconProps = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };

function IconHelp() {
  return (
    <svg {...iconProps}>
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}
function IconMessage() {
  return (
    <svg {...iconProps}>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}
function IconDashboard() {
  return (
    <svg {...iconProps}>
      <rect x="3" y="3" width="7" height="9" />
      <rect x="14" y="3" width="7" height="5" />
      <rect x="14" y="12" width="7" height="9" />
      <rect x="3" y="16" width="7" height="5" />
    </svg>
  );
}
function IconUser() {
  return (
    <svg {...iconProps}>
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}
function IconSettings() {
  return (
    <svg {...iconProps}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}
function IconLogout() {
  return (
    <svg {...iconProps}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}
function IconCheck() {
  return (
    <svg {...iconProps}>
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}
function IconEye() {
  return (
    <svg {...iconProps}>
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
function IconLock() {
  return (
    <svg {...iconProps} width="48" height="48">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}
function IconFile({ size = 22 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}
function IconImage({ size = 22 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <polyline points="21 15 16 10 5 21" />
    </svg>
  );
}
function IconEdit({ size = 16 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}
function IconType({ size = 16 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <polyline points="4 7 4 4 20 4 20 7" />
      <line x1="9" y1="20" x2="15" y2="20" />
      <line x1="12" y1="4" x2="12" y2="20" />
    </svg>
  );
}
function IconUpload({ size = 16 }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}
function IconFolderOpen() {
  return (
    <svg {...iconProps} width="28" height="28">
      <path d="M6 14l1.45-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.55 6a2 2 0 0 1-1.94 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.93a2 2 0 0 1 1.66.9l.82 1.2a2 2 0 0 0 1.66.9H18a2 2 0 0 1 2 2v2" />
    </svg>
  );
}

// Time-aware greeting (server-rendered safe: defaults to morning, hydrates on client)
function getGreeting(t) {
  if (typeof window === 'undefined') return t.dash_hi_morning;
  const h = new Date().getHours();
  if (h < 12) return t.dash_hi_morning;
  if (h < 18) return t.dash_hi_afternoon;
  return t.dash_hi_evening;
}

function CompletenessRing({ percent }) {
  const size = 96;
  const stroke = 9;
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (percent / 100) * circ;
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={radius} stroke="rgba(255,255,255,0.22)" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          stroke="white" strokeWidth={stroke} fill="none"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 0.8s ease' }}
        />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
        <div style={{ fontSize: '22px', fontWeight: 800, lineHeight: 1 }}>{percent}%</div>
        <div style={{ fontSize: '10px', fontWeight: 700, opacity: 0.85, letterSpacing: '0.5px', textTransform: 'uppercase', marginTop: '2px' }}>complete</div>
      </div>
    </div>
  );
}

function MiniStat({ label, value, badge, icon, accent, bg, onClick, isMobile }) {
  const interactive = !!onClick;
  return (
    <div
      onClick={onClick}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      style={{
        background: 'white', borderRadius: '14px',
        padding: isMobile ? '14px 12px' : '18px 18px',
        border: '1px solid #e5e7eb',
        cursor: interactive ? 'pointer' : 'default',
        transition: 'transform 0.15s, box-shadow 0.15s',
        position: 'relative',
      }}
      onMouseEnter={interactive ? (e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.06)'; } : undefined}
      onMouseLeave={interactive ? (e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none'; } : undefined}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: isMobile ? '8px' : '12px' }}>
        <span style={{ width: isMobile ? '32px' : '36px', height: isMobile ? '32px' : '36px', borderRadius: '10px', background: bg, color: accent, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {icon}
        </span>
        {badge && (
          <span style={{ fontSize: '11px', fontWeight: 700, color: 'white', background: '#dc2626', padding: '3px 8px', borderRadius: '999px' }}>
            {badge}
          </span>
        )}
      </div>
      <div style={{ fontSize: isMobile ? '22px' : '26px', fontWeight: 800, color: '#1a1a1a', lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: isMobile ? '10px' : '11px', color: '#999', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '6px', fontWeight: 600 }}>{label}</div>
    </div>
  );
}

function StatCard({ label, value, icon, color, bg }) {
  return (
    <div style={{ background: 'white', borderRadius: '14px', padding: '20px', border: '1px solid #e5e7eb' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
        <span style={{ width: '38px', height: '38px', borderRadius: '10px', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color }}>{icon}</span>
      </div>
      <div style={{ fontSize: '13px', color: '#999', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px', fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: '17px', fontWeight: 700, color }}>{value}</div>
    </div>
  );
}

function SectionTitle({ children }) {
  return (
    <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#006a62', textTransform: 'uppercase', letterSpacing: '1px', borderBottom: '1px solid #f3f4f6', paddingBottom: '10px', marginBottom: '18px' }}>
      {children}
    </h3>
  );
}

// Multi-select chips for category. value/onChange use a comma-separated
// string ("nanny, housekeeper") to match how the API stores category.
function CategoryChips({ label, lang, value, onChange }) {
  const OPTIONS = [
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
  const selected = String(value || '')
    .split(/[,]+/)
    .map(s => s.trim())
    .filter(s => s && s !== 'multiple');
  const toggle = (slug) => {
    const next = selected.includes(slug)
      ? selected.filter(s => s !== slug)
      : [...selected, slug];
    onChange(next.join(', '));
  };
  return (
    <div>
      <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#888', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</label>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {OPTIONS.map(opt => {
          const isOn = selected.includes(opt.value);
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => toggle(opt.value)}
              style={{
                padding: '8px 14px',
                borderRadius: '999px',
                border: `1.5px solid ${isOn ? '#006a62' : '#e5e7eb'}`,
                background: isOn ? '#e6f5f3' : 'white',
                color: isOn ? '#006a62' : '#4b5563',
                fontSize: '14px',
                fontWeight: isOn ? 600 : 500,
                cursor: 'pointer',
              }}
            >
              {opt[lang] || opt.en}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Generic multi-select chip group used for Languages and Skills in the
// edit form. Value/onChange use a comma-separated string to match the API
// storage format. `options` is an array of { value, en, th } or { value, label }.
function ChipMultiSelect({ label, hint, lang, value, onChange, options }) {
  const selected = String(value || '')
    .split(/[,]+/)
    .map(s => s.trim())
    .filter(Boolean);
  const toggle = (slug) => {
    const next = selected.includes(slug)
      ? selected.filter(s => s !== slug)
      : [...selected, slug];
    onChange(next.join(', '));
  };
  return (
    <div>
      <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#888', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</label>
      {hint && <p style={{ fontSize: '13px', color: '#888', margin: '0 0 10px' }}>{hint}</p>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {options.map(opt => {
          const isOn = selected.includes(opt.value);
          const text = opt.label || opt[lang] || opt.en;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => toggle(opt.value)}
              style={{
                padding: '8px 14px',
                borderRadius: '999px',
                border: `1.5px solid ${isOn ? '#006a62' : '#e5e7eb'}`,
                background: isOn ? '#e6f5f3' : 'white',
                color: isOn ? '#006a62' : '#4b5563',
                fontSize: '14px',
                fontWeight: isOn ? 600 : 500,
                cursor: 'pointer',
              }}
            >
              {text}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Multi-select for additional cities. Hides the helper's own primary city
// and disables further selections once MAX_ADDITIONAL_CITIES is reached.
function ExtraCitiesChips({ label, hint, maxHint, primarySlug, value, onChange }) {
  const primary = (primarySlug || '').toLowerCase();
  const selected = parseAdditionalCities(value, primary);
  const atLimit = selected.length >= MAX_ADDITIONAL_CITIES;
  const toggle = (slug) => {
    const next = selected.includes(slug)
      ? selected.filter(s => s !== slug)
      : (atLimit ? selected : [...selected, slug]);
    onChange(next.join(', '));
  };
  return (
    <div>
      <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#888', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</label>
      <p style={{ fontSize: '13px', color: '#888', margin: '0 0 10px' }}>
        {atLimit ? maxHint : hint}
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {CITY_OPTIONS.filter(c => c.slug !== primary).map(c => {
          const isOn = selected.includes(c.slug);
          const disabled = !isOn && atLimit;
          return (
            <button
              key={c.slug}
              type="button"
              disabled={disabled}
              onClick={() => toggle(c.slug)}
              style={{
                padding: '8px 14px',
                borderRadius: '999px',
                border: `1.5px solid ${isOn ? '#006a62' : '#e5e7eb'}`,
                background: isOn ? '#e6f5f3' : 'white',
                color: isOn ? '#006a62' : (disabled ? '#cbd5e1' : '#4b5563'),
                fontSize: '13px',
                fontWeight: isOn ? 600 : 500,
                cursor: disabled ? 'not-allowed' : 'pointer',
                opacity: disabled ? 0.6 : 1,
              }}
            >
              {isOn ? '✓ ' : '+ '}{c.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Single-select dropdown styled to match the chip fields above. Used for
// Hourly Rate so helpers pick from canonical buckets instead of typing
// "around 200 baht maybe".
function RateSelect({ label, lang, value, onChange }) {
  return (
    <div>
      <label htmlFor="f-r-value" style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#888', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</label>
      <select id="f-r-value"
        value={value || ''}
        onChange={e => onChange(e.target.value)}
        style={{ width: '100%', padding: '12px 16px', borderRadius: '10px', border: '1px solid #e5e7eb', fontSize: '15px', fontFamily: 'inherit', background: 'white' }}
      >
        <option value="">—</option>
        {RATES.map(r => (
          <option key={r.value} value={r.value}>{r[lang] || r.en}</option>
        ))}
      </select>
    </div>
  );
}

function ProfileField({ label, value, t, multiline, isMobile }) {
  const stack = multiline || isMobile;
  return (
    <div style={{ display: 'flex', flexDirection: stack ? 'column' : 'row', gap: stack ? '4px' : '0' }}>
      <span style={{ fontSize: '13px', fontWeight: 600, color: '#999', textTransform: 'uppercase', letterSpacing: '0.5px', minWidth: stack ? 'auto' : '140px', paddingTop: '2px' }}>{label}</span>
      <span style={{ fontSize: '15px', color: value ? '#1a1a1a' : '#ccc', lineHeight: 1.6, whiteSpace: multiline ? 'pre-wrap' : 'normal', wordBreak: 'break-word' }}>{value || t.not_set}</span>
    </div>
  );
}

function EditField({ label, value, onChange, placeholder, type = 'text', max, min }) {
  // useId gives every instance its own id, so the label points at THIS
  // field and not at the first one rendered — nine of these on the page.
  // Without it a screen reader announces the input with no name, and
  // clicking the label does nothing.
  const id = useId();
  return (
    <div>
      <label htmlFor={id} style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#888', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</label>
      <input
        id={id}
        type={type}
        value={value || ''}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder || ''}
        max={max}
        min={min}
        style={{ width: '100%', padding: '12px 16px', borderRadius: '10px', border: '1px solid #e5e7eb', fontSize: '15px', fontFamily: 'inherit' }}
      />
    </div>
  );
}

function IconSearch() {
  return (
    <svg {...iconProps}>
      <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function IconCompass() {
  return (
    <svg {...iconProps}>
      <circle cx="12" cy="12" r="10" />
      <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
    </svg>
  );
}

// ─── Browse Employers Tab ──────────────────────────────────────────────────
function BrowseEmployersTab({
  t, lang, loading, employers, totalCount,
  empFilterMatchOnly, setEmpFilterMatchOnly, matchCount,
  empFilterCity, setEmpFilterCity,
  empFilterLooking, setEmpFilterLooking,
  empFilterArea, setEmpFilterArea,
  empActiveFilterCount, resetEmpFilters,
  lookingForOptions, arrangementLabel,
  onMessageEmployer, startingEmpConv,
  empMobileFiltersOpen, setEmpMobileFiltersOpen,
}) {
  const sidebar = (
    <EmployerFilterSidebar
      t={t}
      lang={lang}
      empFilterMatchOnly={empFilterMatchOnly} setEmpFilterMatchOnly={setEmpFilterMatchOnly}
      matchCount={matchCount}
      empFilterCity={empFilterCity} setEmpFilterCity={setEmpFilterCity}
      empFilterLooking={empFilterLooking} setEmpFilterLooking={setEmpFilterLooking}
      empFilterArea={empFilterArea} setEmpFilterArea={setEmpFilterArea}
      empActiveFilterCount={empActiveFilterCount}
      resetEmpFilters={resetEmpFilters}
      lookingForOptions={lookingForOptions}
    />
  );

  return (
    <>
      <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#1a1a1a', marginBottom: '20px' }}>{t.browse_title}</h1>
      <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
        {/* Desktop sidebar */}
        <aside
          className="emp-browse-sidebar-desktop"
          style={{ width: '260px', flexShrink: 0, position: 'sticky', top: '80px' }}
        >
          {sidebar}
        </aside>

        {/* Main results */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            gap: '12px', marginBottom: '14px', flexWrap: 'wrap',
          }}>
            <div style={{ fontSize: '14px', color: '#666' }}>
              <strong style={{ color: '#1a1a1a', fontSize: '15px' }}>{totalCount}</strong>{' '}
              {t.browse_results}
            </div>

            <button
              className="emp-browse-mobile-btn"
              onClick={() => setEmpMobileFiltersOpen(true)}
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
              {t.browse_filter_show}
              {empActiveFilterCount > 0 && (
                <span style={{
                  background: '#006a62', color: 'white',
                  borderRadius: '999px', padding: '1px 8px',
                  fontSize: '12px', fontWeight: 800,
                }}>
                  {empActiveFilterCount}
                </span>
              )}
            </button>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>Loading...</div>
          ) : employers.length === 0 ? (
            <div style={{
              background: 'white', borderRadius: '16px',
              padding: '48px 32px', border: '1px solid #e5e7eb',
              textAlign: 'center',
            }}>
              <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>
                {t.browse_no_results}
              </h3>
              <p style={{ fontSize: '15px', color: '#666' }}>{t.browse_no_results_sub}</p>
              {empActiveFilterCount > 0 && (
                <button
                  onClick={resetEmpFilters}
                  style={{
                    marginTop: '16px', padding: '10px 20px', borderRadius: '10px',
                    border: '1px solid #006a62', background: 'white',
                    color: '#006a62', fontSize: '14px', fontWeight: 700, cursor: 'pointer',
                  }}
                >
                  {t.browse_filter_reset}
                </button>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {employers.map((emp, i) => (
                <EmployerCard
                  key={emp.ref || `reg-${i}`}
                  employer={emp}
                  t={t}
                  lang={lang}
                  arrangementLabel={arrangementLabel}
                  onMessage={emp.ref ? () => onMessageEmployer(emp.ref) : null}
                  isStarting={startingEmpConv === emp.ref}
                />
              ))}
            </div>
          )}
        </div>

        {/* Mobile filter sheet */}
        {empMobileFiltersOpen && (
          <div
            onClick={() => setEmpMobileFiltersOpen(false)}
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
                  {t.browse_filter_title}
                </h3>
                <button
                  onClick={() => setEmpMobileFiltersOpen(false)}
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
              {sidebar}
              <button
                onClick={() => setEmpMobileFiltersOpen(false)}
                style={{
                  width: '100%', marginTop: '16px',
                  padding: '13px 20px', borderRadius: '12px', border: 'none',
                  background: '#006a62', color: 'white',
                  fontSize: '15px', fontWeight: 700, cursor: 'pointer',
                }}
              >
                {(t.browse_filter_show_results || 'Show {n} results').replace('{n}', totalCount)}
              </button>
            </div>
          </div>
        )}
      </div>

      <style jsx>{`
        @media (max-width: 900px) {
          :global(.emp-browse-sidebar-desktop) { display: none !important; }
          :global(.emp-browse-mobile-btn) { display: inline-flex !important; }
        }
      `}</style>
    </>
  );
}

function EmployerCard({ employer, t, arrangementLabel, onMessage, isStarting, lang = 'en' }) {
  const e = employer;
  // Per-category job blocks when the family described each job separately;
  // otherwise the legacy single description. English viewers get the stored
  // translation (falls back to the original when it's already English);
  // Thai viewers always see the original.
  const jobEntries = jobDetailEntries(e.jobDetails, lang);
  // See readableText() — a Russian job post is unreadable to a Thai helper too.
  const jobDesc = readableText(e.jobDescription, e.jobDescriptionEn, lang, e.jobDescriptionMy);
  return (
    <div style={{
      background: 'white', borderRadius: '16px',
      padding: '20px', border: '1px solid #e5e7eb',
      transition: 'transform 0.15s, box-shadow 0.15s',
    }}
      onMouseEnter={ev => { ev.currentTarget.style.transform = 'translateY(-2px)'; ev.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.06)'; }}
      onMouseLeave={ev => { ev.currentTarget.style.transform = 'none'; ev.currentTarget.style.boxShadow = 'none'; }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
        {/* Avatar */}
        <div style={{
          width: '52px', height: '52px', borderRadius: '50%',
          background: '#e6f5f3', display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0, border: '2px solid #006a62',
        }}>
          <span style={{ fontSize: '18px', fontWeight: 700, color: '#006a62' }}>
            {(e.firstName || '?').charAt(0).toUpperCase()}
          </span>
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          {/* Name + city */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
            <span style={{ fontSize: '17px', fontWeight: 700, color: '#1a1a1a' }}>
              {e.firstName} {e.lastName}
            </span>
            {e.city && (
              <span style={{ fontSize: '13px', color: '#666', display: 'flex', alignItems: 'center', gap: '3px' }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                {formatCity(e.city)}{e.area ? `, ${lang === 'th' ? (e.areaTh || e.area) : e.area}` : ''}
              </span>
            )}
            {e.source === 'registration' && (
              <span style={{ fontSize: '11px', fontWeight: 600, color: '#f59e0b', background: '#fef3c7', padding: '2px 8px', borderRadius: '999px' }}>
                New
              </span>
            )}
          </div>

          {/* Looking for — render slugs as readable labels (e.g. elder_care
              → Elder Care) so cards match the registration / profile UI. */}
          {e.lookingFor && (
            <div style={{ fontSize: '14px', color: '#374151', marginBottom: '6px' }}>
              <span style={{ fontWeight: 600, color: '#666' }}>{t.browse_card_looking}:</span>{' '}
              {formatCategory(e.lookingFor, lang)}
            </div>
          )}

          {/* Arrangement + Age pref */}
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '8px' }}>
            {e.arrangementPreference && (
              <span style={{ fontSize: '13px', color: '#666' }}>
                {t.browse_card_arrangement}: <strong>{arrangementLabel(e.arrangementPreference)}</strong>
              </span>
            )}
            {e.preferredAgeRange && (
              <span style={{ fontSize: '13px', color: '#666' }}>
                {t.browse_card_age_pref}: <strong>{e.preferredAgeRange}</strong>
              </span>
            )}
          </div>

          {/* Job description snippet — one labelled line per job when the
              family described each category separately */}
          {jobEntries.length > 0 ? (
            <div style={{ margin: '0 0 10px', display: 'grid', gap: '4px' }}>
              {jobEntries.map((entry) => (
                <div key={entry.category} style={{
                  fontSize: '14px', color: '#555', lineHeight: 1.5,
                  overflow: 'hidden', display: '-webkit-box',
                  WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                }}>
                  <span style={{ fontWeight: 700, color: '#374151' }}>
                    {entry.emoji} {entry.label}:
                  </span>{' '}
                  {entry.text}
                </div>
              ))}
            </div>
          ) : jobDesc ? (
            <p style={{
              fontSize: '14px', color: '#555', lineHeight: 1.5,
              margin: '0 0 10px',
              overflow: 'hidden', display: '-webkit-box',
              WebkitLineClamp: 3, WebkitBoxOrient: 'vertical',
            }}>
              {jobDesc}
            </p>
          ) : null}

          {/* CTA */}
          {onMessage && (
            <button
              onClick={onMessage}
              disabled={isStarting}
              style={{
                padding: '10px 20px', borderRadius: '10px', border: 'none',
                background: '#006a62', color: 'white',
                fontSize: '14px', fontWeight: 700, cursor: 'pointer',
                opacity: isStarting ? 0.6 : 1,
              }}
            >
              {isStarting ? t.browse_card_messaging : `💬 ${t.browse_card_message}`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function EmployerFilterSidebar({
  t, lang = 'en',
  empFilterMatchOnly, setEmpFilterMatchOnly, matchCount = 0,
  empFilterCity, setEmpFilterCity,
  empFilterLooking, setEmpFilterLooking,
  empFilterArea, setEmpFilterArea,
  empActiveFilterCount, resetEmpFilters,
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
            {t.browse_filter_title}
          </h3>
          {empActiveFilterCount > 0 && (
            <span style={{
              background: '#006a62', color: 'white',
              borderRadius: '999px', padding: '1px 8px',
              fontSize: '11px', fontWeight: 800,
            }}>
              {empActiveFilterCount}
            </span>
          )}
        </div>
        {empActiveFilterCount > 0 && (
          <button
            onClick={resetEmpFilters}
            style={{
              background: 'none', border: 'none',
              color: '#006a62', fontSize: '12px', fontWeight: 700,
              cursor: 'pointer', padding: 0, textDecoration: 'underline',
            }}
          >
            {t.browse_filter_reset}
          </button>
        )}
      </div>

      {/* Matches first: the families whose city and service overlap her
          profile — the same set the match emails write about. */}
      <label style={{
        display: 'flex', alignItems: 'center', gap: '10px',
        padding: '10px 12px', marginBottom: '16px',
        borderRadius: '10px', cursor: 'pointer',
        background: empFilterMatchOnly ? '#e6f5f3' : '#f8faf9',
        border: `1px solid ${empFilterMatchOnly ? '#006a62' : '#eef2f3'}`,
      }}>
        <input
          type="checkbox"
          checked={!!empFilterMatchOnly}
          onChange={e => setEmpFilterMatchOnly(e.target.checked)}
          style={{ width: '16px', height: '16px', accentColor: '#006a62', cursor: 'pointer' }}
        />
        <span style={{
          fontSize: '13.5px', fontWeight: 700,
          color: empFilterMatchOnly ? '#006a62' : '#1a1a1a',
        }}>
          {t.match_filter_mine}
          {matchCount > 0 && ` (${matchCount})`}
        </span>
      </label>

      {/* City */}
      <EmpFilterGroup label={t.browse_filter_city_label}>
        <select value={empFilterCity} onChange={e => setEmpFilterCity(e.target.value)} style={selectStyle}>
          <option value="">{t.browse_filter_city}</option>
          {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </EmpFilterGroup>

      {/* Area — the chosen city's areas to pick from; a search line when
          the city has no list (or no city is chosen). */}
      <EmpFilterGroup label={t.browse_filter_area_label}>
        <AreaFilter
          city={empFilterCity}
          value={empFilterArea}
          onChange={setEmpFilterArea}
          lang={lang}
          placeholder={t.browse_filter_area_ph}
          selectStyle={selectStyle}
          inputStyle={inputStyle}
        />
      </EmpFilterGroup>

      {/* Looking for — slugs come from raw employer.lookingFor data; render
          each option through CATEGORIES so "elder_care" shows as "Elder Care". */}
      <EmpFilterGroup label={t.browse_filter_looking_label}>
        <select value={empFilterLooking} onChange={e => setEmpFilterLooking(e.target.value)} style={selectStyle}>
          <option value="">{t.browse_filter_looking_all}</option>
          {lookingForOptions.map(o => {
            const cat = CATEGORIES.find(c => c.value === o);
            return <option key={o} value={o}>{cat ? (cat[lang] || cat.en) : o}</option>;
          })}
        </select>
      </EmpFilterGroup>

    </div>
  );
}

function EmpFilterGroup({ label, children }) {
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
