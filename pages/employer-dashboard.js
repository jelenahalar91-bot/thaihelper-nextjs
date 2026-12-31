/**
 * Employer Dashboard
 *
 * Tabs:
 *  1. Browse Helpers — list of public helper cards with a "Message" button
 *     that creates (or finds) a conversation and jumps into the chat.
 *  2. Conversations — list of existing conversations + embedded chat view.
 *
 * Access: ThaiHelper is currently free for all users, so every
 * verified employer gets full messaging access. The tier-based code
 * below ('free' / 'promo' / 'paid') is kept in place for when paid
 * tiers come back online — paywall masking and the Upgrade CTA flow
 * are inactive but ready.
 *
 * Auth: redirects to /login on 401.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useLang } from './_app';
import LangSwitcher from '@/components/LangSwitcher';
import EmployerProfileMenu from '@/components/EmployerProfileMenu';
import PushNotificationBanner from '@/components/PushNotificationBanner';
import { JOB_TEXT_MIN_LENGTH } from '@/lib/constants/employer';
import HelperCard from '@/components/HelperCard';
import { fetchEmployerProfile } from '@/lib/api/employer-auth-client';
import { SEARCH_STATUS_LABELS } from '@/components/EmployerStatusPill';
import { fetchHelpers as fetchHelpersApi } from '@/lib/api/helpers';
import {
  fetchConversations,
  fetchMessages,
  fetchOlderMessages,
  sendMessage,
  startConversation,
  markAsRead,
  deleteConversation,
  archiveConversation,
} from '@/lib/api/messages';
import ConversationList from '@/components/messaging/ConversationList';
import ConversationDetail from '@/components/messaging/ConversationDetail';
import HelperProfileModal from '@/components/messaging/HelperProfileModal';
import { CITIES, parseAdditionalCities, toCitySlug } from '@/lib/constants/cities';
import AreaFilter from '@/components/AreaFilter';
import { areaFilterMatches } from '@/lib/constants/areas';
import { CATEGORIES, CAT_EMOJI } from '@/lib/constants/categories';

// ─── TRANSLATIONS ─────────────────────────────────────────────────────────
const T = {
  en: {
    page_title: 'Employer Dashboard – ThaiHelper',
    greeting: 'Hi',
    hi_morning: 'Good morning',
    hi_afternoon: 'Good afternoon',
    hi_evening: 'Good evening',
    hero_subtitle_promo: 'Browse helpers, send unlimited messages, save favourites — all free.',
    hero_subtitle_paid: 'Browse helpers, send unlimited messages, save favourites — all free.',
    hero_subtitle_free: 'Welcome! Browse helpers and start conversations.',
    hero_status_promo: 'FREE',
    hero_status_paid: 'PAID',
    hero_status_free: 'FREE',
    hero_unread: 'unread',
    launch_banner_title: 'Free for everyone',
    launch_banner_text: 'ThaiHelper is 100% free for both families and helpers. Enjoy full access — including unlimited messaging — at no cost.',
    logout: 'Log Out',
    tab_browse: 'Browse Helpers',
    tab_messages: 'Messages',
    tab_favorites: 'Favourites',
    fav_add: 'Save to favourites',
    fav_remove: 'Remove from favourites',
    fav_empty_title: 'No favourites yet',
    fav_empty_sub: 'Tap the heart on any helper card to save them here.',
    access_promo: '🎉 Full access — message helpers, save favourites',
    access_paid: '✓ Full access — message helpers, save favourites',
    access_free_title: 'Welcome',
    access_free_text: 'You have full access — start messaging helpers right away.',
    access_upgrade: '',
    filter_title: 'Filters',
    filter_show_filters: 'Filters',
    filter_show_results: 'Show {n} results',
    filter_city: 'All Cities',
    filter_cat: 'All Categories',
    filter_city_label: 'City',
    filter_cat_label: 'Category',
    filter_area_label: 'Area / Neighbourhood',
    filter_age_label: 'Age',
    filter_exp_label: 'Experience (years)',
    filter_lang_label: 'Languages',
    filter_area_ph: 'Search by area...',
    filter_reset: 'Reset',
    sort_label: 'Sort by',
    sort_active: 'Recently active',
    sort_newest: 'Newest',
    sort_experience: 'Most experience',
    sort_alphabetical: 'A–Z',
    sort_youngest: 'Youngest first',
    sort_oldest: 'Oldest first',
    results: 'helpers found',
    loading: 'Loading...',
    no_helpers: 'No helpers found.',
    no_helpers_sub: 'Try adjusting your filters.',
    card_yrs: 'yrs experience',
    card_message: 'Message',
    card_messaging: 'Opening...',
    msg_no_conv: 'No conversations yet',
    msg_no_conv_text: 'Start a conversation by messaging a helper from the Browse tab.',
    msg_back: 'Back',
    msg_placeholder: 'Type a message...',
    msg_send: 'Send',
    msg_show_original: 'Show original',
    msg_show_translated: 'Show translated',
    msg_video_call_btn: 'Video call',
    msg_request_video_call: 'Request a video call — completely optional',
    msg_join_video_call: 'Join video call',
    msg_offplatform_title: 'Keep the job details in this chat',
    msg_offplatform_body: 'Swapping phone numbers is allowed. But what you agree somewhere else leaves no record here, so neither of you can show later what was promised — and we cannot help if something goes wrong. Keep offers, rates and dates in the chat.',
    msg_offplatform_confirm_title: 'You are sharing contact details',
    msg_offplatform_confirm_body: 'That is allowed, and many people do it. Just keep the job itself — rates, dates and what you agree — in this chat, so you both have a record of it.',
    msg_offplatform_confirm_send: 'Send',
    msg_offplatform_confirm_cancel: 'Keep it in the chat',
    msg_locked_cta: 'Verify your email to unlock',
    msg_send_locked: 'Please verify your email to send messages and read full conversations.',
    err_start_locked: 'Please verify your email to message helpers.',
    err_generic: 'Something went wrong. Please try again.',
    err_helper_unavailable: 'This helper has taken their profile offline and isn’t accepting messages right now.',
    // Must name the fix, not just the problem: this is the only thing standing
    // between the family and the card further down the same page.
    err_phone_required: 'Please verify your phone number to send messages. Scroll down to “Phone verification” on this page — it takes two minutes.',
    err_not_searching: 'Your profile is set to “not searching”, so you can’t start new chats. Your existing conversations still work. Set your profile back to “Searching” above to contact new helpers.',
    msg_delete_error: 'Could not delete the conversation. Please try again.',
    msg_load_older: 'Load older messages',
    msg_loading_older: 'Loading…',
    err_translation_failed: '',
    err_too_long: 'Message is too long (max {n} characters).',
    // Conversation empty state
    msg_empty_title: 'Say hi to {name} 👋',
    msg_empty_hint: 'Send your first message to get the conversation started.',
    // Helper profile modal
    profile_location: 'Location',
    profile_experience: 'Experience',
    profile_languages: 'Languages',
    profile_education: 'Education',
    profile_rate: 'Rate',
    profile_about: 'About',
    profile_skills: 'Skills',
    profile_certificates: 'Certificates',
    profile_recommendations: 'Recommendations',
    profile_no_recommendations: 'No recommendations yet.',
    profile_no_certificates: 'No certificates uploaded yet.',
    profile_cert_privacy: 'Personal details hidden for privacy',
    profile_pdf_open: 'PDF — tap to open',
    profile_pdf_locked: 'PDF — send a message to open',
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
    msg_verify_required_body: 'Your job is already visible to helpers. To send messages and read replies, please verify your email first.',
    err_contact_spam: 'For safety, contact details can only be shared in a limited number of chats. Please contact support if you need this raised.',
    err_blocked_contact: 'This contact detail belongs to an account we blocked for scam activity, so your message was not sent. If you meant to share your own LINE or phone number, please check you copied the right one.',
    err_id_photo: 'Your message was not sent. For everyone\'s safety, photos or copies of passports and ID cards cannot be requested on ThaiHelper, because they can be misused. Please remove that part and send again. You can look at documents together when you meet in person.',
    err_outreach_limit: 'You have started a lot of new chats recently. To keep everyone safe, please continue in your existing conversations for now. Contact support if you need this raised.',
    err_outreach_limit_phone: 'You have started a lot of new chats recently. Verifying your phone number raises this limit — scroll down to “Phone verification” on this page, it takes two minutes.',
    msg_verify_resend: 'Resend verification email',
    msg_verify_resent: 'Verification email sent — please check your inbox.',
    msg_verify_resend_error: 'Could not resend the email. Please try again later.',
    verify_banner: 'Please check your email and click the verification link — you need it to send messages and to log in next time.',
    status_hint_searching: 'You’re visible to helpers and will get emails when matching helpers join.',
    status_hint_paused: 'Still listed with a “not hiring now” badge, but you won’t get new-match emails. Existing chats keep working.',
    job_missing_title: 'Your job post is empty',
    job_missing_hint: 'Helpers see which kind of help you want, but not what the job is — no hours, no ages, no details. Add a few lines so they can tell whether to apply.',
    status_hint_hidden: 'Hidden from the helper browse list. No new enquiries, no emails. Switch back any time.',
  },
  th: {
    page_title: 'แดชบอร์ดนายจ้าง – ThaiHelper',
    greeting: 'สวัสดี',
    hi_morning: 'อรุณสวัสดิ์',
    hi_afternoon: 'สวัสดีตอนบ่าย',
    hi_evening: 'สวัสดีตอนเย็น',
    hero_subtitle_promo: 'ค้นหาผู้ช่วย ส่งข้อความไม่จำกัด บันทึกรายการโปรด — ฟรีทั้งหมด',
    hero_subtitle_paid: 'ค้นหาผู้ช่วย ส่งข้อความไม่จำกัด บันทึกรายการโปรด — ฟรีทั้งหมด',
    hero_subtitle_free: 'ยินดีต้อนรับ! ค้นหาผู้ช่วยและเริ่มการสนทนาได้เลย',
    hero_status_promo: 'ฟรี',
    hero_status_paid: 'ชำระเงินแล้ว',
    hero_status_free: 'ฟรี',
    hero_unread: 'ยังไม่ได้อ่าน',
    launch_banner_title: 'ฟรีสำหรับทุกคน',
    launch_banner_text: 'ThaiHelper ใช้งานฟรี 100% สำหรับครอบครัวและผู้ช่วย เข้าถึงเต็มรูปแบบรวมถึงการส่งข้อความไม่จำกัด ไม่มีค่าใช้จ่าย',
    logout: 'ออกจากระบบ',
    tab_browse: 'ค้นหาผู้ช่วย',
    tab_messages: 'ข้อความ',
    tab_favorites: 'รายการโปรด',
    fav_add: 'บันทึกในรายการโปรด',
    fav_remove: 'ลบออกจากรายการโปรด',
    fav_empty_title: 'ยังไม่มีรายการโปรด',
    fav_empty_sub: 'แตะหัวใจบนการ์ดผู้ช่วยเพื่อบันทึกไว้ที่นี่',
    access_promo: '🎉 เข้าถึงเต็มรูปแบบ — ส่งข้อความและบันทึกรายการโปรด',
    access_paid: '✓ เข้าถึงเต็มรูปแบบ — ส่งข้อความและบันทึกรายการโปรด',
    access_free_title: 'ยินดีต้อนรับ',
    access_free_text: 'คุณมีสิทธิ์เข้าถึงเต็มรูปแบบ — เริ่มส่งข้อความหาผู้ช่วยได้ทันที',
    access_upgrade: '',
    filter_title: 'ตัวกรอง',
    filter_show_filters: 'ตัวกรอง',
    filter_show_results: 'แสดง {n} ผลลัพธ์',
    filter_city: 'ทุกจังหวัด',
    filter_cat: 'ทุกประเภท',
    filter_city_label: 'จังหวัด',
    filter_cat_label: 'ประเภท',
    filter_area_label: 'พื้นที่ / ย่าน',
    filter_age_label: 'อายุ',
    filter_exp_label: 'ประสบการณ์ (ปี)',
    filter_lang_label: 'ภาษา',
    filter_area_ph: 'ค้นหาตามย่าน...',
    filter_reset: 'รีเซ็ต',
    sort_label: 'เรียงตาม',
    sort_active: 'ใช้งานล่าสุด',
    sort_newest: 'ใหม่ล่าสุด',
    sort_experience: 'ประสบการณ์มากที่สุด',
    sort_alphabetical: 'ก–ฮ',
    sort_youngest: 'อายุน้อยที่สุดก่อน',
    sort_oldest: 'อายุมากที่สุดก่อน',
    results: 'ผู้ช่วยที่พบ',
    loading: 'กำลังโหลด...',
    no_helpers: 'ไม่พบผู้ช่วย',
    no_helpers_sub: 'ลองปรับตัวกรอง',
    card_yrs: 'ปีประสบการณ์',
    card_message: 'ส่งข้อความ',
    card_messaging: 'กำลังเปิด...',
    msg_no_conv: 'ยังไม่มีบทสนทนา',
    msg_no_conv_text: 'เริ่มต้นบทสนทนาโดยส่งข้อความถึงผู้ช่วยจากแท็บค้นหา',
    msg_back: 'กลับ',
    msg_placeholder: 'พิมพ์ข้อความ...',
    msg_send: 'ส่ง',
    msg_show_original: 'แสดงต้นฉบับ',
    msg_show_translated: 'แสดงคำแปล',
    msg_video_call_btn: 'วิดีโอคอล',
    msg_request_video_call: 'ขอวิดีโอคอล — ไม่บังคับ',
    msg_join_video_call: 'เข้าร่วมวิดีโอคอล',
    msg_offplatform_title: 'เก็บรายละเอียดงานไว้ในแชทนี้',
    msg_offplatform_body: 'การแลกเบอร์โทรศัพท์กันทำได้ตามปกติ แต่สิ่งที่ตกลงกันนอกแอปจะไม่มีบันทึกไว้ที่นี่ ทั้งสองฝ่ายจึงไม่สามารถยืนยันภายหลังได้ว่าตกลงอะไรกันไว้ และเราไม่สามารถช่วยเหลือได้หากเกิดปัญหา กรุณาพูดคุยเรื่องข้อเสนองาน ค่าจ้าง และวันทำงานในแชทนี้',
    msg_offplatform_confirm_title: 'คุณกำลังแชร์ข้อมูลติดต่อ',
    msg_offplatform_confirm_body: 'ทำได้ตามปกติ และหลายคนก็ทำ เพียงขอให้พูดคุยรายละเอียดงาน ค่าจ้าง วันทำงาน และข้อตกลงต่าง ๆ ไว้ในแชทนี้ เพื่อให้ทั้งสองฝ่ายมีบันทึกไว้เป็นหลักฐาน',
    msg_offplatform_confirm_send: 'ส่ง',
    msg_offplatform_confirm_cancel: 'คุยต่อในแชท',
    msg_locked_cta: 'ยืนยันอีเมลเพื่อปลดล็อก',
    msg_send_locked: 'กรุณายืนยันอีเมลเพื่อส่งข้อความและอ่านบทสนทนาแบบเต็ม',
    err_start_locked: 'กรุณายืนยันอีเมลเพื่อส่งข้อความหาผู้ช่วย',
    err_generic: 'เกิดข้อผิดพลาด กรุณาลองอีกครั้ง',
    err_helper_unavailable: 'ผู้ช่วยคนนี้ได้ซ่อนโปรไฟล์ไว้ และตอนนี้ยังไม่รับข้อความ',
    err_phone_required: 'กรุณายืนยันเบอร์โทรศัพท์ก่อนส่งข้อความ เลื่อนลงไปที่หัวข้อ “Phone verification” ในหน้านี้ ใช้เวลาสองนาที',
    err_not_searching: 'โปรไฟล์ของคุณตั้งค่าเป็น “ไม่ได้กำลังหา” จึงเริ่มแชทใหม่ไม่ได้ การสนทนาที่มีอยู่ยังใช้งานได้ตามปกติ หากต้องการติดต่อผู้ช่วยใหม่ กรุณาเปลี่ยนกลับเป็น “กำลังหา” ด้านบน',
    msg_delete_error: 'ไม่สามารถลบการสนทนาได้ กรุณาลองอีกครั้ง',
    msg_load_older: 'โหลดข้อความเก่ากว่านี้',
    msg_loading_older: 'กำลังโหลด…',
    err_translation_failed: '',
    err_too_long: 'ข้อความยาวเกินไป (สูงสุด {n} ตัวอักษร)',
    // Conversation empty state
    msg_empty_title: 'ทักทาย {name} กันเถอะ 👋',
    msg_empty_hint: 'ส่งข้อความแรกเพื่อเริ่มการสนทนา',
    // Helper profile modal
    profile_location: 'ที่ตั้ง',
    profile_experience: 'ประสบการณ์',
    profile_languages: 'ภาษา',
    profile_education: 'การศึกษา',
    profile_rate: 'ค่าจ้าง',
    profile_about: 'เกี่ยวกับ',
    profile_skills: 'ทักษะ',
    profile_certificates: 'ใบรับรอง',
    profile_recommendations: 'คำแนะนำ',
    profile_no_recommendations: 'ยังไม่มีคำแนะนำ',
    profile_no_certificates: 'ยังไม่มีใบรับรอง',
    profile_cert_privacy: 'ข้อมูลส่วนตัวถูกซ่อนเพื่อความเป็นส่วนตัว',
    profile_pdf_open: 'แตะเพื่อเปิดไฟล์ PDF',
    profile_pdf_locked: 'PDF — ส่งข้อความเพื่อเปิดดู',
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
    msg_verify_required_body: 'ประกาศของคุณแสดงให้ผู้ช่วยเห็นแล้ว หากต้องการส่งข้อความและอ่านข้อความตอบกลับ กรุณายืนยันอีเมลก่อน',
    err_contact_spam: 'เพื่อความปลอดภัย สามารถแบ่งปันข้อมูลติดต่อได้ในจำนวนแชทที่จำกัด หากต้องการเพิ่มวงเงิน กรุณาติดต่อทีมงาน',
    err_blocked_contact: 'ข้อมูลติดต่อนี้เป็นของบัญชีที่เราระงับไปเนื่องจากพฤติกรรมหลอกลวง ระบบจึงไม่ได้ส่งข้อความของคุณ หากคุณต้องการแชร์ LINE หรือเบอร์โทรของคุณเอง กรุณาตรวจสอบว่าคัดลอกมาถูกต้อง',
    err_id_photo: 'ข้อความของคุณยังไม่ได้ถูกส่ง เพื่อความปลอดภัยของทุกคน ThaiHelper ไม่อนุญาตให้ขอรูปถ่ายหรือสำเนาพาสปอร์ตและบัตรประชาชน เพราะอาจถูกนำไปใช้ในทางที่ผิด กรุณาลบส่วนนั้นออกแล้วส่งใหม่ คุณสามารถดูเอกสารด้วยกันได้เมื่อพบกันจริง',
    err_outreach_limit: 'คุณเริ่มแชทใหม่จำนวนมากในช่วงนี้ เพื่อความปลอดภัยของทุกคน กรุณาสนทนาต่อในแชทที่มีอยู่ก่อน หากต้องการเพิ่มวงเงิน กรุณาติดต่อทีมงาน',
    err_outreach_limit_phone: 'คุณเริ่มแชทใหม่จำนวนมากในช่วงนี้ การยืนยันเบอร์โทรศัพท์จะเพิ่มวงเงินนี้ เลื่อนลงไปที่หัวข้อ “Phone verification” ในหน้านี้ ใช้เวลาสองนาที',
    msg_verify_resend: 'ส่งอีเมลยืนยันอีกครั้ง',
    msg_verify_resent: 'ส่งอีเมลยืนยันแล้ว กรุณาตรวจสอบกล่องจดหมายของคุณ',
    msg_verify_resend_error: 'ส่งอีเมลไม่สำเร็จ กรุณาลองอีกครั้งภายหลัง',
    verify_banner: 'กรุณาตรวจสอบอีเมลและคลิกลิงก์ยืนยัน — จำเป็นสำหรับการส่งข้อความและการเข้าสู่ระบบครั้งถัดไป',
    status_hint_searching: 'คุณแสดงต่อผู้ช่วยและจะได้รับอีเมลเมื่อมีผู้ช่วยที่ตรงกับความต้องการสมัครเข้ามา',
    status_hint_paused: 'ยังแสดงอยู่พร้อมป้าย “ตอนนี้ยังไม่หา” แต่จะไม่ได้รับอีเมลแจ้งผู้ช่วยใหม่ การสนทนาที่มีอยู่ยังใช้งานได้',
    job_missing_title: 'ประกาศงานของคุณยังว่างอยู่',
    job_missing_hint: 'ผู้ช่วยเห็นว่าคุณต้องการความช่วยเหลือประเภทใด แต่ไม่เห็นรายละเอียดงาน ไม่มีเวลาทำงาน ไม่มีอายุของเด็ก กรุณาเพิ่มรายละเอียดสักสองสามบรรทัด',
    status_hint_hidden: 'ซ่อนจากรายการค้นหาของผู้ช่วย ไม่มีการติดต่อใหม่และไม่มีอีเมล เปลี่ยนกลับได้ทุกเมื่อ',
  },
  my: {
    page_title: "အလုပ်ရှင်ဒိုင်ခွက် – ThaiHelper",
    greeting: "မင်္ဂလာပါ",
    hi_morning: "မင်္ဂလာနံနက်ခင်းပါ",
    hi_afternoon: "မင်္ဂလာနေ့လည်ခင်းပါ",
    hi_evening: "မင်္ဂလာညနေခင်းပါ",
    hero_subtitle_promo: "အကူအညီပေးသူများကို ကြည့်ရှုပါ၊ အကန့်အသတ်မရှိ မက်ဆေ့ချ်များ ပေးပို့ပါ၊ အကြိုက်ဆုံးများကို သိမ်းဆည်းပါ - အားလုံး အခမဲ့ဖြစ်သည်။",
    hero_subtitle_paid: "အကူအညီပေးသူများကို ကြည့်ရှုပါ၊ အကန့်အသတ်မရှိ မက်ဆေ့ချ်များ ပေးပို့ပါ၊ အကြိုက်ဆုံးများကို သိမ်းဆည်းပါ - အားလုံး အခမဲ့ဖြစ်သည်။",
    hero_subtitle_free: "ကြိုဆိုပါတယ်။ အကူအညီပေးသူများကို ကြည့်ရှုပြီး စကားဝိုင်းများ စတင်ပါ။",
    hero_status_promo: "အခမဲ့",
    hero_status_paid: "ပေးချေပြီး",
    hero_status_free: "အခမဲ့",
    hero_unread: "မဖတ်ရသေးသော",
    launch_banner_title: "လူတိုင်းအတွက် အခမဲ့",
    launch_banner_text: "ThaiHelper သည် မိသားစုများနှင့် အကူအညီပေးသူ နှစ်ဦးစလုံးအတွက် ၁၀၀% အခမဲ့ဖြစ်သည်။ အကန့်အသတ်မရှိ စာတိုပေးပို့ခြင်းအပါအဝင် အပြည့်အဝ ဝင်ရောက်ခွင့်ကို အခမဲ့ ရယူလိုက်ပါ။",
    logout: "ထွက်ရန်",
    tab_browse: "အကူအညီပေးသူများကို ကြည့်ရှုပါ",
    tab_messages: "မက်ဆေ့ချ်များ",
    tab_favorites: "အကြိုက်ဆုံးများ",
    fav_add: "အကြိုက်ဆုံးများသို့ သိမ်းဆည်းပါ",
    fav_remove: "အကြိုက်ဆုံးများမှ ဖယ်ရှားရန်",
    fav_empty_title: "အကြိုက်ဆုံးများ မရှိသေးပါ",
    fav_empty_sub: "ဤနေရာတွင် သိမ်းဆည်းရန် မည်သည့်အကူအညီပေးကတ်ပေါ်ရှိ နှလုံးကို နှိပ်ပါ။",
    access_promo: "🎉 အပြည့်အဝဝင်ရောက်ခွင့် — မက်ဆေ့ချ်ပို့သူများ၊ အကြိုက်ဆုံးများကို သိမ်းဆည်းပါ",
    access_paid: "✓ အပြည့်အဝဝင်ရောက်ခွင့် — မက်ဆေ့ချ်အကူအညီပေးသူများ၊ အကြိုက်ဆုံးများကို သိမ်းဆည်းပါ",
    access_free_title: "ကြိုဆိုပါတယ်",
    access_free_text: "သင် အပြည့်အဝ ဝင်ရောက်ခွင့်ရှိသည် — မက်ဆေ့ချ်ပို့ခြင်း အကူအညီပေးသူများကို ချက်ချင်းစတင်လိုက်ပါ။",
    access_upgrade: '',
    filter_title: "စစ်ထုတ်ကိရိယာများ",
    filter_show_filters: "စစ်ထုတ်ကိရိယာများ",
    filter_show_results: "ရလဒ် {n} ခု ပြပါ",
    filter_city: "မြို့အားလုံး",
    filter_cat: "အမျိုးအစားအားလုံး",
    filter_city_label: "မြို့",
    filter_cat_label: "အမျိုးအစား",
    filter_area_label: "ဧရိယာ / ရပ်ကွက်",
    filter_age_label: "အသက်အရွယ်",
    filter_exp_label: "အတွေ့အကြုံ (နှစ်)",
    filter_lang_label: "ဘာသာစကားများ",
    filter_area_ph: "ဧရိယာအလိုက် ရှာဖွေရန်...",
    filter_reset: "ပြန်လည်သတ်မှတ်ပါ",
    sort_label: "အလိုက်စဥ်သည်",
    sort_active: "မကြာသေးမီက လှုပ်ရှားခဲ့သည်",
    sort_newest: "အသစ်ဆုံး",
    sort_experience: "အတွေ့အကြုံအများဆုံး",
    sort_alphabetical: 'A–Z',
    sort_youngest: "အငယ်ဆုံးကို အရင်",
    sort_oldest: "အဟောင်းဆုံးကို အရင်",
    results: "ကူညီသူများတွေ့ရှိ",
    loading: "တင်နေသည်...",
    no_helpers: "ကူညီသူများ မတွေ့ရပါ။",
    no_helpers_sub: "သင့် filter များကို ချိန်ညှိကြည့်ပါ။",
    card_yrs: "အတွေ့အကြုံနှစ်",
    card_message: "မက်ဆေ့ချ်",
    card_messaging: "ဖွင့်ပွဲ...",
    msg_no_conv: "စကားပြောဆိုမှုများ မရှိသေးပါ",
    msg_no_conv_text: "Browse tab မှ အကူအညီပေးသူတစ်ဦးထံ မက်ဆေ့ချ်ပို့ခြင်းဖြင့် စကားဝိုင်းတစ်ခု စတင်ပါ။",
    msg_back: "နောက်သို့",
    msg_placeholder: "မက်ဆေ့ချ်တစ်ခု ရိုက်ထည့်ပါ...",
    msg_send: "ပို့ပါ",
    msg_show_original: "မူရင်းကို ပြပါ",
    msg_show_translated: "ဘာသာပြန်ဆိုထားသည်များကို ပြပါ",
    msg_video_call_btn: "ဗီဒီယိုခေါ်ဆိုမှု",
    msg_request_video_call: "ဗီဒီယိုခေါ်ဆိုမှု တောင်းဆိုပါ — လုံးဝရွေးချယ်နိုင်သည်",
    msg_join_video_call: "ဗီဒီယိုခေါ်ဆိုမှုတွင် ပါဝင်ပါ",
    msg_offplatform_title: "အလုပ်အသေးစိတ်အချက်အလက်များကို ဤချတ်တွင် သိမ်းဆည်းထားပါ",
    msg_offplatform_body: "ဖုန်းနံပါတ်များ လဲလှယ်ခြင်းကို ခွင့်ပြုပါသည်။ သို့သော် အခြားနေရာတွင် သင်သဘောတူထားသည်များသည် ဤနေရာတွင် မှတ်တမ်းမချန်ထားခဲ့ပါ၊ ထို့ကြောင့် သင်တို့နှစ်ဦးစလုံး ကတိပေးထားသည့်အရာကို နောက်မှပြသနိုင်မည်မဟုတ်ပါ - တစ်စုံတစ်ခု မှားယွင်းသွားပါက ကျွန်ုပ်တို့ ကူညီနိုင်မည်မဟုတ်ပါ။ ချတ်တွင် ကမ်းလှမ်းချက်များ၊ နှုန်းထားများနှင့် ရက်စွဲများကို သိမ်းဆည်းထားပါ။",
    msg_offplatform_confirm_title: "သင်သည် ဆက်သွယ်ရန် အသေးစိတ်အချက်အလက်များကို မျှဝေနေသည်",
    msg_offplatform_confirm_body: "အဲဒါကို ခွင့်ပြုထားပြီး လူအတော်များများလည်း လုပ်ကြပါတယ်။ အလုပ်ရဲ့ နှုန်းထားတွေ၊ ရက်စွဲတွေနဲ့ သင်သဘောတူတာတွေကို ဒီချတ်မှာ သိမ်းထားလိုက်ရုံပါပဲ။ ဒါမှ နှစ်ယောက်စလုံး မှတ်တမ်းတစ်ခု သိမ်းထားနိုင်မှာပါ။",
    msg_offplatform_confirm_send: "ပို့ပါ",
    msg_offplatform_confirm_cancel: "ချတ်ထဲမှာ သိမ်းထားပါ",
    msg_locked_cta: "လော့ခ်ဖွင့်ရန် သင့်အီးမေးလ်ကို အတည်ပြုပါ",
    msg_send_locked: "မက်ဆေ့ချ်များပေးပို့ရန်နှင့် စကားဝိုင်းအပြည့်အစုံကို ဖတ်ရှုရန်အတွက် သင့်အီးမေးလ်ကို အတည်ပြုပါ။",
    err_start_locked: "အကူအညီပေးသူများထံ မက်ဆေ့ချ်ပို့ရန် သင့်အီးမေးလ်ကို အတည်ပြုပါ။",
    err_generic: "တစ်စုံတစ်ခု မှားယွင်းနေပါသည်။ ထပ်ကြိုးစားပါ။",
    err_helper_unavailable: "ဤအကူအညီပေးသူသည် ၎င်းတို့၏ပရိုဖိုင်ကို အော့ဖ်လိုင်းလုပ်ထားပြီး လောလောဆယ်တွင် မက်ဆေ့ချ်များကို လက်မခံပါ။",
    // Must name the fix, not just the problem: this is the only thing standing
    // between the family and the card further down the same page.
    err_phone_required: "မက်ဆေ့ချ်များပေးပို့ရန်အတွက် သင့်ဖုန်းနံပါတ်ကို အတည်ပြုပါ။ ဤစာမျက်နှာရှိ “ဖုန်းအတည်ပြုခြင်း” သို့ လှိမ့်ဆင်းပါ — နှစ်မိနစ်ကြာပါသည်။",
    err_not_searching: "သင့်ပရိုဖိုင်ကို \"ရှာဖွေမနေပါ\" ဟု သတ်မှတ်ထားသောကြောင့် သင်သည် ချတ်အသစ်များ စတင်၍မရပါ။ သင့်ရှိပြီးသား စကားပြောဆိုမှုများသည် အလုပ်လုပ်နေဆဲဖြစ်သည်။ အကူအညီပေးသူအသစ်များကို ဆက်သွယ်ရန် သင့်ပရိုဖိုင်ကို အထက်ဖော်ပြပါ \"ရှာဖွေနေသည်\" ဟု ပြန်ထားပါ။",
    msg_delete_error: "စကားဝိုင်းကို ဖျက်၍မရပါ။ ထပ်ကြိုးစားပါ။",
    msg_load_older: "မက်ဆေ့ချ်အဟောင်းများကို တင်ပါ",
    msg_loading_older: "တင်နေသည်…",
    err_translation_failed: '',
    err_too_long: "မက်ဆေ့ချ်သည် အလွန်ရှည်သည် (အများဆုံး စာလုံး {n} လုံး)။",
    // Conversation empty state
    msg_empty_title: "{name} ကို နှုတ်ဆက်လိုက်ပါ 👋",
    msg_empty_hint: "စကားဝိုင်းစတင်ရန် သင့်ပထမဆုံး မက်ဆေ့ချ်ကို ပေးပို့ပါ။",
    // Helper profile modal
    profile_location: "တည်နေရာ",
    profile_experience: "အတွေ့အကြုံ",
    profile_languages: "ဘာသာစကားများ",
    profile_education: "ပညာရေး",
    profile_rate: "အဆင့်သတ်မှတ်ပါ",
    profile_about: "အကြောင်း",
    profile_skills: "ကျွမ်းကျင်မှုများ",
    profile_certificates: "လက်မှတ်များ",
    profile_recommendations: "အကြံပြုချက်များ",
    profile_no_recommendations: "အကြံပြုချက်များ မရှိသေးပါ။",
    profile_no_certificates: "အသိအမှတ်ပြုလက်မှတ်များ အပ်လုဒ်မလုပ်ရသေးပါ။",
    profile_cert_privacy: "ကိုယ်ရေးကိုယ်တာအချက်အလက်များကို လျှို့ဝှက်ထားရန်",
    profile_pdf_open: "PDF — ဖွင့်ရန် နှိပ်ပါ",
    profile_pdf_locked: "PDF — ဖွင့်ရန် မက်ဆေ့ချ်ပို့ပါ",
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
    msg_verify_required_body: "သင့်အလုပ်ကို အကူအညီပေးသူများ မြင်နိုင်ပါပြီ။ မက်ဆေ့ချ်များပေးပို့ရန်နှင့် ပြန်ကြားချက်များကို ဖတ်ရှုရန်အတွက် ဦးစွာ သင့်အီးမေးလ်ကို အတည်ပြုပါ။",
    err_contact_spam: "လုံခြုံရေးအတွက်၊ ဆက်သွယ်ရန်အသေးစိတ်အချက်အလက်များကို ကန့်သတ်ထားသော ချတ်အရေအတွက်တွင်သာ မျှဝေနိုင်ပါသည်။ ဤအချက်ကို မေးမြန်းရန်လိုအပ်ပါက ပံ့ပိုးမှုဌာနကို ဆက်သွယ်ပါ။",
    err_blocked_contact: "ဤဆက်သွယ်ရန်အသေးစိတ်အချက်အလက်သည် လိမ်လည်မှုလုပ်ဆောင်ချက်အတွက် ကျွန်ုပ်တို့ပိတ်ဆို့ထားသော အကောင့်နှင့်သက်ဆိုင်သောကြောင့် သင့်မက်ဆေ့ချ်ကို မပို့ခဲ့ပါ။ သင့်ကိုယ်ပိုင် LINE သို့မဟုတ် ဖုန်းနံပါတ်ကို မျှဝေရန် ရည်ရွယ်ပါက၊ သင်ကူးယူထားသော ဖုန်းနံပါတ်မှန်ကန်ကြောင်း စစ်ဆေးပါ။",
    err_id_photo: 'သင့်မက်ဆေ့ချ်ကို မပို့ရသေးပါ။ အားလုံး၏ လုံခြုံရေးအတွက် ThaiHelper တွင် ပတ်စပို့နှင့် မှတ်ပုံတင်ကတ်၏ ဓာတ်ပုံ သို့မဟုတ် မိတ္တူကို တောင်းဆိုခွင့်မရှိပါ။ အလွဲသုံးစား ပြုလုပ်ခံရနိုင်သောကြောင့် ဖြစ်ပါသည်။ ထိုအပိုင်းကို ဖျက်ပြီး ပြန်ပို့ပါ။ လူကိုယ်တိုင် တွေ့ဆုံသည့်အခါ စာရွက်စာတမ်းများကို အတူတူ ကြည့်ရှုနိုင်ပါသည်။',
    err_outreach_limit: "မကြာသေးမီက သင်သည် ချတ်အသစ်များစွာကို စတင်ခဲ့သည်။ လူတိုင်း ဘေးကင်းစေရန်အတွက်၊ လက်ရှိစကားပြောဆိုမှုများတွင် ဆက်လက်လုပ်ဆောင်ပါ။ ဤကိစ္စကို မေးမြန်းရန်လိုအပ်ပါက ပံ့ပိုးမှုကို ဆက်သွယ်ပါ။",
    err_outreach_limit_phone: "မကြာသေးမီက သင်သည် ချတ်အသစ်များစွာကို စတင်ခဲ့သည်။ သင့်ဖုန်းနံပါတ်ကို အတည်ပြုခြင်းဖြင့် ဤကန့်သတ်ချက်ကို မြှင့်တင်လိုက်သည် — ဤစာမျက်နှာရှိ “ဖုန်းအတည်ပြုခြင်း” သို့ ဆင်းသွားပါ၊ ၎င်းသည် နှစ်မိနစ်ကြာပါသည်။",
    msg_verify_resend: "အတည်ပြုချက်အီးမေးလ်ကို ပြန်ပို့ပါ",
    msg_verify_resent: "အတည်ပြုအီးမေးလ်ပို့ပြီးပါပြီ — သင့်ဝင်စာပုံးကို စစ်ဆေးပါ။",
    msg_verify_resend_error: "အီးမေးလ်ကို ပြန်ပို့၍မရပါ။ နောက်မှ ထပ်ကြိုးစားပါ။",
    verify_banner: "သင့်အီးမေးလ်ကို စစ်ဆေးပြီး အတည်ပြုလင့်ခ်ကို နှိပ်ပါ — မက်ဆေ့ချ်များပေးပို့ရန်နှင့် နောက်တစ်ကြိမ် အကောင့်ဝင်ရန်အတွက် ၎င်းကို သင်လိုအပ်ပါသည်။",
    status_hint_searching: "ကူညီပေးသူများ မြင်နိုင်ပြီး ကိုက်ညီသော ကူညီပေးသူများ ပါဝင်လာသည့်အခါ အီးမေးလ်များ ရရှိပါမည်။",
    status_hint_paused: "\"ယခုအလုပ်မခန့်ပါ\" တံဆိပ်ဖြင့် စာရင်းသွင်းထားဆဲဖြစ်သော်လည်း၊ သင်သည် အသစ်ကိုက်ညီသော အီးမေးလ်များကို ရရှိမည်မဟုတ်ပါ။ ရှိပြီးသားချတ်များသည် ဆက်လက်အလုပ်လုပ်နေပါသည်။",
    job_missing_title: "သင့်အလုပ်ရာထူးသည် ဗလာဖြစ်နေသည်",
    job_missing_hint: "အကူအညီပေးသူများသည် သင်မည်သို့သော အကူအညီမျိုးကို လိုချင်သည်ကို မြင်သော်လည်း အလုပ်အမျိုးအစားကို မမြင်ရပါ - အလုပ်ချိန်၊ အသက်အရွယ်၊ အသေးစိတ်အချက်အလက်များ မရှိပါ။ လျှောက်ထားရန် ရှိမရှိ ၎င်းတို့သိနိုင်ရန် စာကြောင်းအနည်းငယ်ထည့်ပါ။",
    status_hint_hidden: "အကူအညီပေးသူ ကြည့်ရှုစာရင်းမှ ဝှက်ထားသည်။ မေးမြန်းချက်အသစ်များ မရှိ၊ အီးမေးလ်များ မရှိပါ။ အချိန်မရွေး ပြန်ပြောင်းနိုင်သည်။",
  },
};

// Helper category normalization + display.
//
// Helpers store `category` as a slug ("nanny", "elder_care", …) coming from
// the registration form, while the filter dropdown shows friendly display
// names ("Nanny & Babysitter"). We map both sides to a canonical slug so
// a filter selection actually matches the stored value.
//
// `categoryToSlug` accepts either a slug or a display name (with or without
// emoji) and returns the canonical slug, or null if unknown.
function categoryToSlug(cat) {
  if (!cat) return null;
  const raw = String(cat).trim().toLowerCase();
  if (!raw) return null;
  // Direct slug hit
  const bySlug = CATEGORIES.find(c => c.value.toLowerCase() === raw);
  if (bySlug) return bySlug.value;
  // Display-name hit (strip emoji + punctuation)
  const stripped = raw.replace(/[^a-z&\s]/g, '').trim();
  const byName = CATEGORIES.find(c => {
    const en = c.en.toLowerCase().replace(/[^a-z&\s]/g, '').trim();
    return en === stripped || en.startsWith(stripped) || stripped.startsWith(en);
  });
  if (byName) return byName.value;
  // First-word fallback (e.g. legacy "Nanny" → "nanny")
  const firstWord = stripped.split(/[\s&/,]+/)[0];
  const byFirst = CATEGORIES.find(c =>
    c.value.startsWith(firstWord) || c.en.toLowerCase().includes(firstWord)
  );
  return byFirst ? byFirst.value : null;
}

// Helper for category display with emoji — accepts slug OR display name
function categoryWithEmoji(cat) {
  if (!cat) return '';
  // Helpers store multiple categories as "nanny, housekeeper". Render each
  // one with its own emoji + label so the dashboard shows the full picture.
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
  // Fallback — best-effort prefix
  const found = Object.entries(CAT_EMOJI).find(([k]) =>
    String(cat).toLowerCase().includes(k.toLowerCase().split(' ')[0])
  );
  return found ? `${found[1]} ${cat}` : String(cat);
}

export default function EmployerDashboard() {
  const router = useRouter();
  const { lang, setLang } = useLang();
  const t = T[lang] || T.en;

  // ── Auth + profile state ──────────────────────────────────────────────
  const [profile, setProfile] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  // Whether this family's post still has no usable description. Mirrors
  // missingJobTexts() in lib/employer-job-details.js — written out here
  // rather than imported because that module pulls in the Translate client,
  // which has no business in a browser bundle (same reason the minimum
  // itself lives in lib/constants/employer.js).
  const jobTextMissing = useMemo(() => {
    if (!profile) return false;
    const roles = String(profile.looking_for || '')
      .split(',')
      .map((r) => r.trim())
      .filter(Boolean);
    if (!roles.length) return false;

    const bag = profile.job_details && typeof profile.job_details === 'object' && !Array.isArray(profile.job_details)
      ? profile.job_details
      : {};
    const textOf = (value) => String((typeof value === 'string' ? value : value?.text) || '').trim();

    // A legacy flat job_description counts as described, but only while
    // there are no per-category texts at all — exactly what the API allows.
    const anyDetail = Object.values(bag).some((v) => textOf(v).length > 0);
    const flat = String(profile.job_description || '').trim();
    if (!anyDetail && flat.length >= JOB_TEXT_MIN_LENGTH) return false;

    return roles.some((cat) => textOf(bag[cat]).length < JOB_TEXT_MIN_LENGTH);
  }, [profile]);

  // ── Responsive breakpoint ─────────────────────────────────────────────
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // ── Tab state ─────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState('browse');

  // ── Browse tab state ──────────────────────────────────────────────────
  const [helpers, setHelpers] = useState([]);
  const [helpersLoading, setHelpersLoading] = useState(true);
  const [filterCity, setFilterCity] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [filterArea, setFilterArea] = useState('');
  const [filterAgeRange, setFilterAgeRange] = useState(''); // '' | '18-25' | '25-35' | '35-45' | '45-55' | '55+'
  const [filterMinExp, setFilterMinExp] = useState(''); // '' | '1' | '3' | '5' | '10'
  const [filterLanguages, setFilterLanguages] = useState([]); // ['english', 'thai', ...]
  const [sortBy, setSortBy] = useState('active'); // 'active' | 'newest' | 'experience' | 'alphabetical' | 'youngest' | 'oldest'
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [startingConv, setStartingConv] = useState(null); // helper_ref currently being opened

  // ── Conversations tab state ───────────────────────────────────────────
  const [conversations, setConversations] = useState([]);
  const [convsLoading, setConvsLoading] = useState(false);
  const [accessStatus, setAccessStatus] = useState(null);
  const [selectedConv, setSelectedConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  // A thread opens on its newest 200 messages. These two say whether it
  // reaches back further and whether that older window is on its way.
  const [hasOlderMsgs, setHasOlderMsgs] = useState(false);
  const [loadingOlderMsgs, setLoadingOlderMsgs] = useState(false);
  const [msgInput, setMsgInput] = useState('');
  const [sending, setSending] = useState(false);
  // Synchronous "in-flight send" guard. setSending(true) is async (React
  // batches state updates), so two Enter presses within the same render
  // can both see sending === false and both POST. The ref updates
  // immediately and is the real gate; sending state is just for the UI
  // (spinner, disabled button).
  const sendingRef = useRef(false);
  const [errorBanner, setErrorBanner] = useState('');
  // Why the last send was refused. Separate from errorBanner because it has to
  // render beside the composer, not at the top of the tab above the whole
  // conversation pane — see ConversationDetail.
  const [sendError, setSendError] = useState('');
  const [viewingHelper, setViewingHelper] = useState(null); // helper obj shown in profile modal
  const [resendingVerify, setResendingVerify] = useState(false);
  const [resendVerifyResult, setResendVerifyResult] = useState(null); // 'sent' | 'error' | null

  // ── Favorites state ───────────────────────────────────────────────────
  const [favorites, setFavorites] = useState(new Set());

  // ── Mount: auth check + initial loads ─────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const profileRes = await fetchEmployerProfile();
      if (!profileRes || !profileRes.success) {
        // Carry the destination so a rating link from email survives the
        // detour through /login instead of dumping them on the dashboard.
        router.replace(`/login?next=${encodeURIComponent(router.asPath)}`);
        return;
      }
      if (cancelled) return;
      setProfile(profileRes.profile);
      setAuthChecked(true);
      // Load helpers in parallel with conversations so the dashboard is
      // ready as soon as the user clicks any tab.
      loadHelpers();
      loadConversations();
      loadFavorites();
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadFavorites() {
    try {
      const r = await fetch('/api/favorites');
      if (!r.ok) return;
      const data = await r.json();
      setFavorites(new Set(data.favorites || []));
    } catch (err) {
      console.error('Failed to load favorites:', err);
    }
  }

  async function toggleFavorite(helperRef, nextValue) {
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
      setFavorites(prev => {
        const next = new Set(prev);
        if (nextValue) next.delete(helperRef); else next.add(helperRef);
        return next;
      });
    }
  }

  async function loadHelpers() {
    setHelpersLoading(true);
    try {
      const data = await fetchHelpersApi();
      setHelpers(data.helpers || []);
    } catch (err) {
      console.error('Failed to load helpers:', err);
      setHelpers([]);
    }
    setHelpersLoading(false);
  }

  async function loadConversations({ silent = false } = {}) {
    if (!silent) setConvsLoading(true);
    try {
      const data = await fetchConversations('employer');
      setConversations(data.conversations || []);
      if (data.accessStatus) setAccessStatus(data.accessStatus);
    } catch (err) {
      console.error('Failed to load conversations:', err);
    }
    if (!silent) setConvsLoading(false);
  }

  // ── Polling: keep conversation list fresh while Messages tab is open ──
  // Refreshes every 15s so new unread messages appear without a hard reload.
  // We skip polling while the user is typing in a conversation detail view
  // to avoid clobbering the messages list mid-keystroke.
  useEffect(() => {
    if (!authChecked) return;
    if (activeTab !== 'messages') return;
    if (selectedConv) return; // conversation detail has its own poll below
    const id = setInterval(() => loadConversations({ silent: true }), 15000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authChecked, activeTab, selectedConv]);

  // Poll the open conversation's messages every 10s so replies land live.
  // Deduplicate by ID to prevent showing the same message twice when
  // optimistic updates race with the polling response.
  useEffect(() => {
    if (!authChecked) return;
    if (!selectedConv) return;
    const id = setInterval(async () => {
      try {
        const res = await fetchMessages(selectedConv.id, 1, 'employer');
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
        if (res.accessStatus) setAccessStatus(res.accessStatus);
      } catch {
        /* ignore transient errors */
      }
    }, 10000);
    return () => clearInterval(id);
  }, [authChecked, selectedConv]);

  // ── Filtered + sorted helper list ─────────────────────────────────────
  const filteredHelpers = useMemo(() => {
    const filtered = helpers.filter(h => {
    // City — compare on slugs. The dropdown is built from CITIES (display
    // names, "Hua Hin") while helper_profiles stores slugs ("hua_hin"), so a
    // plain toLowerCase() silently emptied every multi-word city. A helper
    // also matches on the cities they listed as travelling to.
    if (filterCity) {
      const target = toCitySlug(filterCity);
      const primary = toCitySlug(h.city);
      const extras = parseAdditionalCities(h.additionalCities).map(toCitySlug);
      // Areas belong to the primary city; a helper who only ALSO covers this
      // city passes any area filter. Everyone else: the shared rule in
      // lib/constants/areas.js ("no area named" = anywhere in the city).
      const onlyViaExtra = primary !== target && extras.includes(target);
      if (!onlyViaExtra && !areaFilterMatches(h, filterCity, filterArea)) return false;
    } else if (filterArea && !areaFilterMatches(h, '', filterArea)) {
      return false;
    }
    // Category — normalize both sides to slug so the filter works regardless
    // of whether the helper's stored `category` is a slug ("nanny") or a
    // display name ("Nanny & Babysitter"). filterCat is always a slug.
    if (filterCat) {
      // Helpers can pick multiple categories now ("nanny, housekeeper");
      // match if ANY of their slugs equals the selected filter.
      const helperSlugs = String(h.category || '')
        .split(/[,]+/)
        .map(s => categoryToSlug(s.trim()))
        .filter(Boolean);
      if (!helperSlugs.includes(filterCat)) return false;
    }

    // Age range — parse helper age as number, ranges are inclusive/exclusive
    // at the upper bound to keep buckets disjoint (e.g. 25 falls into 25-35).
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

    // Min experience — experience is stored as a free-text string, try to
    // extract the first integer ("5", "5 years", "5+ yrs" all match 5).
    if (filterMinExp) {
      const min = parseInt(filterMinExp, 10);
      const match = (h.experience || '').match(/\d+/);
      const years = match ? parseInt(match[0], 10) : 0;
      if (years < min) return false;
    }

    // Languages — helper must speak ALL selected languages (substring match,
    // case-insensitive). Helper's languages field is free text like
    // "English, Thai, Russian".
    if (filterLanguages.length > 0) {
      const langsLower = (h.languages || '').toLowerCase();
      for (const lang of filterLanguages) {
        if (!langsLower.includes(lang.toLowerCase())) return false;
      }
    }

      return true;
    });

    // Sort — operate on a copy so we don't mutate state
    const parseExp = (h) => {
      const m = (h.experience || '').match(/\d+/);
      return m ? parseInt(m[0], 10) : 0;
    };
    const parseAge = (h) => {
      const a = parseInt(h.age, 10);
      return Number.isNaN(a) ? Infinity : a;
    };
    const parseDate = (h) => new Date(h.createdAt || 0).getTime();
    // Helpers who never logged back in (lastActiveAt null) sort to the
    // very bottom of "active" — treated as epoch-0, not "just joined".
    const parseActive = (h) => new Date(h.lastActiveAt || 0).getTime();

    const sorted = [...filtered];
    switch (sortBy) {
      case 'experience':
        sorted.sort((a, b) => parseExp(b) - parseExp(a));
        break;
      case 'alphabetical':
        sorted.sort((a, b) => (a.firstName || '').localeCompare(b.firstName || ''));
        break;
      case 'youngest':
        sorted.sort((a, b) => parseAge(a) - parseAge(b));
        break;
      case 'oldest':
        sorted.sort((a, b) => parseAge(b) - parseAge(a));
        break;
      case 'newest':
        sorted.sort((a, b) => parseDate(b) - parseDate(a));
        break;
      case 'active':
      default:
        sorted.sort((a, b) => parseActive(b) - parseActive(a));
        break;
    }
    return sorted;
  }, [helpers, filterCity, filterCat, filterArea, filterAgeRange, filterMinExp, filterLanguages, sortBy]);

  function resetFilters() {
    setFilterCity('');
    setFilterCat('');
    setFilterArea('');
    setFilterAgeRange('');
    setFilterMinExp('');
    setFilterLanguages([]);
  }

  function toggleLanguage(lang) {
    setFilterLanguages(prev =>
      prev.includes(lang) ? prev.filter(l => l !== lang) : [...prev, lang]
    );
  }

  const activeFilterCount =
    (filterCity ? 1 : 0) + (filterCat ? 1 : 0) + (filterArea ? 1 : 0) +
    (filterAgeRange ? 1 : 0) + (filterMinExp ? 1 : 0) + filterLanguages.length;

  // Deep link from the match email: /employer-dashboard?message=TH-XXXXXX
  // opens the conversation with that helper straight away. Waits for the
  // helper list so the composer header has a real name, and strips the
  // parameter so a reload is not a second attempt.
  const deepLinkHandled = useRef(false);
  useEffect(() => {
    if (deepLinkHandled.current) return;
    if (!router.isReady || !profile || helpersLoading) return;
    const ref = router.query.message;
    if (!ref || typeof ref !== 'string') return;

    deepLinkHandled.current = true;
    router.replace('/employer-dashboard', undefined, { shallow: true });
    handleMessageHelper(ref);
    // handleMessageHelper is a stable function declaration in this component.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady, router.query.message, profile, helpersLoading]);

  // ── Start a conversation from a helper card ───────────────────────────
  async function handleMessageHelper(helperRef) {
    setErrorBanner('');
    setStartingConv(helperRef);
    try {
      const { conversation_id } = await startConversation(helperRef);

      // Try to find this conversation in the (filtered) list
      const data = await fetchConversations('employer');
      setConversations(data.conversations || []);
      if (data.accessStatus) setAccessStatus(data.accessStatus);
      const conv = (data.conversations || []).find(c => c.id === conversation_id);

      if (conv) {
        // Conversation has messages — open it normally
        setActiveTab('messages');
        await openConversation(conv);
      } else {
        // Conversation is empty (new or never used) — open directly
        const helper = helpers.find(h => h.ref === helperRef);
        const newConv = {
          id: conversation_id,
          created_at: new Date().toISOString(),
          last_message_at: new Date().toISOString(),
          unread_count: 0,
          last_message: null,
          counterparty: helper ? {
            ref: helper.ref,
            firstName: helper.firstName,
            lastName: helper.lastName,
            photo: helper.photo,
            category: helper.category,
            city: helper.city,
          } : { ref: helperRef, firstName: 'Helper', lastName: '', photo: null },
        };
        setActiveTab('messages');
        setSelectedConv(newConv);
        setMessages([]);
        setHasOlderMsgs(false);
        setMessagesLoading(false);
      }
    } catch (err) {
      if (err.code === 'email_not_verified') {
        setErrorBanner(t.msg_verify_required_body);
        setActiveTab('messages');
      } else if (err.code === 'phone_not_verified') {
        setErrorBanner(t.err_phone_required);
      } else if (err.code === 'helper_unavailable') {
        setErrorBanner(t.err_helper_unavailable);
      } else if (err.code === 'not_searching') {
        setErrorBanner(t.err_not_searching);
      } else if (err.code === 'outreach_limit_phone') {
        setErrorBanner(t.err_outreach_limit_phone);
      } else if (err.code === 'outreach_limit') {
        setErrorBanner(t.err_outreach_limit);
      } else {
        console.error('Start conversation error:', err);
        setErrorBanner(t.err_generic);
      }
    }
    setStartingConv(null);
  }

  // ── Open / send messages ──────────────────────────────────────────────
  async function openConversation(conv) {
    setSelectedConv(conv);
    setSendError('');
    setMessagesLoading(true);
    setMessages([]);
    setHasOlderMsgs(false);
    try {
      const res = await fetchMessages(conv.id, 1, 'employer');
      setMessages(res.messages || []);
      setHasOlderMsgs(!!res.hasMore);
      if (res.accessStatus) setAccessStatus(res.accessStatus);
      // Mark incoming messages as read
      if (conv.unread_count > 0) {
        markAsRead(conv.id, 'employer').catch(() => {});
        setConversations(prev =>
          prev.map(c => c.id === conv.id ? { ...c, unread_count: 0 } : c)
        );
      }
    } catch (err) {
      console.error('Load messages error:', err);
    }
    setMessagesLoading(false);
  }

  // One window further back, from the oldest message currently on screen.
  // Merged by id, not concatenated: the cursor is inclusive server-side, and
  // the 10s poll may have added something since the request went out.
  async function loadOlderMessages() {
    if (loadingOlderMsgs || !selectedConv) return;
    const oldest = messages[0];
    if (!oldest) return;
    setLoadingOlderMsgs(true);
    try {
      const res = await fetchOlderMessages(selectedConv.id, oldest.created_at, 'employer');
      setMessages(prev => {
        const byId = new Map(prev.map(m => [m.id, m]));
        for (const m of (res.messages || [])) if (!byId.has(m.id)) byId.set(m.id, m);
        return [...byId.values()].sort((a, b) =>
          new Date(a.created_at) - new Date(b.created_at)
        );
      });
      setHasOlderMsgs(!!res.hasMore);
      if (res.accessStatus) setAccessStatus(res.accessStatus);
    } catch (err) {
      // The button stays where it is so it can simply be pressed again.
      console.error('Load older messages error:', err);
    } finally {
      setLoadingOlderMsgs(false);
    }
  }

  async function handleSendMessage() {
    // Double-send protection. setSending state is async — two rapid
    // Enter presses can both see sending === false and both POST.
    // sendingRef updates synchronously and is the real gate.
    if (sendingRef.current) return;
    const content = msgInput.trim();
    if (!content || !selectedConv) return;
    sendingRef.current = true;
    setMsgInput('');
    setSending(true);
    setSendError('');
    try {
      const res = await sendMessage(selectedConv.id, content, 'employer');
      // Dedupe by ID: a slow send lets the 10s message poll fetch this
      // same row (already inserted server-side) before the POST resolves,
      // so it may already be in state. Without this guard it shows twice.
      setMessages(prev =>
        prev.some(m => m.id === res.message.id) ? prev : [...prev, res.message]
      );

      // If the conversation isn't in the sidebar yet (first message),
      // refresh the list so it appears
      const inList = conversations.some(c => c.id === selectedConv.id);
      if (!inList) {
        loadConversations({ silent: true });
      }
    } catch (err) {
      // Restore the message so the user doesn't lose what they typed.
      setMsgInput(content);
      if (err.code === 'message_too_long') {
        setSendError((t.err_too_long || 'Message is too long.').replace('{n}', err.max || 4000));
      } else if (err.code === 'email_not_verified') {
        setSendError(t.msg_verify_required_body);
      } else if (err.code === 'phone_not_verified') {
        setSendError(t.err_phone_required);
      } else if (err.code === 'id_photo_request') {
        setSendError(t.err_id_photo);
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
      } else {
        setSendError(t.err_generic);
      }
    }
    sendingRef.current = false;
    setSending(false);
  }

  // Drops a Jitsi Meet link into the chat. Jitsi's public instance needs
  // no account and no API key — either side just opens the link in their
  // browser. Entirely optional: this only sends a message the helper is
  // free to ignore, it never schedules or requires anything.
  async function handleRequestVideoCall() {
    if (sendingRef.current || !selectedConv) return;
    const roomId = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
    // meet.ffmuc.net instead of meet.jit.si: Jitsi's own public instance now
    // requires a logged-in moderator to start a room, so two anonymous users
    // wait forever. Freifunk München's instance allows anonymous rooms.
    const roomUrl = `https://meet.ffmuc.net/ThaiHelper-${roomId}`;
    const content =
      // "no app or account" would read as "no ThaiHelper account" inside a
      // ThaiHelper chat (confusing — you obviously need one to be reading
      // this). The reassurance is really about Jitsi itself: no separate
      // download, opens straight in the browser. Say that plainly instead.
      `📹 Video call invite\n\nTap the button below to join — it opens right in your browser, nothing to install.\n\n${roomUrl}`;

    sendingRef.current = true;
    setSending(true);
    try {
      const res = await sendMessage(selectedConv.id, content, 'employer');
      setMessages(prev =>
        prev.some(m => m.id === res.message.id) ? prev : [...prev, res.message]
      );
      const inList = conversations.some(c => c.id === selectedConv.id);
      if (!inList) loadConversations({ silent: true });
    } catch (err) {
      setErrorBanner(t.err_generic);
    }
    sendingRef.current = false;
    setSending(false);
  }

  async function handleResendVerify() {
    setResendingVerify(true);
    setResendVerifyResult(null);
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        credentials: 'include',
      });
      setResendVerifyResult(res.ok ? 'sent' : 'error');
    } catch {
      setResendVerifyResult('error');
    } finally {
      setResendingVerify(false);
    }
  }

  function handleUpgrade() {
    // Stripe integration not built yet — placeholder.
    alert(t.access_free_text);
  }

  // Delete a conversation and remove it from local state — only mutate
  // local state after the API call succeeds, so a failed request doesn't
  // make a still-existing conversation "disappear" only to reappear on
  // reload (would look like a ghost bug to the user).
  async function handleDeleteConversation(conversationId) {
    try {
      await deleteConversation(conversationId, 'employer');
      setConversations(prev => prev.filter(c => c.id !== conversationId));
      // If the deleted conversation was currently open, close it
      if (selectedConv?.id === conversationId) {
        setSelectedConv(null);
        setMessages([]);
      }
    } catch (err) {
      console.error('Delete conversation failed:', err);
      setErrorBanner(t.msg_delete_error || t.err_generic);
    }
  }

  async function handleArchiveConversation(conversationId, archived) {
    try {
      await archiveConversation(conversationId, archived, 'employer');
      setConversations(prev => prev.map(c => c.id === conversationId ? { ...c, archived } : c));
    } catch (err) {
      console.error('Archive conversation failed:', err);
      setErrorBanner(t.msg_archive_error);
    }
  }

  // Open the full helper profile modal from the conversation header.
  // We look the helper up in the already-loaded `helpers` state (from the
  // Browse tab) so there's no extra round-trip. Falls back to a lookup by
  // ref if needed.
  function handleViewHelperProfile(counterparty) {
    if (!counterparty?.ref) return;
    const helper = helpers.find(h => h.ref === counterparty.ref);
    if (helper) {
      setViewingHelper(helper);
    } else {
      // Helper not in current list (e.g. filtered out) — build a minimal
      // object from what the conversation counterparty gave us.
      setViewingHelper({
        ref: counterparty.ref,
        firstName: counterparty.firstName,
        lastName: counterparty.lastName,
        photo: counterparty.photo,
        category: counterparty.category,
        city: counterparty.city,
      });
    }
  }

  if (!authChecked) {
    return (
      <div style={{
        minHeight: '60vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#999',
      }}>
        {t.loading}
      </div>
    );
  }

  const employerHasAccess = accessStatus?.active === true;
  const totalUnread = conversations.reduce((n, c) => n + (c.unread_count || 0), 0);

  return (
    <>
      <Head>
        <title>{t.page_title}</title>
        <meta name="robots" content="noindex" />
      </Head>

      <div className={`min-h-screen bg-gray-50 ${lang === 'th' ? 'lang-th' : ''}`}>
        {/* ── NAV ───────────────────────────────────────── */}
        <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-200">
          <div className="max-w-6xl mx-auto px-3 md:px-6 py-3 flex items-center justify-between w-full">
            {/* Logo → also acts as "back to browse" */}
            <button
              onClick={() => { setActiveTab('browse'); setSelectedConv(null); }}
              className="text-lg sm:text-xl md:text-2xl font-bold font-headline text-navy flex-shrink-0"
            >
              Thai<span className="text-primary">Helper</span>
            </button>

            {/* Icon group — 5 tappable targets (browse, favorites, messages,
                language, avatar) squeezed into one row was overflowing on
                narrow phones (~375px viewports): buttons touched with no
                breathing room. Tightened gaps + padding below the sm
                breakpoint rather than dropping any of them. */}
            <div className="flex items-center gap-0.5 sm:gap-2 md:gap-3">
              {/* Browse Helpers button — easy way to search for new helpers */}
              <button
                onClick={() => { setActiveTab('browse'); setSelectedConv(null); }}
                className={`relative p-1.5 sm:p-2.5 rounded-lg transition-colors ${
                  activeTab === 'browse'
                    ? 'bg-[#006a62] text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
                title={t.tab_browse}
                aria-label={t.tab_browse}
              >
                <svg width="18" height="18" className="sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.35-4.35" />
                </svg>
              </button>

              {/* Favorites icon with count badge */}
              <button
                onClick={() => { setActiveTab('favorites'); setSelectedConv(null); }}
                className={`relative p-1.5 sm:p-2.5 rounded-lg transition-colors ${
                  activeTab === 'favorites'
                    ? 'bg-[#006a62] text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
                title={t.tab_favorites}
                aria-label={t.tab_favorites}
              >
                <svg width="18" height="18" className="sm:w-5 sm:h-5" viewBox="0 0 24 24" fill={activeTab === 'favorites' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
                {favorites.size > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#e11d48] text-white text-[10px] font-bold flex items-center justify-center">
                    {favorites.size > 9 ? '9+' : favorites.size}
                  </span>
                )}
              </button>

              {/* Messages icon with unread badge */}
              <button
                onClick={() => { setActiveTab('messages'); setSelectedConv(null); }}
                className={`relative p-1.5 sm:p-2.5 rounded-lg transition-colors ${
                  activeTab === 'messages'
                    ? 'bg-[#006a62] text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
                title={t.tab_messages}
                aria-label={t.tab_messages}
              >
                <svg width="18" height="18" className="sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                {totalUnread > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {totalUnread > 9 ? '9+' : totalUnread}
                  </span>
                )}
              </button>

              {/* Language toggle */}
              <LangSwitcher />

              {/* Profile avatar with dropdown menu (Dashboard / Profile / Settings / Logout) */}
              <EmployerProfileMenu
                profile={profile}
                lang={lang}
                current="dashboard"
              />
            </div>
          </div>
        </header>

        <main style={{ maxWidth: '1100px', margin: '0 auto', padding: '24px 16px 64px' }}>
          {/* Push notifications opt-in — shown at the very top whenever the
              user hasn't decided yet. Self-hides after grant or "Later". */}
          <PushNotificationBanner lang={lang} />

          {/* ── Hero card with greeting + status ──────── */}
          <EmployerHero
            t={t}
            firstName={profile?.first_name}
            employerRef={profile?.employer_ref}
            accessStatus={accessStatus}
            hasAccess={employerHasAccess}
            unreadCount={totalUnread}
            conversationCount={conversations.length}
            onUpgrade={handleUpgrade}
            onOpenMessages={() => { setActiveTab('messages'); setSelectedConv(null); }}
            isMobile={isMobile}
          />

          {/* ── Email verification warning ──────────────── */}
          {profile && profile.email_verified === false && (
            <div style={{
              display: 'flex', gap: '12px', alignItems: 'center',
              background: '#fef3c7', border: '1px solid #f59e0b',
              borderRadius: '12px', padding: '14px 18px',
              marginBottom: '16px', flexWrap: 'wrap',
            }}>
              <span style={{ fontSize: '22px' }}>✉️</span>
              <p style={{ flex: 1, margin: 0, fontSize: '14px', color: '#92400e', lineHeight: 1.5 }}>
                {t.verify_banner || 'Please check your email and click the verification link to activate your account.'}
              </p>
            </div>
          )}

          {/* Hiring status and phone verification now live on the profile
              page. Both are set-once settings that were taking up the top of
              the dashboard on every single visit. What stays here is a one-
              line warning for the two states that make this family invisible
              to helpers — too costly to forget about silently. */}
          {profile?.search_status && profile.search_status !== 'searching' && (
            <a
              href="/employer-profile#status"
              style={{
                display: 'flex', gap: '8px', alignItems: 'baseline', flexWrap: 'wrap',
                background: '#FDF6EC', border: '1px solid #F0D9B5', borderRadius: '12px',
                padding: '10px 14px', marginBottom: '16px', textDecoration: 'none',
                fontSize: '13px', lineHeight: 1.5,
              }}
            >
              <strong style={{ color: '#A6612A', fontWeight: 700 }}>
                {SEARCH_STATUS_LABELS[profile.search_status]?.[lang === 'th' ? 'th' : 'en']}
              </strong>
              <span style={{ color: '#6B8999' }}>
                {t[`status_hint_${profile.search_status}`]}
              </span>
            </a>
          )}

          {/* A post with ticked categories and no text tells a helper
              nothing: not the hours, not the children's ages, not how big
              the dogs are. Registration has required a description per
              category since 2026-10-02, but 63 profiles predate that rule
              and nothing ever told them. One line, linking straight to the
              boxes — the same shape as the hiring-status warning above,
              because it is the same kind of problem: invisible to the
              family, expensive for the helper reading the post. */}
          {jobTextMissing && (
            <a
              href="/employer-profile#job"
              style={{
                display: 'flex', gap: '8px', alignItems: 'baseline', flexWrap: 'wrap',
                background: '#FDF6EC', border: '1px solid #F0D9B5', borderRadius: '12px',
                padding: '10px 14px', marginBottom: '16px', textDecoration: 'none',
                fontSize: '13px', lineHeight: 1.5,
              }}
            >
              <strong style={{ color: '#A6612A', fontWeight: 700 }}>
                {t.job_missing_title}
              </strong>
              <span style={{ color: '#6B8999' }}>
                {t.job_missing_hint}
              </span>
            </a>
          )}

          {/* ── Error banner ───────────────────────────── */}
          {errorBanner && (
            <div style={{
              background: '#fee2e2', border: '1px solid #fecaca',
              color: '#991b1b', padding: '12px 16px',
              borderRadius: '10px', marginBottom: '16px',
              fontSize: '14px',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <span>{errorBanner}</span>
              <button
                onClick={() => setErrorBanner('')}
                style={{
                  background: 'none', border: 'none', color: '#991b1b',
                  cursor: 'pointer', fontSize: '18px', padding: 0,
                }}
              >×</button>
            </div>
          )}

          {/* ── Section title ──────────────────────────── */}
          <h2 style={{
            fontSize: '18px', fontWeight: 700, color: '#1a1a1a',
            margin: '20px 0 16px',
            display: 'flex', alignItems: 'center',
            justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap',
          }}>
            <span>
              {activeTab === 'browse' ? t.tab_browse
                : activeTab === 'favorites' ? t.tab_favorites
                : t.tab_messages}
            </span>
            {/* Quick jump back to Browse when the user is deep in
                Messages / Favorites. Without this they had to find the
                tab strip again at the top of the screen — frequent
                friction point flagged by Jelena on 2026-06-09. */}
            {activeTab !== 'browse' && (
              <button
                type="button"
                onClick={() => { setActiveTab('browse'); setSelectedConv(null); }}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '6px',
                  padding: '8px 14px', borderRadius: '999px',
                  border: '1px solid #006a62',
                  background: 'white', color: '#006a62',
                  fontSize: '13px', fontWeight: 700,
                  cursor: 'pointer', font: 'inherit',
                  transition: 'background 0.15s, transform 0.15s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#e6f5f3';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'white';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <span aria-hidden>←</span> {t.tab_browse}
              </button>
            )}
          </h2>

          {/* ── Browse view ────────────────────────────── */}
          {activeTab === 'browse' && (
            <BrowseTab
              t={t}
              loading={helpersLoading}
              helpers={filteredHelpers}
              totalCount={filteredHelpers.length}
              filterCity={filterCity}
              setFilterCity={setFilterCity}
              filterCat={filterCat}
              setFilterCat={setFilterCat}
              filterArea={filterArea}
              setFilterArea={setFilterArea}
              filterAgeRange={filterAgeRange}
              setFilterAgeRange={setFilterAgeRange}
              filterMinExp={filterMinExp}
              setFilterMinExp={setFilterMinExp}
              filterLanguages={filterLanguages}
              toggleLanguage={toggleLanguage}
              sortBy={sortBy}
              setSortBy={setSortBy}
              activeFilterCount={activeFilterCount}
              onResetFilters={resetFilters}
              onMessageHelper={handleMessageHelper}
              startingConv={startingConv}
              mobileFiltersOpen={mobileFiltersOpen}
              setMobileFiltersOpen={setMobileFiltersOpen}
              favorites={favorites}
              onToggleFavorite={toggleFavorite}
              onViewProfile={setViewingHelper}
            />
          )}

          {/* ── Favorites view ─────────────────────────── */}
          {activeTab === 'favorites' && (
            <FavoritesTab
              t={t}
              helpers={helpers.filter(h => favorites.has(h.ref))}
              loading={helpersLoading}
              favorites={favorites}
              onToggleFavorite={toggleFavorite}
              onMessageHelper={handleMessageHelper}
              startingConv={startingConv}
              onViewProfile={setViewingHelper}
            />
          )}

          {/* ── Messages tab ───────────────────────────── */}
          {activeTab === 'messages' && (
            <>
              {!selectedConv ? (
                convsLoading ? (
                  <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
                    {t.loading}
                  </div>
                ) : (
                  <ConversationList
                    conversations={conversations}
                    onSelect={openConversation}
                    onDelete={handleDeleteConversation}
                    onArchive={handleArchiveConversation}
                    lang={lang}
                    t={t}
                  />
                )
              ) : (
                <ConversationDetail
                  conversation={selectedConv}
                  messages={messages}
                  currentRole="employer"
                  canSend={employerHasAccess}
                  verifyRequired={!!profile && profile.email_verified === false}
                  onResendVerify={handleResendVerify}
                  resendingVerify={resendingVerify}
                  resendVerifyResult={resendVerifyResult}
                  loading={messagesLoading}
                  hasOlder={hasOlderMsgs}
                  loadingOlder={loadingOlderMsgs}
                  onLoadOlder={loadOlderMessages}
                  msgInput={msgInput}
                  setMsgInput={setMsgInput}
                  onSend={handleSendMessage}
                  sending={sending}
                  onBack={() => { setSelectedConv(null); setMessages([]); setHasOlderMsgs(false); setSendError(''); }}
                  sendError={sendError}
                  onDismissSendError={() => setSendError('')}
                  onUpgrade={handleUpgrade}
                  onViewProfile={handleViewHelperProfile}
                  onRequestVideoCall={handleRequestVideoCall}
                  lang={lang}
                  t={t}
                />
              )}
            </>
          )}
        </main>

        {/* Helper profile modal (opened from conversation header) */}
        {viewingHelper && (
          <HelperProfileModal
            helper={viewingHelper}
            onClose={() => setViewingHelper(null)}
            t={t}
            lang={lang}
          />
        )}
      </div>
    </>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────

// Time-aware greeting (SSR-safe: defaults to morning, updates on client)
function getGreeting(t) {
  if (typeof window === 'undefined') return t.hi_morning;
  const h = new Date().getHours();
  if (h < 12) return t.hi_morning;
  if (h < 18) return t.hi_afternoon;
  return t.hi_evening;
}

function EmployerHero({ t, firstName, employerRef, accessStatus, hasAccess, unreadCount, conversationCount, onUpgrade, onOpenMessages, isMobile }) {
  const tier = accessStatus?.tier || 'free';
  const days = accessStatus?.daysRemaining;

  const statusLabel =
    tier === 'promo' ? t.hero_status_promo :
    tier === 'paid'  ? t.hero_status_paid  :
                       t.hero_status_free;

  const subtitle =
    !accessStatus ? '' :
    tier === 'promo' ? t.hero_subtitle_promo.replace('{n}', days) :
    tier === 'paid'  ? t.hero_subtitle_paid.replace('{n}', days)  :
                       t.hero_subtitle_free;

  const dotColor = hasAccess ? '#7dffb0' : '#fbbf24';

  return (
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

      <div style={{ position: 'relative', display: 'flex', alignItems: isMobile ? 'flex-start' : 'center', justifyContent: 'space-between', gap: isMobile ? '16px' : '24px', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: isMobile ? 0 : '260px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '5px 12px', borderRadius: '999px', background: 'rgba(255,255,255,0.18)', backdropFilter: 'blur(8px)', fontSize: '11px', fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', marginBottom: '12px' }}>
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: dotColor, boxShadow: `0 0 0 3px ${dotColor}33` }} />
            {statusLabel}{employerRef ? ` · ${employerRef}` : ''}
          </div>
          <h1 style={{ fontSize: isMobile ? '24px' : '30px', fontWeight: 800, margin: '0 0 8px', lineHeight: 1.15, letterSpacing: '-0.5px' }}>
            {getGreeting(t)}, {firstName || 'there'} 👋
          </h1>
          {subtitle && (
            <p style={{ fontSize: isMobile ? '14px' : '15px', margin: 0, opacity: 0.92, lineHeight: 1.5, maxWidth: '500px' }}>
              {subtitle}
            </p>
          )}
        </div>

        {/* Right side mini-stat — shows unread incoming messages only.
            Using total conversations here was misleading: an employer who
            had just sent a first outreach saw "1 MESSAGES" and thought a
            helper had replied. The tile now only increments when the
            counterparty writes in, matching standard inbox semantics. */}
        <div style={{ display: 'flex', gap: '12px', flexShrink: 0 }}>
          <HeroStat
            value={unreadCount || 0}
            label={t.hero_unread}
            accent={unreadCount > 0}
            onClick={onOpenMessages}
            compact={isMobile}
          />
        </div>
      </div>
    </div>
  );
}

function HeroStat({ value, label, accent, onClick, compact }) {
  const clickable = typeof onClick === 'function';
  const Tag = clickable ? 'button' : 'div';
  return (
    <Tag
      onClick={clickable ? onClick : undefined}
      aria-label={clickable ? `${label} — open messages` : undefined}
      style={{
        minWidth: compact ? '72px' : '88px',
        padding: compact ? '10px 12px' : '14px 16px',
        borderRadius: '14px',
        background: accent ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.15)',
        backdropFilter: 'blur(8px)',
        border: accent ? 'none' : '1px solid rgba(255,255,255,0.2)',
        textAlign: 'center',
        color: accent ? '#dc2626' : 'white',
        cursor: clickable ? 'pointer' : 'default',
        transition: 'transform 0.15s, background 0.15s',
        font: 'inherit',
      }}
      onMouseEnter={clickable ? (e) => {
        e.currentTarget.style.transform = 'translateY(-2px)';
        e.currentTarget.style.background = accent ? 'rgba(255,255,255,1)' : 'rgba(255,255,255,0.25)';
      } : undefined}
      onMouseLeave={clickable ? (e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.background = accent ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.15)';
      } : undefined}
    >
      <div style={{ fontSize: compact ? '20px' : '24px', fontWeight: 800, lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: compact ? '10px' : '11px', fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', marginTop: '4px', opacity: accent ? 0.9 : 0.85 }}>{label}</div>
    </Tag>
  );
}

// Language filter chips — substring-matched against the helper's
// free-text `languages` field (e.g. "English, Thai, Russian").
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
  { value: 'russian',    label: 'Русский',     flag: '🇷🇺' },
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

function BrowseTab({
  t, loading, helpers, totalCount,
  filterCity, setFilterCity, filterCat, setFilterCat,
  filterArea, setFilterArea,
  filterAgeRange, setFilterAgeRange,
  filterMinExp, setFilterMinExp,
  filterLanguages, toggleLanguage,
  sortBy, setSortBy,
  activeFilterCount, onResetFilters,
  onMessageHelper, startingConv,
  mobileFiltersOpen, setMobileFiltersOpen,
  favorites, onToggleFavorite,
  onViewProfile,
}) {
  const sidebar = (
    <FilterSidebar
      t={t}
      filterCity={filterCity}
      setFilterCity={setFilterCity}
      filterCat={filterCat}
      setFilterCat={setFilterCat}
      filterArea={filterArea}
      setFilterArea={setFilterArea}
      filterAgeRange={filterAgeRange}
      setFilterAgeRange={setFilterAgeRange}
      filterMinExp={filterMinExp}
      setFilterMinExp={setFilterMinExp}
      filterLanguages={filterLanguages}
      toggleLanguage={toggleLanguage}
      activeFilterCount={activeFilterCount}
      onResetFilters={onResetFilters}
    />
  );

  return (
    <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
      {/* Desktop sidebar — sticky so it stays visible while scrolling cards */}
      <aside
        className="browse-sidebar-desktop"
        style={{
          width: '280px',
          flexShrink: 0,
          position: 'sticky',
          top: '80px',
        }}
      >
        {sidebar}
      </aside>

      {/* Main results */}
      <div style={{ flex: 1, minWidth: 0 }}>
        {/* Mobile filter button + results count + sort */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          gap: '12px', marginBottom: '14px', flexWrap: 'wrap',
        }}>
          <div style={{ fontSize: '14px', color: '#666' }}>
            <strong style={{ color: '#1a1a1a', fontSize: '15px' }}>{totalCount}</strong>{' '}
            {t.results}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* Sort dropdown */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h18M7 12h10M11 18h2" />
              </svg>
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value)}
                aria-label={t.sort_label || 'Sort by'}
                style={{
                  padding: '7px 10px 7px 10px',
                  borderRadius: '8px',
                  border: '1px solid #e5e7eb',
                  background: 'white',
                  fontSize: '13px',
                  color: '#374151',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <option value="active">{t.sort_active || 'Recently active'}</option>
                <option value="newest">{t.sort_newest || 'Newest'}</option>
                <option value="experience">{t.sort_experience || 'Most experience'}</option>
                <option value="alphabetical">{t.sort_alphabetical || 'A–Z'}</option>
                <option value="youngest">{t.sort_youngest || 'Youngest first'}</option>
                <option value="oldest">{t.sort_oldest || 'Oldest first'}</option>
              </select>
            </div>

          <button
            className="browse-sidebar-mobile-btn"
            onClick={() => setMobileFiltersOpen(true)}
            style={{
              display: 'none', // shown via CSS below on small screens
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
            {t.filter_show_filters || 'Filters'}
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

        {/* Grid */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
            {t.loading}
          </div>
        ) : helpers.length === 0 ? (
          <div style={{
            background: 'white', borderRadius: '16px',
            padding: '48px 32px', border: '1px solid #e5e7eb',
            textAlign: 'center',
          }}>
            <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>
              {t.no_helpers}
            </h3>
            <p style={{ fontSize: '15px', color: '#666' }}>{t.no_helpers_sub}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {helpers.map(h => {
              const isStarting = startingConv === h.ref;
              return (
                <HelperCard
                  key={h.ref}
                  helper={{ ...h, categoryLabel: categoryWithEmoji(h.category) }}
                  t={{ card_exp: t.card_yrs, card_verified: 'Verified', fav_add: t.fav_add, fav_remove: t.fav_remove }}
                  isFavorite={favorites?.has(h.ref)}
                  onToggleFavorite={onToggleFavorite}
                  onViewProfile={onViewProfile}
                  ctaSlot={
                    <button
                      onClick={(e) => { e.stopPropagation(); onMessageHelper(h.ref); }}
                      disabled={isStarting}
                      className="w-full px-5 py-2.5 rounded-lg bg-[#006a62] text-white text-sm font-bold hover:bg-[#004d47] transition-colors disabled:opacity-60 disabled:cursor-wait"
                    >
                      💬 {isStarting ? t.card_messaging : t.card_message}
                    </button>
                  }
                />
              );
            })}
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
                {t.filter_title || 'Filters'}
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
            {sidebar}
            <button
              onClick={() => setMobileFiltersOpen(false)}
              style={{
                width: '100%', marginTop: '16px',
                padding: '13px 20px', borderRadius: '12px', border: 'none',
                background: '#006a62', color: 'white',
                fontSize: '15px', fontWeight: 700, cursor: 'pointer',
              }}
            >
              {t.filter_show_results?.replace('{n}', totalCount) || `Show ${totalCount} results`}
            </button>
          </div>
        </div>
      )}

      {/* Responsive toggle: hide sidebar on small screens, show mobile button */}
      <style jsx>{`
        @media (max-width: 900px) {
          :global(.browse-sidebar-desktop) { display: none !important; }
          :global(.browse-sidebar-mobile-btn) { display: inline-flex !important; }
        }
      `}</style>
    </div>
  );
}

// ─── Filter sidebar ─────────────────────────────────────────────────────
function FilterSidebar({
  t,
  filterCity, setFilterCity,
  filterCat, setFilterCat,
  filterArea, setFilterArea,
  filterAgeRange, setFilterAgeRange,
  filterMinExp, setFilterMinExp,
  filterLanguages, toggleLanguage,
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
            {t.filter_title || 'Filters'}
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
      <FilterGroup label={t.filter_cat_label || 'Category'}>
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
      </FilterGroup>

      {/* City */}
      <FilterGroup label={t.filter_city_label || 'City'}>
        <select
          value={filterCity}
          onChange={e => setFilterCity(e.target.value)}
          style={filterSelectStyle}
        >
          <option value="">{t.filter_city}</option>
          {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </FilterGroup>

      {/* Area */}
      <FilterGroup label={t.filter_area_label || 'Area'}>
        <AreaFilter
          city={filterCity}
          value={filterArea}
          onChange={setFilterArea}
          placeholder={t.filter_area_ph}
          selectStyle={filterSelectStyle}
          inputStyle={filterInputStyle}
        />
      </FilterGroup>

      {/* Age range */}
      <FilterGroup label={t.filter_age_label || 'Age'}>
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
      <FilterGroup label={t.filter_exp_label || 'Experience (years)'}>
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
      <FilterGroup label={t.filter_lang_label || 'Languages'}>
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
    </div>
  );
}

function FilterGroup({ label, children }) {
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

// ─── FavoritesTab ────────────────────────────────────────────────────────
// Shows only the helpers the employer has favorited. Same card layout and
// "Message" CTA as BrowseTab, plus the heart is always filled here.
function FavoritesTab({ t, helpers, loading, favorites, onToggleFavorite, onMessageHelper, startingConv, onViewProfile }) {
  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
        {t.loading}
      </div>
    );
  }
  if (helpers.length === 0) {
    return (
      <div style={{
        background: 'white', borderRadius: '16px',
        padding: '48px 32px', border: '1px solid #e5e7eb',
        textAlign: 'center',
      }}>
        <div style={{ fontSize: '44px', marginBottom: '12px', color: '#e11d48' }}>♡</div>
        <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>
          {t.fav_empty_title}
        </h3>
        <p style={{ fontSize: '15px', color: '#666' }}>{t.fav_empty_sub}</p>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      {helpers.map(h => {
        const isStarting = startingConv === h.ref;
        return (
          <HelperCard
            key={h.ref}
            helper={{ ...h, categoryLabel: categoryWithEmoji(h.category) }}
            t={{ card_exp: t.card_yrs, card_verified: 'Verified', fav_add: t.fav_add, fav_remove: t.fav_remove }}
            isFavorite={favorites?.has(h.ref)}
            onToggleFavorite={onToggleFavorite}
            onViewProfile={onViewProfile}
            ctaSlot={
              <button
                onClick={(e) => { e.stopPropagation(); onMessageHelper(h.ref); }}
                disabled={isStarting}
                className="w-full px-5 py-2.5 rounded-lg bg-[#006a62] text-white text-sm font-bold hover:bg-[#004d47] transition-colors disabled:opacity-60 disabled:cursor-wait"
              >
                💬 {isStarting ? t.card_messaging : t.card_message}
              </button>
            }
          />
        );
      })}
    </div>
  );
}
