import { useState, useEffect, useCallback } from 'react';
import { Phone, Check, RefreshCw } from 'lucide-react';
import { PHONE_COUNTRY_CODES as COUNTRY_CODES } from '@/lib/constants/phone-countries';

/**
 * Phone Verification flow — used in both /profile (helper) and
 * /employer-dashboard (family). Self-contained:
 *
 *   <PhoneVerificationCard
 *     role="helper" | "employer"
 *     phoneVerifiedAt={profile.phone_verified_at}
 *     phoneNumber={profile.phone_number}
 *     phoneCountryCode={profile.phone_country_code}
 *     lineLinkedAt={profile.line_linked_at}
 *     lang="en" | "th"
 *     onVerified={() => refetchProfile()}
 *   />
 *
 * State machine:
 *   idle       → user enters number + clicks Send
 *   sending    → API call in flight
 *   awaiting   → SMS sent, user enters 6-digit code
 *   verifying  → verify API call in flight
 *   verified   → success state (shows badge + change option)
 *   error      → shows error message, lets user retry
 */

// Common country codes for ThaiHelper users — Thailand first, then
// Myanmar / Philippines (the largest non-Thai helper groups), then
// the expat home countries that dominate the family side.

const T = {
  en: {
    title: 'Phone Verification',
    // Prompt variant — shown at the TOP of the helper dashboard to anyone who
    // has no number yet. The settings-card wording below sells a checkmark
    // badge, which is our concern, not hers. These two lines name the two
    // things she actually loses without a number: she cannot get back in
    // without her email, and she never hears that a family wrote.
    prompt_title: 'Add your phone number',
    prompt_sub: 'So you can log in without your email — and we can text you when a family writes you.',
    prompt_cta: 'Add number',
    sub_unverified: 'Verify your phone number so families know your account is real. Your number is never shown publicly — only the green checkmark badge appears on your profile.',
    sub_verified_helper: 'Your number is verified. The green checkmark badge is now visible on your profile.',
    sub_verified_employer: 'Your number is verified.',
    label_country: 'Country',
    label_number: 'Phone number',
    placeholder_number: 'e.g. 089 123 4567',
    btn_send: 'Send verification code',
    btn_sending: 'Sending…',
    btn_resend: 'Resend code',
    btn_verify: 'Verify code',
    btn_verifying: 'Verifying…',
    btn_change: 'Change number',
    label_code: 'Enter the 6-digit code from the SMS',
    placeholder_code: '123456',
    msg_sent: 'Code sent. Check your SMS.',
    msg_expires: 'Code expires in 10 minutes.',
    msg_attempts_left: '{n} attempts left.',
    badge_verified: 'Phone verified',
    privacy: 'Your number is stored securely and shown to no one.',
    err_invalid_phone: 'That doesn\'t look like a valid phone number.',
    err_rate_limited: 'Too many requests. Try again in {n} minutes.',
    // Deliberately vague about WHOSE account holds the number: saying "this
    // number already belongs to TH-XXXX" would turn the form into a lookup
    // tool for finding out who is on the platform.
    err_phone_in_use: 'That number is already verified on another account. Each number can be used once.',
    err_phone_blocked: 'That number cannot be used. If you think this is a mistake, contact support@thaihelper.app.',
    // Reachable right after signup: the account is logged in before the
    // confirmation link has been clicked. Name the next step rather than
    // just refusing, so nobody is left tapping a button that does nothing.
    err_email_not_verified: 'Please confirm your email first — check your inbox for the link we sent you. Then come back and verify your phone.',
    err_sms_failed: 'Could not send SMS to that number. Check it and try again, or contact support@thaihelper.app.',
    err_wrong_code: 'Wrong code. {n} attempts left.',
    err_too_many_attempts: 'Too many wrong attempts. Request a new code.',
    err_expired: 'Code expired. Request a new one.',
    err_generic: 'Something went wrong. Try again.',
    line_already: 'LINE already connected ✓',
    why: 'Why?',
    why_text: 'A verified phone number signals to families that the account belongs to a real, reachable person. Profiles with the green checkmark badge get significantly more contact requests.',
  },
  th: {
    title: 'ยืนยันเบอร์โทรศัพท์',
    prompt_title: 'เพิ่มเบอร์โทรศัพท์ของคุณ',
    prompt_sub: 'คุณจะเข้าสู่ระบบได้โดยไม่ต้องใช้อีเมล และเราจะแจ้งคุณทาง SMS เมื่อมีครอบครัวส่งข้อความถึงคุณ',
    prompt_cta: 'เพิ่มเบอร์โทร',
    sub_unverified: 'ยืนยันเบอร์โทรเพื่อให้ครอบครัวเห็นว่าบัญชีของคุณเป็นของจริง เบอร์ของคุณจะไม่ถูกเปิดเผยต่อสาธารณะ — เห็นเพียงเครื่องหมายถูกสีเขียวบนโปรไฟล์',
    sub_verified_helper: 'เบอร์ของคุณยืนยันแล้ว เครื่องหมายถูกสีเขียวจะปรากฏบนโปรไฟล์',
    sub_verified_employer: 'เบอร์ของคุณยืนยันแล้ว',
    label_country: 'ประเทศ',
    label_number: 'เบอร์โทรศัพท์',
    placeholder_number: 'เช่น 089 123 4567',
    btn_send: 'ส่งรหัสยืนยัน',
    btn_sending: 'กำลังส่ง…',
    btn_resend: 'ส่งรหัสอีกครั้ง',
    btn_verify: 'ยืนยันรหัส',
    btn_verifying: 'กำลังตรวจสอบ…',
    btn_change: 'เปลี่ยนเบอร์',
    label_code: 'กรอกรหัส 6 หลักจาก SMS',
    placeholder_code: '123456',
    msg_sent: 'ส่งรหัสแล้ว ตรวจสอบ SMS',
    msg_expires: 'รหัสหมดอายุใน 10 นาที',
    msg_attempts_left: 'เหลือ {n} ครั้ง',
    badge_verified: 'ยืนยันเบอร์แล้ว',
    privacy: 'เบอร์ของคุณเก็บไว้อย่างปลอดภัย และไม่แสดงต่อใคร',
    err_invalid_phone: 'รูปแบบเบอร์ไม่ถูกต้อง',
    err_rate_limited: 'ส่งบ่อยเกินไป กรุณาลองอีกครั้งใน {n} นาที',
    err_phone_in_use: 'เบอร์นี้ถูกยืนยันในบัญชีอื่นแล้ว หนึ่งเบอร์ใช้ได้หนึ่งบัญชีเท่านั้น',
    err_phone_blocked: 'ไม่สามารถใช้เบอร์นี้ได้ หากคิดว่าเป็นข้อผิดพลาด กรุณาติดต่อ support@thaihelper.app',
    err_email_not_verified: 'กรุณายืนยันอีเมลของคุณก่อน — ตรวจสอบกล่องจดหมายเพื่อคลิกลิงก์ที่เราส่งให้ จากนั้นกลับมายืนยันเบอร์โทรศัพท์',
    err_sms_failed: 'ส่ง SMS ไปยังเบอร์นี้ไม่สำเร็จ กรุณาตรวจสอบเบอร์แล้วลองใหม่ หรือติดต่อ support@thaihelper.app',
    err_wrong_code: 'รหัสไม่ถูกต้อง เหลือ {n} ครั้ง',
    err_too_many_attempts: 'ใส่ผิดมากเกินไป กรุณาขอรหัสใหม่',
    err_expired: 'รหัสหมดอายุ กรุณาขอรหัสใหม่',
    err_generic: 'เกิดข้อผิดพลาด กรุณาลองอีกครั้ง',
    line_already: 'เชื่อมต่อ LINE แล้ว ✓',
    why: 'ทำไม?',
    why_text: 'การยืนยันเบอร์โทรช่วยให้ครอบครัวมั่นใจว่าบัญชีของคุณเป็นของบุคคลจริง โปรไฟล์ที่มีเครื่องหมายยืนยันได้รับการติดต่อมากกว่าอย่างมีนัยสำคัญ',
  },
  my: {
    title: "ဖုန်းအတည်ပြုခြင်း",
    // Prompt variant — shown at the TOP of the helper dashboard to anyone who
    // has no number yet. The settings-card wording below sells a checkmark
    // badge, which is our concern, not hers. These two lines name the two
    // things she actually loses without a number: she cannot get back in
    // without her email, and she never hears that a family wrote.
    prompt_title: "သင့်ဖုန်းနံပါတ်ကို ထည့်ပါ",
    prompt_sub: "ဒါကြောင့် သင့်အီးမေးလ်မပါဘဲ အကောင့်ဝင်နိုင်ပါတယ် — မိသားစုတစ်စုက သင့်ဆီစာရေးတဲ့အခါ ကျွန်ုပ်တို့က သင့်ဆီစာပို့နိုင်ပါတယ်။",
    prompt_cta: "နံပါတ်ထည့်ပါ",
    sub_unverified: "သင့်အကောင့်သည် အစစ်အမှန်ဖြစ်ကြောင်း မိသားစုများသိရှိစေရန် သင့်ဖုန်းနံပါတ်ကို အတည်ပြုပါ။ သင့်နံပါတ်ကို ဘယ်သောအခါမှ အများသူငှာ မပြသပါ — အစိမ်းရောင် အမှန်ခြစ်တံဆိပ်သာ သင့်ပရိုဖိုင်တွင် ပေါ်ပါသည်။",
    sub_verified_helper: "သင့်နံပါတ်ကို အတည်ပြုပြီးပါပြီ။ အစိမ်းရောင် အမှန်ခြစ်တံဆိပ်ကို ယခု သင့်ပရိုဖိုင်တွင် မြင်နိုင်ပါပြီ။",
    sub_verified_employer: "သင့်နံပါတ်ကို အတည်ပြုပြီးပါပြီ။",
    label_country: "နိုင်ငံ",
    label_number: "ဖုန်းနံပါတ်",
    placeholder_number: "ဥပမာ - 089 123 4567",
    btn_send: "အတည်ပြုကုဒ်ပို့ပါ",
    btn_sending: "ပို့နေသည်…",
    btn_resend: "ကုဒ်ပြန်ပို့ပါ",
    btn_verify: "ကုဒ်ကို အတည်ပြုပါ",
    btn_verifying: "အတည်ပြုနေသည်…",
    btn_change: "နံပါတ်ပြောင်းပါ",
    label_code: "SMS မှ ဂဏန်း ၆ လုံးပါ ကုဒ်ကို ရိုက်ထည့်ပါ။",
    placeholder_code: '123456',
    msg_sent: "ကုဒ်ပို့ပြီးပါပြီ။ သင့် SMS ကို စစ်ဆေးပါ။",
    msg_expires: "ကုဒ်သည် ၁၀ မိနစ်အတွင်း သက်တမ်းကုန်ဆုံးပါမည်။",
    msg_attempts_left: "{n} ကြိမ် ကြိုးစားရန် ကျန်ရှိသည်။",
    badge_verified: "ဖုန်းကို အတည်ပြုပြီးပါပြီ",
    privacy: "သင့်နံပါတ်ကို လုံခြုံစွာသိမ်းဆည်းထားပြီး မည်သူမျှမပြပါ။",
    err_invalid_phone: "အဲဒါ တရားဝင်ဖုန်းနံပါတ်နဲ့ တူပုံမပေါ်ဘူး။",
    err_rate_limited: "တောင်းဆိုမှုများလွန်းပါသည်။ မိနစ် {n} အတွင်း ထပ်မံကြိုးစားပါ။",
    // Deliberately vague about WHOSE account holds the number: saying "this
    // number already belongs to TH-XXXX" would turn the form into a lookup
    // tool for finding out who is on the platform.
    err_phone_in_use: "ထိုနံပါတ်ကို အခြားအကောင့်တွင် အတည်ပြုပြီးဖြစ်သည်။ နံပါတ်တစ်ခုစီကို တစ်ကြိမ်သာ အသုံးပြုနိုင်ပါသည်။",
    err_phone_blocked: "အဲဒီနံပါတ်ကို အသုံးပြုလို့မရပါဘူး။ ဒါက အမှားအယွင်းတစ်ခုလို့ သင်ထင်ရင် support@thaihelper.app ကို ဆက်သွယ်ပါ။",
    // Reachable right after signup: the account is logged in before the
    // confirmation link has been clicked. Name the next step rather than
    // just refusing, so nobody is left tapping a button that does nothing.
    err_email_not_verified: "သင့်အီးမေးလ်ကို ဦးစွာအတည်ပြုပါ — ကျွန်ုပ်တို့ပေးပို့ထားသောလင့်ခ်ကို သင့်ဝင်စာပုံးတွင် စစ်ဆေးပါ။ ထို့နောက် ပြန်လာပြီး သင့်ဖုန်းကို အတည်ပြုပါ။",
    err_sms_failed: "ထိုနံပါတ်သို့ SMS ပို့၍မရပါ။ စစ်ဆေးပြီး ထပ်မံကြိုးစားပါ၊ သို့မဟုတ် support@thaihelper.app သို့ ဆက်သွယ်ပါ။",
    err_wrong_code: "ကုဒ်မှားနေသည်။ {n} ကြိုးစားရန် ကျန်သေးသည်။",
    err_too_many_attempts: "မှားယွင်းသောကြိုးပမ်းမှု အကြိမ်ရေများလွန်းပါသည်။ ကုဒ်အသစ်တစ်ခု တောင်းဆိုပါ။",
    err_expired: "ကုဒ်သက်တမ်းကုန်ဆုံးသွားပါပြီ။ အသစ်တစ်ခုတောင်းဆိုပါ။",
    err_generic: "တစ်ခုခု မှားသွားတယ်။ ထပ်ကြိုးစားပါ။",
    line_already: "LINE ချိတ်ဆက်ပြီးပါပြီ ✓",
    why: "ဘာကြောင့်လဲ။",
    why_text: "အတည်ပြုထားသော ဖုန်းနံပါတ်သည် မိသားစုများအား အကောင့်သည် အမှန်တကယ် ဆက်သွယ်နိုင်သော ပုဂ္ဂိုလ်တစ်ဦး၏ အကောင့်ဖြစ်ကြောင်း ညွှန်ပြသည်။ အစိမ်းရောင် အမှန်ခြစ်တံဆိပ်ပါသော ပရိုဖိုင်များသည် ဆက်သွယ်ရန် တောင်းဆိုမှုများ သိသိသာသာ များပြားလာပါသည်။",
  },
};

