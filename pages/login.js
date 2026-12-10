import { useState, useEffect, useCallback } from 'react';
import { PHONE_COUNTRY_CODES } from '@/lib/constants/phone-countries';
import Head from 'next/head';
import Link from 'next/link';
import BrandWordmark from '@/components/BrandWordmark';
import { useRouter } from 'next/router';
import { login } from '@/lib/api/auth-client';
import { fetchProfile as fetchProfileApi } from '@/lib/api/helpers';
import Turnstile from '@/components/Turnstile';
import {
  employerLogin,
  fetchEmployerProfile,
} from '@/lib/api/employer-auth-client';
import LangSwitcher from '@/components/LangSwitcher';
import { useLang } from '@/pages/_app';
import { MobileMenu } from '@/components/MobileMenu';

const T = {
  en: {
    page_title: 'Log In – ThaiHelper',
    h1: 'Welcome Back',
    sub: 'Log in to your ThaiHelper account.',
    email_label: 'Email Address',
    email_ph: 'The email you registered with',
    ref_label: 'Reference Number',
    ref_ph: 'e.g. TH-A1B2C3 or EMP-A1B2C3',
    ref_hint: 'Your reference number was included in your registration email. Helpers start with TH-, employers with EMP-.',
    submit: 'Login',
    submitting: 'Logging in...',
    error_invalid: "We couldn't find an account with this email and reference number. Please check and try again.",
    error_rate: 'Too many login attempts. Please wait a few minutes and try again.',
    error_unverified: "Please verify your email first — we've just sent you a fresh verification link. Click it, then log in again.",
    error_suspended: 'This account has been suspended. If you believe this is a mistake, please contact support@thaihelper.app.',
    error_generic: 'Something went wrong. Please try again.',
    no_account: "Don't have an account yet?",
    register_helper: 'Register as a Helper',
    register_employer: 'Register as an Employer',
    forgot_ref: 'Forgot your reference number?',
    forgot_hint: 'Check your registration confirmation email or contact us at support@thaihelper.app',
    forgot_email_label: 'Your Email Address',
    forgot_email_ph: 'Enter the email you registered with',
    forgot_submit: 'Send Reference Number',
    forgot_submitting: 'Sending...',
    forgot_sent: 'If an account exists with this email, we have sent the reference number. Please check your inbox.',
    forgot_not_found: 'No account found with this email address.',
    forgot_error: 'Something went wrong. Please try again.',
    forgot_back: 'Back to login',
    // Magic-link login
    magic_email_label: 'Email address',
    magic_email_ph: 'you@example.com',
    magic_submit: 'Send login link',
    magic_submitting: 'Sending...',
    magic_sent_title: 'Check your email',
    magic_sent_body: "If an account exists with this email, you'll get a login link in a moment. The link is valid for 15 minutes.",
    magic_sent_resend: 'Send another link',
    magic_helper_text: "We'll email you a one-tap login link — no password or reference number needed.",
    magic_switch_to_ref: 'Or log in with your reference number',
    magic_back_to_magic: 'Use email login link instead',
    url_error_invalid: 'That login link is not valid. Please request a new one.',
    url_error_expired: 'That login link has expired or was already used. Please request a new one below.',
    url_error_unavailable: 'Your account is not available. Please contact support@thaihelper.app',
    phone_switch: 'Use your phone number instead of email',
    phone_h: 'Log in with your phone number',
    phone_sub: 'This must be a number already verified on your account.',
    phone_country: 'Country',
    phone_label: 'Phone number',
    phone_ph: '08X XXX XXXX',
    phone_send: 'Send code',
    phone_sending: 'Sending…',
    phone_code_label: 'Enter the code you received by SMS',
    phone_code_ph: '6 digits',
    phone_verify: 'Log in',
    phone_verifying: 'Logging in…',
    phone_resend: 'Send a new code',
    phone_back: 'Log in with email instead',
    phone_err_none: 'No account found with this number. Please check it, or log in with your email.',
    phone_err_wrong: 'That code is not right. Please try again.',
    phone_err_invalid: 'That does not look like a phone number.',
    phone_err_rate: 'Too many codes requested. Please wait a little and try again.',
    phone_err_suspended: 'This account is not available. Please contact support@thaihelper.app',
    phone_err_generic: 'Something went wrong. Please try again.',
  },
  th: {
    phone_switch: 'ใช้เบอร์โทรศัพท์แทนอีเมล',
    phone_h: 'เข้าสู่ระบบด้วยเบอร์โทรศัพท์',
    phone_sub: 'เบอร์นี้ต้องเป็นเบอร์ที่ยืนยันไว้ในบัญชีของคุณแล้ว',
    phone_country: 'ประเทศ',
    phone_label: 'เบอร์โทรศัพท์',
    phone_ph: '08X XXX XXXX',
    phone_send: 'ส่งรหัส',
    phone_sending: 'กำลังส่ง…',
    phone_code_label: 'กรอกรหัสที่ได้รับทาง SMS',
    phone_code_ph: '6 หลัก',
    phone_verify: 'เข้าสู่ระบบ',
    phone_verifying: 'กำลังเข้าสู่ระบบ…',
    phone_resend: 'ส่งรหัสใหม่อีกครั้ง',
    phone_back: 'เข้าสู่ระบบด้วยอีเมลแทน',
    phone_err_none: 'ไม่พบบัญชีที่ใช้เบอร์นี้ กรุณาตรวจสอบอีกครั้ง หรือเข้าสู่ระบบด้วยอีเมล',
    phone_err_wrong: 'รหัสไม่ถูกต้อง กรุณาลองใหม่',
    phone_err_invalid: 'รูปแบบเบอร์โทรศัพท์ไม่ถูกต้อง',
    phone_err_rate: 'ขอรหัสบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่',
    phone_err_suspended: 'บัญชีนี้ใช้งานไม่ได้ กรุณาติดต่อ support@thaihelper.app',
    phone_err_generic: 'เกิดข้อผิดพลาด กรุณาลองใหม่',
    page_title: 'เข้าสู่ระบบ – ThaiHelper',
    h1: 'ยินดีต้อนรับกลับ',
    sub: 'เข้าสู่ระบบบัญชี ThaiHelper ของคุณ',
    email_label: 'อีเมล',
    email_ph: 'อีเมลที่คุณใช้ลงทะเบียน',
    ref_label: 'หมายเลขอ้างอิง',
    ref_ph: 'เช่น TH-A1B2C3 หรือ EMP-A1B2C3',
    ref_hint: 'หมายเลขอ้างอิงอยู่ในอีเมลลงทะเบียนของคุณ ผู้ช่วยขึ้นต้นด้วย TH- นายจ้างขึ้นต้นด้วย EMP-',
    submit: 'เข้าสู่ระบบ',
    submitting: 'กำลังเข้าสู่ระบบ...',
    error_invalid: 'ไม่พบบัญชีที่ตรงกับอีเมลและหมายเลขอ้างอิงนี้ กรุณาตรวจสอบอีกครั้ง',
    error_rate: 'ลองเข้าสู่ระบบหลายครั้งเกินไป กรุณารอสักครู่แล้วลองใหม่',
    error_unverified: 'กรุณายืนยันอีเมลก่อน — เราเพิ่งส่งลิงก์ยืนยันใหม่ให้คุณแล้ว คลิกลิงก์ในอีเมลแล้วเข้าสู่ระบบอีกครั้ง',
    error_suspended: 'บัญชีนี้ถูกระงับการใช้งาน หากคุณคิดว่าเป็นความผิดพลาด กรุณาติดต่อ support@thaihelper.app',
    error_generic: 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง',
    no_account: 'ยังไม่มีบัญชี?',
    register_helper: 'ลงทะเบียนเป็นผู้ช่วย',
    register_employer: 'ลงทะเบียนเป็นนายจ้าง',
    forgot_ref: 'ลืมหมายเลขอ้างอิง?',
    forgot_hint: 'ตรวจสอบอีเมลยืนยันการลงทะเบียนหรือติดต่อเราที่ support@thaihelper.app',
    forgot_email_label: 'อีเมลของคุณ',
    forgot_email_ph: 'ใส่อีเมลที่คุณใช้ลงทะเบียน',
    forgot_submit: 'ส่งหมายเลขอ้างอิง',
    forgot_submitting: 'กำลังส่ง...',
    forgot_sent: 'หากมีบัญชีที่ใช้อีเมลนี้ เราได้ส่งหมายเลขอ้างอิงแล้ว กรุณาตรวจสอบกล่องจดหมาย',
    forgot_not_found: 'ไม่พบบัญชีที่ใช้อีเมลนี้',
    forgot_error: 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง',
    forgot_back: 'กลับไปหน้าเข้าสู่ระบบ',
    // Magic-link login
    magic_email_label: 'อีเมล',
    magic_email_ph: 'you@example.com',
    magic_submit: 'ส่งลิงก์เข้าสู่ระบบ',
    magic_submitting: 'กำลังส่ง...',
    magic_sent_title: 'ตรวจสอบอีเมลของคุณ',
    magic_sent_body: 'หากมีบัญชีที่ใช้อีเมลนี้ คุณจะได้รับลิงก์เข้าสู่ระบบในอีกสักครู่ ลิงก์ใช้ได้ 15 นาที',
    magic_sent_resend: 'ส่งลิงก์อีกครั้ง',
    magic_helper_text: 'เราจะส่งลิงก์เข้าสู่ระบบให้คุณทางอีเมล ไม่ต้องใช้รหัสผ่านหรือหมายเลขอ้างอิง',
    magic_switch_to_ref: 'หรือเข้าสู่ระบบด้วยหมายเลขอ้างอิง',
    magic_back_to_magic: 'ใช้ลิงก์เข้าสู่ระบบทางอีเมลแทน',
    url_error_invalid: 'ลิงก์นี้ไม่ถูกต้อง กรุณาขอลิงก์ใหม่',
    url_error_expired: 'ลิงก์นี้หมดอายุหรือถูกใช้ไปแล้ว กรุณาขอลิงก์ใหม่ด้านล่าง',
    url_error_unavailable: 'บัญชีของคุณไม่พร้อมใช้งาน กรุณาติดต่อ support@thaihelper.app',
  },
  my: {
    page_title: "အကောင့်ဝင်ပါ – ThaiHelper",
    h1: "ကြိုဆိုပါတယ်",
    sub: "သင့်ရဲ့ ThaiHelper အကောင့်ထဲကို ဝင်ပါ။",
    email_label: "အီးမေးလ်လိပ်စာ",
    email_ph: "သင်မှတ်ပုံတင်ထားသော အီးမေးလ်",
    ref_label: "ကိုးကားနံပါတ်",
    ref_ph: "ဥပမာ- TH-A1B2C3 သို့မဟုတ် EMP-A1B2C3",
    ref_hint: "သင့်ရဲ့ မှတ်ပုံတင်အီးမေးလ်မှာ သင့်ရဲ့ ရည်ညွှန်းနံပါတ်ကို ထည့်သွင်းထားပါတယ်။ အကူအညီပေးသူတွေက TH- နဲ့စပြီး၊ EMP- ရှိတဲ့ အလုပ်ရှင်တွေက စပါတယ်။",
    submit: "လော့ဂ်အင်",
    submitting: "အကောင့်ဝင်နေသည်...",
    error_invalid: "ဤအီးမေးလ်နှင့် ရည်ညွှန်းနံပါတ်ပါသော အကောင့်ကို ကျွန်ုပ်တို့ ရှာမတွေ့ပါ။ စစ်ဆေးပြီး ထပ်မံကြိုးစားပါ။",
    error_rate: "အကောင့်ဝင်ရန် ကြိုးစားမှု များလွန်းပါသည်။ မိနစ်အနည်းငယ်စောင့်ပြီး ထပ်မံကြိုးစားပါ။",
    error_unverified: "သင့်အီးမေးလ်ကို ဦးစွာအတည်ပြုပါ — ကျွန်ုပ်တို့သည် အတည်ပြုလင့်ခ်အသစ်တစ်ခုကို သင့်ထံပေးပို့လိုက်ပါပြီ။ ၎င်းကိုနှိပ်ပြီးနောက် ပြန်လည်ဝင်ရောက်ပါ။",
    error_suspended: "ဤအကောင့်ကို ဆိုင်းငံ့ထားပါသည်။ ၎င်းသည် အမှားအယွင်းတစ်ခုဟု သင်ယုံကြည်ပါက support@thaihelper.app သို့ ဆက်သွယ်ပါ။",
    error_generic: "တစ်စုံတစ်ခု မှားယွင်းနေပါသည်။ ထပ်ကြိုးစားပါ။",
    no_account: "အကောင့်မရှိသေးဘူးလား။",
    register_helper: "အကူအညီပေးသူအဖြစ် မှတ်ပုံတင်ပါ",
    register_employer: "အလုပ်ရှင်အဖြစ် မှတ်ပုံတင်ပါ",
    forgot_ref: "သင့်ရဲ့ ရည်ညွှန်းနံပါတ်ကို မေ့နေပါသလား။",
    forgot_hint: "သင့်မှတ်ပုံတင်ခြင်းအတည်ပြုချက်အီးမေးလ်ကိုစစ်ဆေးပါ သို့မဟုတ် support@thaihelper.app တွင် ကျွန်ုပ်တို့ထံဆက်သွယ်ပါ။",
    forgot_email_label: "သင့်အီးမေးလ်လိပ်စာ",
    forgot_email_ph: "သင်မှတ်ပုံတင်ထားသော အီးမေးလ်ကို ရိုက်ထည့်ပါ",
    forgot_submit: "ရည်ညွှန်းနံပါတ်ပေးပို့ပါ",
    forgot_submitting: "ပို့နေသည်...",
    forgot_sent: "ဤအီးမေးလ်ဖြင့် အကောင့်တစ်ခုရှိနေပါက၊ ရည်ညွှန်းနံပါတ်ကို ကျွန်ုပ်တို့ပေးပို့ပြီးပါပြီ။ သင့်ဝင်စာပုံးကို စစ်ဆေးပါ။",
    forgot_not_found: "ဤအီးမေးလ်လိပ်စာဖြင့် အကောင့်မတွေ့ပါ။",
    forgot_error: "တစ်စုံတစ်ခု မှားယွင်းနေပါသည်။ ထပ်ကြိုးစားပါ။",
    forgot_back: "အကောင့်ဝင်ရန် ပြန်သွားပါ",
    // Magic-link login
    magic_email_label: "အီးမေးလ်လိပ်စာ",
    magic_email_ph: 'you@example.com',
    magic_submit: "အကောင့်ဝင်ရန်လင့်ခ်ပို့ပါ",
    magic_submitting: "ပို့နေသည်...",
    magic_sent_title: "သင့်အီးမေးလ်ကို စစ်ဆေးပါ",
    magic_sent_body: "ဤအီးမေးလ်ဖြင့် အကောင့်တစ်ခုရှိပါက ခဏအတွင်း ဝင်ရောက်ရန်လင့်ခ်တစ်ခု ရရှိပါမည်။ လင့်ခ်သည် မိနစ် ၁၅ အတွင်းသာ အကျုံးဝင်ပါသည်။",
    magic_sent_resend: "နောက်ထပ်လင့်ခ်တစ်ခုပို့ပါ",
    magic_helper_text: "တစ်ချက်နှိပ်ရုံဖြင့် ဝင်ရောက်နိုင်သော လင့်ခ်ကို ကျွန်ုပ်တို့ အီးမေးလ်ပို့ပေးပါမည် — စကားဝှက် သို့မဟုတ် ရည်ညွှန်းနံပါတ် မလိုအပ်ပါ။",
    magic_switch_to_ref: "သို့မဟုတ် သင့်ရည်ညွှန်းနံပါတ်ဖြင့် ဝင်ရောက်ပါ",
    magic_back_to_magic: "အီးမေးလ်ဝင်ရောက်ရန်လင့်ခ်ကို အစားထိုးအသုံးပြုပါ",
    url_error_invalid: "ထိုဝင်ရောက်ရန်လင့်ခ်သည် မှန်ကန်မှုမရှိပါ။ အသစ်တစ်ခု တောင်းဆိုပါ။",
    url_error_expired: "ထိုလော့ဂ်အင်လင့်ခ်သည် သက်တမ်းကုန်ဆုံးသွားပါပြီ သို့မဟုတ် အသုံးပြုပြီးသားဖြစ်ပါသည်။ အောက်တွင် အသစ်တစ်ခု တောင်းဆိုပါ။",
    url_error_unavailable: "သင့်အကောင့်ကို အသုံးပြု၍မရပါ။ support@thaihelper.app သို့ ဆက်သွယ်ပါ။",
    phone_switch: "အီးမေးလ်အစား ဖုန်းနံပါတ်ကိုသုံးပါ",
    phone_h: "သင့်ဖုန်းနံပါတ်ဖြင့် အကောင့်ဝင်ပါ",
    phone_sub: "၎င်းသည် သင့်အကောင့်တွင် အတည်ပြုပြီးသား နံပါတ်တစ်ခု ဖြစ်ရပါမည်။",
    phone_country: "နိုင်ငံ",
    phone_label: "ဖုန်းနံပါတ်",
    phone_ph: "၀၈X XXX XXXX",
    phone_send: "ကုဒ်ပို့ပါ",
    phone_sending: "ပို့နေသည်…",
    phone_code_label: "SMS ဖြင့် ရရှိထားသော ကုဒ်ကို ထည့်သွင်းပါ",
    phone_code_ph: "ဂဏန်း ၆ လုံး",
    phone_verify: "လော့ဂ်အင်",
    phone_verifying: "အကောင့်ဝင်နေသည်…",
    phone_resend: "ကုဒ်အသစ်တစ်ခုပို့ပါ",
    phone_back: "အီးမေးလ်ဖြင့် အကောင့်ဝင်ပါ",
    phone_err_none: "ဤနံပါတ်ဖြင့် အကောင့်မတွေ့ပါ။ စစ်ဆေးကြည့်ပါ သို့မဟုတ် သင့်အီးမေးလ်ဖြင့် ဝင်ရောက်ပါ။",
    phone_err_wrong: "အဲဒီကုဒ်က မမှန်ပါဘူး။ ထပ်ကြိုးစားပါ။",
    phone_err_invalid: "ဒါက တရားဝင်ဖုန်းနံပါတ် ဖြစ်ပုံမပေါ်ပါဘူး။",
    phone_err_rate: "ကုဒ်များ တောင်းဆိုမှု အလွန်များပြားပါသည်။ ခဏစောင့်ပြီး ထပ်မံကြိုးစားပါ။",
    phone_err_suspended: "ဤအကောင့်ကို အသုံးပြု၍မရပါ။ support@thaihelper.app သို့ ဆက်သွယ်ပါ။",
    phone_err_generic: "တစ်စုံတစ်ခု မှားယွင်းနေပါသည်။ ထပ်ကြိုးစားပါ။",
  },
};