export default function PhoneVerificationCard({
  role = 'helper',
  // `prompt` turns the card into the first thing on the dashboard: accent
  // ring, plain-language reason, shorter button. It only changes wording and
  // framing — the flow, the API calls and the verified state are identical.
  prompt = false,
  phoneVerifiedAt,
  phoneNumber,
  phoneCountryCode,
  lineLinkedAt,
  lang = 'en',
  onVerified,
}) {
  const t = T[lang] || T.en;
  const isVerified = !!phoneVerifiedAt;
  // Once the number is in, the prompt framing has done its job and the card
  // goes back to being an ordinary settings card.
  const asPrompt = prompt && !isVerified;
  const lineLinked = !!lineLinkedAt;

  const [countryCode, setCountryCode] = useState(phoneCountryCode || '+66');
  const [number, setNumber] = useState('');
  const [code, setCode] = useState('');
  const [state, setState] = useState(isVerified ? 'verified' : 'idle');
  // 'idle' | 'sending' | 'awaiting' | 'verifying' | 'verified' | 'error'
  const [errorMsg, setErrorMsg] = useState('');
  const [info, setInfo] = useState('');
  const [attemptsLeft, setAttemptsLeft] = useState(null);

  // If the props change (e.g. user logs back in, profile refetched),
  // sync local state.
  useEffect(() => {
    setState(isVerified ? 'verified' : 'idle');
  }, [isVerified]);

  const send = useCallback(async () => {
    setErrorMsg('');
    setInfo('');
    if (!number || number.replace(/\D/g, '').length < 6) {
      setErrorMsg(t.err_invalid_phone);
      return;
    }
    setState('sending');
    try {
      const resp = await fetch('/api/phone/send-otp', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone_number: number,
          country_code: countryCode,
          language: lang,
          role,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        if (data.error === 'rate_limited') {
          setErrorMsg(t.err_rate_limited.replace('{n}', Math.ceil((data.retryAfterSec || 0) / 60)));
        } else if (data.error === 'invalid_phone') {
          setErrorMsg(t.err_invalid_phone);
        } else if (data.error === 'sms_send_failed') {
          setErrorMsg(t.err_sms_failed);
        } else if (data.error === 'phone_in_use') {
          setErrorMsg(t.err_phone_in_use);
        } else if (data.error === 'phone_blocked') {
          setErrorMsg(t.err_phone_blocked);
        } else if (data.error === 'email_not_verified') {
          setErrorMsg(t.err_email_not_verified);
        } else {
          setErrorMsg(t.err_generic);
        }
        setState('idle');
        return;
      }
      setInfo(`${t.msg_sent} ${t.msg_expires}`);
      setState('awaiting');
    } catch (err) {
      setErrorMsg(t.err_generic);
      setState('idle');
    }
  }, [number, countryCode, lang, role, t]);

  const verify = useCallback(async () => {
    setErrorMsg('');
    setInfo('');
    const clean = code.replace(/\D/g, '');
    if (clean.length < 4) {
      setErrorMsg(t.err_generic);
      return;
    }
    setState('verifying');
    try {
      const resp = await fetch('/api/phone/verify-otp', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: clean, role }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        if (data.error === 'wrong_code') {
          setAttemptsLeft(data.attemptsLeft);
          setErrorMsg(t.err_wrong_code.replace('{n}', data.attemptsLeft));
          setState('awaiting');
        } else if (data.error === 'phone_in_use') {
          setErrorMsg(t.err_phone_in_use);
        } else if (data.error === 'phone_blocked') {
          setErrorMsg(t.err_phone_blocked);
        } else if (data.error === 'too_many_attempts') {
          setErrorMsg(t.err_too_many_attempts);
          setState('idle');
        } else if (data.error === 'otp_expired') {
          setErrorMsg(t.err_expired);
          setState('idle');
        } else {
          setErrorMsg(t.err_generic);
          setState('awaiting');
        }
        return;
      }
      setState('verified');
      setCode('');
      if (onVerified) onVerified();
    } catch (err) {
      setErrorMsg(t.err_generic);
      setState('awaiting');
    }
  }, [code, role, t, onVerified]);

  const startChange = () => {
    setNumber('');
    setCode('');
    setErrorMsg('');
    setInfo('');
    setState('idle');
  };


  // ─── render ──────────────────────────────────────────────────────

  return (
    <div className={
      asPrompt
        ? 'rounded-2xl border-2 border-[#006a62] bg-white p-6 shadow-sm'
        : 'rounded-2xl border border-gray-200 bg-white p-6 shadow-sm'
    }>
      <div className="flex items-start justify-between mb-1">
        <div className="flex items-center gap-2">
          <Phone size={18} className="text-[#006a62]" />
          <h3 className="text-lg font-bold text-[#001b3d]">{asPrompt ? t.prompt_title : t.title}</h3>
        </div>
        {state === 'verified' && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            <Check size={12} /> {t.badge_verified}
          </span>
        )}
      </div>

      {state === 'verified' ? (
        <>
          <p className="text-sm text-gray-600 mb-4">
            {role === 'helper' ? t.sub_verified_helper : t.sub_verified_employer}
          </p>
          <button
            type="button"
            onClick={startChange}
            className="text-sm font-semibold text-[#006a62] hover:underline"
          >
            {t.btn_change}
          </button>
        </>
      ) : (
        <>
          <p className="text-sm text-gray-600 mb-4">{asPrompt ? t.prompt_sub : t.sub_unverified}</p>

          {/* Country code + number input */}
          <div className="grid grid-cols-1 sm:grid-cols-[180px,1fr] gap-3 mb-3">
            <div>
              <label htmlFor="f-countrycode" className="block text-xs font-semibold text-gray-700 mb-1">{t.label_country}</label>
              <select id="f-countrycode"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                disabled={state === 'sending' || state === 'awaiting' || state === 'verifying'}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>{c.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="f-number" className="block text-xs font-semibold text-gray-700 mb-1">{t.label_number}</label>
              <input id="f-number"
                type="tel"
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                disabled={state === 'sending' || state === 'awaiting' || state === 'verifying'}
                placeholder={t.placeholder_number}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Send button (idle and after expiry / wrong) */}
          {(state === 'idle' || state === 'sending') && (
            <button
              type="button"
              onClick={send}
              disabled={state === 'sending'}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-[#006a62] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#004d47] disabled:opacity-60"
            >
              {state === 'sending' ? (
                <>
                  <RefreshCw size={14} className="animate-spin" /> {t.btn_sending}
                </>
              ) : (
                asPrompt ? t.prompt_cta : t.btn_send
              )}
            </button>
          )}

          {/* OTP input + verify (after send succeeded) */}
          {(state === 'awaiting' || state === 'verifying') && (
            <div className="mt-2 rounded-xl bg-gray-50 p-4">
              <label className="block text-xs font-semibold text-gray-700 mb-2">{t.label_code}</label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  placeholder={t.placeholder_code}
                  className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-base font-mono tracking-widest text-center"
                />
                <button
                  type="button"
                  onClick={verify}
                  disabled={state === 'verifying' || code.length < 4}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#006a62] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#004d47] disabled:opacity-60"
                >
                  {state === 'verifying' ? (
                    <>
                      <RefreshCw size={14} className="animate-spin" /> {t.btn_verifying}
                    </>
                  ) : (
                    t.btn_verify
                  )}
                </button>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
                <span>{info}</span>
                <button
                  type="button"
                  onClick={send}
                  disabled={state === 'verifying'}
                  className="font-semibold text-[#006a62] hover:underline"
                >
                  {t.btn_resend}
                </button>
              </div>
            </div>
          )}

          {/* Connecting LINE is a real thing this account can have, so it is
              worth showing — but it is NOT an alternative way to verify a
              phone, and the button that offered it as one has been removed.
              It was dead in both dashboards (neither passed onLinkLine) and
              its label promised something LINE cannot do: linking proves
              somebody has a LINE account, which is free, unlimited, and the
              exact tool every scam on this platform has run on. Only the SMS
              code proves a phone number.

              There is currently no way to connect LINE after signup at all —
              the only working flow is the helper registration success screen,
              which is why 138 helpers and 0 families have one. Bringing that
              into the dashboards is a separate piece of work. */}
          {lineLinked && (
            <div className="mt-4 border-t border-gray-100 pt-4">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                <Check size={14} /> {t.line_already}
              </span>
            </div>
          )}

          <p className="mt-4 text-xs text-gray-500">{t.privacy}</p>
        </>
      )}

      {errorMsg && (
        <div className="mt-3 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
          {errorMsg}
        </div>
      )}
    </div>
  );
}