// Detect account type from reference number prefix.
// EMP- → employer, anything else (TH- or unknown) → helper.
function isEmployerRef(ref) {
  return ref.trim().toUpperCase().startsWith('EMP-');
}

export default function Login() {
  const router = useRouter();
  const { lang, setLang: changeLang } = useLang();
  const [email, setEmail] = useState('');
  const [ref, setRef] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  // 'magic' (default on web — passwordless email link) | 'ref' (fallback)
  // In the Capacitor native app we default to 'ref': magic-link emails
  // open in the system browser (Chrome), so the resulting session cookie
  // lands in Chrome's cookie jar, not the app's WebView — the user would
  // then be stuck "logged in" in Chrome but logged out in the app and
  // have to repeat the dance every launch. Ref-number login happens
  // entirely inside the app's WebView, so the cookie persists.
  const [mode, setMode] = useState('magic');
  // Phone login. 'enter' collects the number, 'code' the six digits.
  const [phoneStage, setPhoneStage] = useState('enter');
  const [phoneCountry, setPhoneCountry] = useState('+66');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneCode, setPhoneCode] = useState('');
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [phoneError, setPhoneError] = useState('');
  const [phoneRole, setPhoneRole] = useState(null);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isNativeApp =
      window.Capacitor?.isNativePlatform?.() === true
      // Fallback heuristic: Capacitor's UA includes the app id when no
      // overrideUserAgent is set. Catches older Capacitor versions too.
      || /thaihelper/i.test(window.navigator?.userAgent || '');
    if (isNativeApp) setMode('ref');
  }, []);
  // Magic-link flow
  const [magicEmail, setMagicEmail] = useState('');
  const [magicTurnstileToken, setMagicTurnstileToken] = useState('');
  const handleMagicTurnstileToken = useCallback((token) => setMagicTurnstileToken(token), []);
  const [magicSubmitting, setMagicSubmitting] = useState(false);
  const [magicSent, setMagicSent] = useState(false);
  // Read URL ?error= so a failed magic-login redirect can show a message
  const [urlError, setUrlError] = useState('');
  // "Forgot ref" flow
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSubmitting, setForgotSubmitting] = useState(false);
  const [forgotResult, setForgotResult] = useState(''); // 'sent' | 'not_found' | 'error'

  // Surface ?error=invalid_link|expired_link|account_unavailable|
  // account_suspended from a bounced magic-login redirect.
  useEffect(() => {
    if (!router.isReady) return;
    const err = router.query?.error;
    if (err === 'invalid_link') setUrlError('url_error_invalid');
    else if (err === 'expired_link') setUrlError('url_error_expired');
    else if (err === 'account_unavailable') setUrlError('url_error_unavailable');
    // Same wording the credential login shows for a suspended account, so
    // the two entrances don't tell the same person two different stories.
    else if (err === 'account_suspended') setUrlError('error_suspended');
  }, [router.isReady, router.query]);

  // Where to go after signing in. A match email links to
  // /profile?message=EMP-XXX; if that visitor is signed out they land on the
  // lock screen, whose login link carries the destination here as ?next=.
  //
  // Only same-site paths are honoured. A value starting with "//" is a URL to
  // another host ("//evil.example"), so refusing anything but a single leading
  // slash is what stops this from becoming an open redirect — a login page
  // that forwards to an attacker's copy of itself is a classic phishing setup.
  const nextPath = (() => {
    const raw = router.query.next;
    const v = Array.isArray(raw) ? raw[0] : raw;
    if (typeof v !== 'string') return null;
    if (!v.startsWith('/') || v.startsWith('//')) return null;
    return v;
  })();

  // If already logged in (helper OR employer), send straight to the right dashboard.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Check helper session first
      try {
        const data = await fetchProfileApi();
        if (!cancelled && data && data.success) {
          router.replace(nextPath || '/profile');
          return;
        }
      } catch { /* not a helper, try employer */ }

      // Then check employer session
      try {
        const data = await fetchEmployerProfile();
        if (!cancelled && data && data.success) {
          router.replace(nextPath || '/employer-dashboard');
        }
      } catch { /* not logged in — stay here */ }
    })();
    return () => { cancelled = true; };
  }, [router, nextPath]);

  const t = T[lang] || T.en;

  const handleMagicSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!magicEmail.trim()) return;
    setMagicSubmitting(true);
    try {
      await fetch('/api/auth/magic-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: magicEmail.trim(),
          turnstileToken: magicTurnstileToken,
        }),
      });
      // Always show success — even if the email doesn't exist (anti-enumeration).
      setMagicSent(true);
    } catch {
      setError(t.error_generic);
    } finally {
      setMagicSubmitting(false);
    }
  };

  // Phone login. The number is the credential, the SMS code proves it, and
  // the API decides whether it belongs to a helper or a family — the form
  // never asks, because somebody who cannot reach her email is the last
  // person who should have to classify herself first.
  const phoneBody = () => ({
    phone_number: phoneNumber,
    country_code: phoneCountry,
    language: lang === 'th' ? 'th' : 'en',
    ...(phoneRole ? { role: phoneRole } : {}),
  });

  const phoneErrorText = (code) => ({
    no_account: t.phone_err_none,
    wrong_code: t.phone_err_wrong,
    invalid_phone: t.phone_err_invalid,
    rate_limited: t.phone_err_rate,
    too_many_attempts: t.phone_err_rate,
    account_suspended: t.phone_err_suspended,
  }[code] || t.phone_err_generic);

  const sendPhoneCode = async (e) => {
    e?.preventDefault();
    setPhoneError('');
    setPhoneBusy(true);
    try {
      const res = await fetch('/api/phone-login/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(phoneBody()),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 300 && Array.isArray(data.roles)) {
        // One number on a helper and a family account. Default to helper and
        // let the next call carry it; the alternative is a chooser nobody
        // but a handful of pre-2026-10 rows would ever see.
        setPhoneRole(data.roles.includes('helper') ? 'helper' : data.roles[0]);
        setPhoneBusy(false);
        return sendPhoneCode();
      }
      if (!res.ok) {
        setPhoneError(phoneErrorText(data.error));
        return;
      }
      setPhoneRole(data.role || null);
      setPhoneStage('code');
    } catch {
      setPhoneError(t.phone_err_generic);
    } finally {
      setPhoneBusy(false);
    }
  };

  const verifyPhoneCode = async (e) => {
    e?.preventDefault();
    setPhoneError('');
    setPhoneBusy(true);
    try {
      const res = await fetch('/api/phone-login/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...phoneBody(), code: phoneCode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPhoneError(phoneErrorText(data.error));
        return;
      }
      router.replace(
        nextPath || (data.role === 'employer' ? '/employer-dashboard' : '/profile'),
      );
    } catch {
      setPhoneError(t.phone_err_generic);
    } finally {
      setPhoneBusy(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !ref.trim()) return;

    setSubmitting(true);
    try {
      const isEmployer = isEmployerRef(ref);
      const result = isEmployer
        ? await employerLogin({ email: email.trim(), ref: ref.trim() })
        : await login({ email: email.trim(), ref: ref.trim() });

      if (!result.success) {
        const errorMap = {
          rate_limit: t.error_rate,
          invalid: t.error_invalid,
          email_not_verified: t.error_unverified,
          account_suspended: t.error_suspended,
        };
        setError(errorMap[result.error] || t.error_generic);
        return;
      }

      router.replace(nextPath || (isEmployer ? '/employer-dashboard' : '/profile'));
    } catch {
      setError(t.error_generic);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Head>
        <title>{t.page_title}</title>
        <meta name="description" content="Log in to your ThaiHelper account." />
        <meta name="robots" content="noindex, nofollow" />
      </Head>

      <div className="register-body">
        {/* Nav */}
        <nav className="register-nav">
          <BrandWordmark />
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <LangSwitcher value={lang} onChange={changeLang} languages={['en', 'th']} />
            <MobileMenu
              items={[
                { href: '/',                    label: 'For Helpers' },
                { href: '/employers',           label: 'For Families' },
                { href: '/helpers',             label: 'Browse Helpers' },
                { href: '/work-permit-wizard',  label: 'Work Permit Wizard' },
                { href: '/directory',           label: 'Expert Directory' },
                { href: '/about',               label: 'About' },
                { href: '/faq',                 label: 'FAQ' },
                { href: '/blog',                label: 'Blog' },
              ]}
              primaryCta={{ href: '/signup', label: 'Register Free' }}
            />
          </div>
        </nav>

        {/* Login Card */}
        <div className="register-container">
          <div className="card" style={{ padding: '48px 40px', maxWidth: '520px', width: '100%' }}>
            <h1 style={{ fontSize: '32px', fontWeight: 700, textAlign: 'center', marginBottom: '10px', color: 'var(--gray-900)' }}>
              {t.h1}
            </h1>
            <p style={{ textAlign: 'center', color: 'var(--gray-500)', marginBottom: '32px', fontSize: '18px' }}>
              {t.sub}
            </p>

            {urlError && (
              <div style={{
                background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '12px',
                padding: '14px 18px', marginBottom: '20px', color: '#dc2626', fontSize: '15px',
              }}>
                {t[urlError]}
              </div>
            )}

            {error && (
              <div style={{
                background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '12px',
                padding: '14px 18px', marginBottom: '20px', color: '#dc2626', fontSize: '15px',
              }}>
                {error}
              </div>
            )}

            {mode === 'magic' && !magicSent && (
              <>
                <form onSubmit={handleMagicSubmit}>
                  <div className="field">
                    <label htmlFor="f-magicemail">{t.magic_email_label}</label>
                    <input id="f-magicemail"
                      type="email"
                      value={magicEmail}
                      onChange={e => setMagicEmail(e.target.value)}
                      placeholder={t.magic_email_ph}
                      required
                      autoComplete="email"
                    />
                    <p style={{ fontSize: '14px', color: 'var(--gray-400)', marginTop: '6px' }}>
                      {t.magic_helper_text}
                    </p>
                  </div>

                  <div style={{ margin: '16px 0' }}>
                    <Turnstile onToken={handleMagicTurnstileToken} />
                  </div>

                  <button
                    type="submit"
                    className="btn-next"
                    disabled={magicSubmitting}
                    style={{ width: '100%', marginTop: '8px' }}
                  >
                    {magicSubmitting ? t.magic_submitting : t.magic_submit}
                  </button>
                </form>

                <div style={{ marginTop: '20px', textAlign: 'center' }}>
                  <button
                    type="button"
                    onClick={() => { setMode('ref'); setError(''); setUrlError(''); }}
                    style={{
                      background: 'none', border: 'none',
                      color: 'var(--gray-500)', fontSize: '14px',
                      cursor: 'pointer', textDecoration: 'underline',
                    }}
                  >
                    {t.magic_switch_to_ref}
                  </button>
                </div>

                <div style={{ marginTop: '10px', textAlign: 'center' }}>
                  <button
                    type="button"
                    onClick={() => { setMode('phone'); setError(''); setUrlError(''); }}
                    style={{
                      background: 'none', border: 'none',
                      color: 'var(--teal)', fontSize: '14px',
                      fontWeight: 600, cursor: 'pointer', textDecoration: 'underline',
                    }}
                  >
                    {t.phone_switch}
                  </button>
                </div>
              </>
            )}

            {mode === 'magic' && magicSent && (
              <div style={{
                background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '12px',
                padding: '24px', textAlign: 'center',
              }}>
                <div style={{ fontSize: '40px', marginBottom: '12px' }}>📬</div>
                <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#065f46', margin: '0 0 8px' }}>
                  {t.magic_sent_title}
                </h2>
                <p style={{ fontSize: '14px', color: '#047857', lineHeight: 1.5, margin: '0 0 16px' }}>
                  {t.magic_sent_body}
                </p>
                <button
                  type="button"
                  onClick={() => { setMagicSent(false); setMagicEmail(''); }}
                  style={{
                    background: 'none', border: 'none',
                    color: 'var(--teal)', fontSize: '14px',
                    cursor: 'pointer', textDecoration: 'underline',
                  }}
                >
                  {t.magic_sent_resend}
                </button>
              </div>
            )}

            {mode === 'phone' && (
              <>
                <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '4px' }}>{t.phone_h}</h2>
                <p style={{ fontSize: '14px', color: 'var(--gray-500)', marginBottom: '16px' }}>
                  {t.phone_sub}
                </p>

                {phoneError && (
                  <div style={{
                    background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px',
                    padding: '12px 14px', marginBottom: '14px', fontSize: '14px', color: '#991b1b',
                  }}>
                    {phoneError}
                  </div>
                )}

                {phoneStage === 'enter' ? (
                  <form onSubmit={sendPhoneCode}>
                    <div className="field">
                      <label htmlFor="f-phonecc">{t.phone_country}</label>
                      <select id="f-phonecc"
                        value={phoneCountry}
                        onChange={e => setPhoneCountry(e.target.value)}
                        disabled={phoneBusy}
                      >
                        {PHONE_COUNTRY_CODES.map((c) => (
                          <option key={c.code} value={c.code}>{c.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="f-phonenum">{t.phone_label}</label>
                      <input id="f-phonenum"
                        type="tel"
                        inputMode="numeric"
                        value={phoneNumber}
                        onChange={e => setPhoneNumber(e.target.value)}
                        placeholder={t.phone_ph}
                        autoComplete="tel"
                        required
                        disabled={phoneBusy}
                      />
                    </div>
                    <button type="submit" className="btn-next" disabled={phoneBusy}
                      style={{ width: '100%', marginTop: '8px' }}>
                      {phoneBusy ? t.phone_sending : t.phone_send}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={verifyPhoneCode}>
                    <div className="field">
                      <label htmlFor="f-phonecode">{t.phone_code_label}</label>
                      <input id="f-phonecode"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        value={phoneCode}
                        onChange={e => setPhoneCode(e.target.value.replace(/[^0-9]/g, ''))}
                        placeholder={t.phone_code_ph}
                        maxLength={8}
                        required
                        disabled={phoneBusy}
                      />
                    </div>
                    <button type="submit" className="btn-next" disabled={phoneBusy}
                      style={{ width: '100%', marginTop: '8px' }}>
                      {phoneBusy ? t.phone_verifying : t.phone_verify}
                    </button>
                    <div style={{ marginTop: '14px', textAlign: 'center' }}>
                      <button type="button" disabled={phoneBusy}
                        onClick={() => { setPhoneCode(''); setPhoneStage('enter'); setPhoneError(''); }}
                        style={{
                          background: 'none', border: 'none', color: 'var(--gray-500)',
                          fontSize: '14px', cursor: 'pointer', textDecoration: 'underline',
                        }}>
                        {t.phone_resend}
                      </button>
                    </div>
                  </form>
                )}

                <div style={{ marginTop: '20px', textAlign: 'center' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('magic'); setPhoneError(''); setPhoneCode('');
                      setPhoneStage('enter'); setPhoneRole(null);
                    }}
                    style={{
                      background: 'none', border: 'none', color: 'var(--teal)',
                      fontSize: '14px', cursor: 'pointer', textDecoration: 'underline',
                    }}
                  >
                    {t.phone_back}
                  </button>
                </div>
              </>
            )}

            {mode === 'ref' && (
              <>
                <form onSubmit={handleSubmit}>
                  <div className="field">
                    <label htmlFor="f-email">{t.email_label}</label>
                    <input id="f-email"
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder={t.email_ph}
                      required
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="f-ref">{t.ref_label}</label>
                    <input id="f-ref"
                      type="text"
                      value={ref}
                      onChange={e => setRef(e.target.value.toUpperCase())}
                      placeholder={t.ref_ph}
                      required
                      style={{ fontFamily: 'monospace', letterSpacing: '1px' }}
                    />
                    <p style={{ fontSize: '14px', color: 'var(--gray-400)', marginTop: '6px' }}>
                      {t.ref_hint}
                    </p>
                  </div>

                  <button
                    type="submit"
                    className="btn-next"
                    disabled={submitting}
                    style={{ width: '100%', marginTop: '8px' }}
                  >
                    {submitting ? t.submitting : t.submit}
                  </button>
                </form>

                <div style={{ marginTop: '20px', textAlign: 'center' }}>
                  <button
                    type="button"
                    onClick={() => { setMode('magic'); setError(''); }}
                    style={{
                      background: 'none', border: 'none',
                      color: 'var(--teal)', fontSize: '14px',
                      cursor: 'pointer', textDecoration: 'underline',
                    }}
                  >
                    {t.magic_back_to_magic}
                  </button>
                </div>
              </>
            )}

            {/* Forgot ref — only relevant when the user is on the ref-number flow */}
            {mode === 'ref' && (!showForgot ? (
              <div style={{ marginTop: '20px', textAlign: 'center' }}>
                <button
                  type="button"
                  onClick={() => { setShowForgot(true); setForgotResult(''); }}
                  style={{
                    background: 'none', border: 'none',
                    color: 'var(--teal)', fontSize: '15px',
                    cursor: 'pointer', textDecoration: 'underline',
                  }}
                >
                  {t.forgot_ref}
                </button>
              </div>
            ) : (
              <div style={{
                marginTop: '20px', padding: '20px',
                background: '#f8faf9', borderRadius: '12px',
                border: '1px solid #e5e7eb',
              }}>
                <p style={{ fontSize: '14px', color: 'var(--gray-500)', marginBottom: '12px', lineHeight: 1.5 }}>
                  {t.forgot_hint}
                </p>

                {forgotResult === 'sent' ? (
                  <div style={{
                    background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '10px',
                    padding: '14px', color: '#059669', fontSize: '14px', marginBottom: '12px',
                  }}>
                    {t.forgot_sent}
                  </div>
                ) : forgotResult === 'not_found' ? (
                  <div style={{
                    background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px',
                    padding: '14px', color: '#dc2626', fontSize: '14px', marginBottom: '12px',
                  }}>
                    {t.forgot_not_found}
                  </div>
                ) : forgotResult === 'error' ? (
                  <div style={{
                    background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px',
                    padding: '14px', color: '#dc2626', fontSize: '14px', marginBottom: '12px',
                  }}>
                    {t.forgot_error}
                  </div>
                ) : null}

                <form onSubmit={async (e) => {
                  e.preventDefault();
                  if (!forgotEmail.trim()) return;
                  setForgotSubmitting(true);
                  setForgotResult('');
                  try {
                    const res = await fetch('/api/forgot-ref', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ email: forgotEmail.trim() }),
                    });
                    if (res.ok) {
                      setForgotResult('sent');
                    } else if (res.status === 404) {
                      setForgotResult('not_found');
                    } else {
                      setForgotResult('error');
                    }
                  } catch {
                    setForgotResult('error');
                  }
                  setForgotSubmitting(false);
                }}>
                  <div className="field" style={{ marginBottom: '12px' }}>
                    <label htmlFor="f-forgotemail">{t.forgot_email_label}</label>
                    <input id="f-forgotemail"
                      type="email"
                      value={forgotEmail}
                      onChange={e => setForgotEmail(e.target.value)}
                      placeholder={t.forgot_email_ph}
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn-next"
                    disabled={forgotSubmitting}
                    style={{ width: '100%' }}
                  >
                    {forgotSubmitting ? t.forgot_submitting : t.forgot_submit}
                  </button>
                </form>

                <button
                  type="button"
                  onClick={() => { setShowForgot(false); setForgotResult(''); }}
                  style={{
                    display: 'block', margin: '12px auto 0',
                    background: 'none', border: 'none',
                    color: 'var(--gray-400)', fontSize: '14px',
                    cursor: 'pointer',
                  }}
                >
                  &larr; {t.forgot_back}
                </button>
              </div>
            ))}

            {/* Register links */}
            <div style={{ textAlign: 'center', marginTop: '24px', paddingTop: '20px', borderTop: '1px solid var(--gray-100)' }}>
              <p style={{ fontSize: '16px', color: 'var(--gray-500)', marginBottom: '14px' }}>
                {t.no_account}
              </p>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <Link href="/register" style={{
                  display: 'inline-block',
                  padding: '12px 22px', borderRadius: '12px',
                  background: '#e6f5f3', color: '#006a62',
                  fontSize: '15px', fontWeight: 700,
                  textDecoration: 'none',
                  transition: 'background 0.15s, box-shadow 0.15s',
                  border: '1px solid #006a62',
                }}>
                  {t.register_helper}
                </Link>
                <Link href="/employer-register" style={{
                  display: 'inline-block',
                  padding: '12px 22px', borderRadius: '12px',
                  background: '#e8edf5', color: '#001b3d',
                  fontSize: '15px', fontWeight: 700,
                  textDecoration: 'none',
                  transition: 'background 0.15s, box-shadow 0.15s',
                  border: '1px solid #001b3d',
                }}>
                  {t.register_employer}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
