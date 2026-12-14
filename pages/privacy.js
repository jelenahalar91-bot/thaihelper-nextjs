import SEOHead from '@/components/SEOHead';
import Link from 'next/link';
import BrandWordmark from '@/components/BrandWordmark';
import LangSwitcher from '@/components/LangSwitcher';
import { MobileMenu, ResourcesDropdown } from '@/components/MobileMenu';
import { useLang } from './_app';

const T = {
  en: {
    nav_employers: 'For Families',
    nav_helpers:   'For Helpers',
    nav_blog:      'Blog',
    nav_login:     'Login',
    nav_resources: 'Resources',
    nav_browse_helpers: 'Browse Helpers',
    nav_wizard:    'Work Permit Wizard',
    nav_directory: 'Expert Directory',
    nav_about:     'About',
    nav_faq_link:  'FAQ',
    nav_cta:       'Register – Free',
    title:         'Privacy Policy',
    updated:       'Last updated: April 2026',
    back:          '← Back to Home',
    footer_desc: 'ThaiHelper connects families and expats in Thailand with trusted household staff.',
    footer_product: 'Product', footer_find: 'Benefits', footer_hire: 'Categories', footer_pricing: 'Pricing', footer_employers: 'For Families',
    footer_company: 'Company', footer_contact: 'Contact', footer_line: 'LINE', footer_about: 'About', footer_press: 'Press', footer_faq: 'FAQ',
    footer_legal: 'Legal', footer_privacy: 'Privacy Policy', footer_terms: 'Terms of Service',
    footer_disclaimer: 'ThaiHelper.app is free to use. We are not a recruitment agency and do not provide placement services. Compliance with Thai labour and immigration laws is the sole responsibility of the users.',
  },
  th: {
    nav_employers: 'สำหรับครอบครัว',
    nav_helpers:   'สำหรับผู้ช่วย',
    nav_blog:      'บล็อก',
    nav_resources: 'แหล่งข้อมูล',
    nav_browse_helpers: 'ดูผู้ช่วย',
    nav_wizard:    'ตัวช่วยใบอนุญาตทำงาน',
    nav_directory: 'รายชื่อผู้เชี่ยวชาญ',
    nav_about:     'เกี่ยวกับเรา',
    nav_faq_link:  'คำถามที่พบบ่อย',
    nav_login:     'เข้าสู่ระบบ',
    nav_cta:       'สมัคร – ฟรี',
    title:         'นโยบายความเป็นส่วนตัว',
    updated:       'อัปเดตล่าสุด: เมษายน 2569',
    back:          '← กลับหน้าแรก',
    footer_desc: 'ThaiHelper เชื่อมโยงครอบครัวและชาวต่างชาติในประเทศไทยกับพนักงานในบ้านที่ไว้ใจได้',
    footer_product: 'ผลิตภัณฑ์', footer_find: 'ประโยชน์', footer_hire: 'หมวดหมู่', footer_pricing: 'ราคา', footer_employers: 'สำหรับครอบครัว',
    footer_company: 'บริษัท', footer_contact: 'ติดต่อ', footer_line: 'LINE', footer_about: 'เกี่ยวกับเรา', footer_press: 'สำหรับสื่อมวลชน', footer_faq: 'คำถามที่พบบ่อย',
    footer_legal: 'กฎหมาย', footer_privacy: 'นโยบายความเป็นส่วนตัว', footer_terms: 'ข้อกำหนดการใช้บริการ',
    footer_disclaimer: 'ThaiHelper.app ใช้งานฟรี เราไม่ใช่บริษัทจัดหางานและไม่ได้ให้บริการจัดหางาน การปฏิบัติตามกฎหมายแรงงานและกฎหมายตรวจคนเข้าเมืองของไทยเป็นความรับผิดชอบของผู้ใช้แต่เพียงผู้เดียว',
  },
  my: {
    nav_employers: "မိသားစုများအတွက်",
    nav_helpers:   "အကူအညီပေးသူများအတွက်",
    nav_blog:      "ဘလော့ဂ်",
    nav_login:     "လော့ဂ်အင်",
    nav_resources: "အရင်းအမြစ်များ",
    nav_browse_helpers: "အကူအညီပေးသူများကို ကြည့်ရှုပါ",
    nav_wizard:    "အလုပ်လုပ်ခွင့်ပါမစ် ဝီဇတ်",
    nav_directory: "ကျွမ်းကျင်သူလမ်းညွှန်",
    nav_about:     "အကြောင်း",
    nav_faq_link:  "အမြဲမေးလေ့ရှိသောမေးခွန်းများ",
    nav_cta:       "မှတ်ပုံတင်ပါ - အခမဲ့",
    title:         "ကိုယ်ရေးအချက်အလက်မူဝါဒ",
    updated:       "နောက်ဆုံးအပ်ဒိတ်လုပ်ခဲ့သည်- ၂၀၂၆ ခုနှစ်၊ ဧပြီလ",
    back:          "← မူလစာမျက်နှာသို့ ပြန်သွားရန်",
    footer_desc: "ThaiHelper သည် ထိုင်းနိုင်ငံရှိ မိသားစုများနှင့် နိုင်ငံခြားသားများကို ယုံကြည်စိတ်ချရသော အိမ်ထောင်စုဝန်ထမ်းများနှင့် ချိတ်ဆက်ပေးသည်။",
    footer_product: "ထုတ်ကုန်", footer_find: "အကျိုးကျေးဇူးများ", footer_hire: "အမျိုးအစားများ", footer_pricing: "ဈေးနှုန်း", footer_employers: "မိသားစုများအတွက်",
    footer_company: "ကုမ္ပဏီ", footer_contact: "ဆက်သွယ်ရန်", footer_line: "လိုင်း", footer_about: "အကြောင်း", footer_press: "သတင်းစာ", footer_faq: "အမြဲမေးလေ့ရှိသောမေးခွန်းများ",
    footer_legal: "ဥပဒေရေးရာ", footer_privacy: "ကိုယ်ရေးအချက်အလက်မူဝါဒ", footer_terms: "ဝန်ဆောင်မှုစည်းကမ်းချက်များ",
    footer_disclaimer: "ThaiHelper.app ကို အခမဲ့အသုံးပြုနိုင်ပါသည်။ ကျွန်ုပ်တို့သည် အလုပ်ခန့်ထားရေးအေဂျင်စီမဟုတ်သလို အလုပ်နေရာချထားရေးဝန်ဆောင်မှုများကိုလည်း မပေးဆောင်ပါ။ ထိုင်းအလုပ်သမားနှင့် လူဝင်မှုကြီးကြပ်ရေးဥပဒေများကို လိုက်နာခြင်းသည် အသုံးပြုသူများ၏ တစ်ဦးတည်းသောတာဝန်ဖြစ်သည်။",
  },
};

export default function Privacy() {
  const { lang } = useLang();
  const t = T[lang] || T.en;

  return (
    <>
      <SEOHead
        title="Privacy Policy"
        description="ThaiHelper privacy policy. Learn how we protect your data. We only use local storage for language preferences — no tracking."
        path="/privacy"
        lang={lang}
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

        {/* ── CONTENT ── */}
        <main className="pt-32 md:pt-36 pb-20" style={{ maxWidth: 760, margin: '0 auto', padding: '140px 24px 80px' }}>
          <Link href="/" style={{ color: 'var(--teal)', textDecoration: 'none', fontSize: 14 }}>{t.back}</Link>

          <h1 style={{ marginTop: 24, marginBottom: 8, color: 'var(--navy)', fontSize: 32 }}>{t.title}</h1>
          <p style={{ color: 'var(--gray-500)', fontSize: 14, marginBottom: 40 }}>{t.updated}</p>

          {lang === 'en' ? <PrivacyEN /> : <PrivacyTH />}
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

function PrivacyEN() {
  return (
    <div className="legal-content">
      <h2>1. Who We Are</h2>
      <p>
        ThaiHelper is a platform that connects household service providers (helpers, nannies, housekeepers, chefs, drivers, gardeners, elder care workers) with families in Thailand.
      </p>
      <p>Contact: <a href="mailto:support@thaihelper.app">support@thaihelper.app</a></p>

      <h2>2. What Data We Collect</h2>
      <p>When you register as a service provider, we collect the following information:</p>
      <ul>
        <li>Full name</li>
        <li>Date of birth or age</li>
        <li>Gender</li>
        <li>Nationality</li>
        <li>City / location in Thailand</li>
        <li>Neighbourhood / Area within the city</li>
        <li>Service category and specific skills</li>
        <li>Years of experience</li>
        <li>Education</li>
        <li>Languages spoken</li>
        <li>Preferred hourly rate</li>
        <li>Personal bio / description</li>
        <li>Mobile number, which we verify by sending you a one-time code by SMS</li>
        <li>Email address</li>
        <li>WhatsApp number (optional)</li>
        <li>Profile photo (optional)</li>
        <li>Certificates and references, if you choose to upload them</li>
      </ul>
      <p>We do not collect sensitive categories of data such as health information or government ID numbers. Work permit status is collected optionally and only if you choose to share it — leave the field blank to skip it entirely.</p>

      <h2>3. Why We Collect This Data</h2>
      <p>Your data is used solely to:</p>
      <ul>
        <li>Create and display your public profile on the ThaiHelper platform</li>
        <li>Allow families to find you and start a conversation with you</li>
        <li>Confirm that the mobile number on your profile belongs to you</li>
        <li>Notify you about new messages and jobs that match your profile, by email and — if you connect them — by LINE or push notification</li>
      </ul>
      <p>We do not use your data for advertising, and we do not sell your data to third parties.</p>

      <h2>4. Who Can See Your Profile</h2>
      <p>
        Your profile is public. It appears on pages that anyone can open without an account, and search engines index those pages, so your profile can turn up in search results.
      </p>
      <p>
        A visitor who is not logged in sees: your first name and the initial of your surname, your profile photo if you uploaded one, your age, your city and neighbourhood, your service category, skills, languages, experience, education, your preferred rate and your bio.
      </p>
      <p>
        Never shown publicly: your surname in full, your date of birth, your mobile number, your email address and your WhatsApp number. Families reach you through messages on ThaiHelper, and our message filter blocks phone numbers, email addresses and links inside those messages.
      </p>
      <p>
        We ask search engines not to index the photos on those pages, so your picture should not appear in image search. We cannot guarantee how every search engine or other third party treats a page that is publicly reachable.
      </p>
      <p>
        You can have your profile taken out of public view at any time — see <a href="/account-delete">deleting your account</a> or write to <a href="mailto:support@thaihelper.app">support@thaihelper.app</a>.
      </p>

      <h2>5. Legal Basis for Processing</h2>
      <p>
        We process your data based on your explicit consent, which you give by checking the agreement box during registration (Thailand PDPA Section 19; GDPR Art. 6(1)(a)). You may withdraw your consent at any time by contacting us.
      </p>

      <h2>6. Where Your Data Is Stored</h2>
      <p>
        Your registration data is stored in a Postgres database run by Supabase, Inc. (USA), on servers in Singapore. This website is hosted by Vercel, Inc. (USA). We also use Resend (email delivery), Twilio (the SMS that verifies your number), Google Cloud Translation (translating profile text between Thai, English and Burmese), Sentry (error reports from the live site) and, if you connect it, LINE for notifications.
      </p>
      <p>
        Profile photos, certificates and other files you upload are stored in Supabase Storage and kept for as long as your profile exists. Profile photos are served from a public address, which is what lets your profile page show them; certificates are not public and are shown only to families through a time-limited link.
      </p>

      <h2>7. How Long We Keep Your Data</h2>
      <p>
        We retain your data for as long as you wish to be listed on ThaiHelper. You can request deletion of your data at any time by emailing us at <a href="mailto:support@thaihelper.app">support@thaihelper.app</a>. We will delete your entry within 14 days.
      </p>

      <h2>8. Your Rights</h2>
      <p>Under the Thailand PDPA and/or GDPR (if applicable), you have the right to:</p>
      <ul>
        <li><strong>Access</strong> — request a copy of the data we hold about you</li>
        <li><strong>Correction</strong> — request that we correct inaccurate data</li>
        <li><strong>Deletion</strong> — request that we delete your data ("right to be forgotten")</li>
        <li><strong>Withdrawal of consent</strong> — withdraw your consent to processing at any time</li>
        <li><strong>Complaint</strong> — lodge a complaint with a data protection authority</li>
      </ul>
      <p>To exercise any of these rights, contact us at <a href="mailto:support@thaihelper.app">support@thaihelper.app</a>.</p>

      <h2>9. Cookies & Analytics</h2>
      <p>
        ThaiHelper uses Google Analytics 4 to understand how visitors use the platform (e.g. page views, traffic sources). Google Analytics sets cookies to distinguish users and sessions. These cookies do not contain personal information.
      </p>
      <p>
        When you first visit ThaiHelper, a cookie consent banner will ask for your permission. Analytics cookies are only set if you click "Accept." You can decline, and the site will work normally without tracking.
      </p>
      <p>
        We also use browser local storage to remember your language preference (English or Thai). No personal data is stored in local storage.
      </p>

      <h2>10. Children's Privacy</h2>
      <p>
        ThaiHelper is intended for adults (18+). We do not knowingly collect data from anyone under 18 years of age.
      </p>

      <h2>11. Changes to This Policy</h2>
      <p>
        We may update this Privacy Policy from time to time. We will notify registered users of any significant changes by WhatsApp or email. The date at the top of this page indicates when it was last updated.
      </p>

      <h2>12. Contact</h2>
      <p>
        If you have any questions about this Privacy Policy, please contact us at:<br />
        <a href="mailto:support@thaihelper.app">support@thaihelper.app</a>
      </p>
    </div>
  );
}

function PrivacyTH() {
  return (
    <div className="legal-content">
      <h2>1. เราคือใคร</h2>
      <p>
        ThaiHelper เป็นแพลตฟอร์มที่เชื่อมต่อผู้ให้บริการในบ้าน (ผู้ช่วย, พี่เลี้ยง, แม่บ้าน, พ่อครัว/แม่ครัว, คนขับรถ, ช่างสวน, ผู้ดูแลผู้สูงอายุ) กับครอบครัวในประเทศไทย
      </p>
      <p>ติดต่อ: <a href="mailto:support@thaihelper.app">support@thaihelper.app</a></p>

      <h2>2. ข้อมูลที่เราเก็บรวบรวม</h2>
      <p>เมื่อคุณลงทะเบียนเป็นผู้ให้บริการ เราจะเก็บข้อมูลดังต่อไปนี้:</p>
      <ul>
        <li>ชื่อ-นามสกุล</li>
        <li>วันเกิดหรืออายุ</li>
        <li>เพศ</li>
        <li>สัญชาติ</li>
        <li>เมือง/ที่ตั้งในประเทศไทย</li>
        <li>ย่าน/พื้นที่ภายในเมือง</li>
        <li>ประเภทบริการและทักษะเฉพาะ</li>
        <li>ประสบการณ์การทำงาน (ปี)</li>
        <li>วุฒิการศึกษา</li>
        <li>ภาษาที่พูดได้</li>
        <li>อัตราค่าจ้างต่อชั่วโมงที่ต้องการ</li>
        <li>ข้อมูลส่วนตัว/คำอธิบายตนเอง</li>
        <li>หมายเลขโทรศัพท์มือถือ ซึ่งเรายืนยันโดยส่งรหัสใช้ครั้งเดียวทาง SMS</li>
        <li>ที่อยู่อีเมล</li>
        <li>หมายเลข WhatsApp (ไม่บังคับ)</li>
        <li>รูปโปรไฟล์ (ไม่บังคับ)</li>
        <li>ใบรับรองและหนังสือรับรองจากผู้ว่าจ้างเดิม หากคุณเลือกอัปโหลด</li>
      </ul>

      <h2>3. เหตุผลที่เราเก็บข้อมูล</h2>
      <p>ข้อมูลของคุณจะถูกนำไปใช้เพื่อ:</p>
      <ul>
        <li>สร้างและแสดงโปรไฟล์สาธารณะของคุณบนแพลตฟอร์ม ThaiHelper</li>
        <li>ให้ครอบครัวค้นหาคุณและเริ่มการสนทนากับคุณได้</li>
        <li>ยืนยันว่าหมายเลขโทรศัพท์ในโปรไฟล์เป็นของคุณจริง</li>
        <li>แจ้งเตือนคุณเกี่ยวกับข้อความใหม่และงานที่ตรงกับโปรไฟล์ของคุณ ทางอีเมล และทาง LINE หรือการแจ้งเตือนแบบพุช หากคุณเชื่อมต่อไว้</li>
      </ul>
      <p>เราไม่ใช้ข้อมูลของคุณเพื่อการโฆษณา และไม่ขายข้อมูลของคุณให้กับบุคคลที่สาม</p>

      <h2>4. ใครเห็นโปรไฟล์ของคุณได้บ้าง</h2>
      <p>
        โปรไฟล์ของคุณเป็นสาธารณะ โปรไฟล์จะปรากฏบนหน้าเว็บที่ใครก็เปิดดูได้โดยไม่ต้องมีบัญชี และเครื่องมือค้นหาจะจัดทำดัชนีหน้าเหล่านั้น ดังนั้นโปรไฟล์ของคุณอาจปรากฏในผลการค้นหา
      </p>
      <p>
        ผู้เข้าชมที่ไม่ได้เข้าสู่ระบบจะเห็น: ชื่อจริงและอักษรแรกของนามสกุล รูปโปรไฟล์หากคุณอัปโหลดไว้ อายุ เมืองและย่านที่คุณอยู่ ประเภทบริการ ทักษะ ภาษา ประสบการณ์ วุฒิการศึกษา อัตราค่าจ้างที่ต้องการ และข้อมูลแนะนำตัวของคุณ
      </p>
      <p>
        สิ่งที่ไม่แสดงต่อสาธารณะ: นามสกุลเต็ม วันเกิด หมายเลขโทรศัพท์ ที่อยู่อีเมล และหมายเลข WhatsApp ครอบครัวจะติดต่อคุณผ่านข้อความบน ThaiHelper และตัวกรองข้อความของเราจะบล็อกหมายเลขโทรศัพท์ ที่อยู่อีเมล และลิงก์ภายในข้อความเหล่านั้น
      </p>
      <p>
        เราขอให้เครื่องมือค้นหาไม่จัดทำดัชนีรูปภาพบนหน้าเหล่านั้น รูปของคุณจึงไม่ควรปรากฏในการค้นหารูปภาพ แต่เราไม่สามารถรับประกันได้ว่าเครื่องมือค้นหาหรือบุคคลที่สามทุกรายจะปฏิบัติต่อหน้าเว็บสาธารณะอย่างไร
      </p>
      <p>
        คุณสามารถขอให้นำโปรไฟล์ออกจากการแสดงผลสาธารณะได้ทุกเมื่อ ดู <a href="/account-delete">การลบบัญชี</a> หรือเขียนถึง <a href="mailto:support@thaihelper.app">support@thaihelper.app</a>
      </p>

      <h2>5. ข้อมูลของคุณถูกเก็บไว้ที่ไหน</h2>
      <p>
        ข้อมูลการลงทะเบียนของคุณถูกเก็บในฐานข้อมูล Postgres ที่ดำเนินการโดย Supabase, Inc. (สหรัฐอเมริกา) บนเซิร์ฟเวอร์ในประเทศสิงคโปร์ เว็บไซต์นี้โฮสต์โดย Vercel, Inc. (สหรัฐอเมริกา) นอกจากนี้เรายังใช้ Resend (ส่งอีเมล), Twilio (SMS ที่ใช้ยืนยันหมายเลขของคุณ), Google Cloud Translation (แปลข้อความโปรไฟล์ระหว่างภาษาไทย อังกฤษ และพม่า), Sentry (รายงานข้อผิดพลาดจากเว็บไซต์) และ LINE สำหรับการแจ้งเตือน หากคุณเชื่อมต่อไว้
      </p>
      <p>
        รูปโปรไฟล์ ใบรับรอง และไฟล์อื่นที่คุณอัปโหลดจะถูกเก็บไว้ใน Supabase Storage ตราบเท่าที่โปรไฟล์ของคุณยังอยู่ รูปโปรไฟล์เผยแพร่จากที่อยู่สาธารณะ ซึ่งเป็นเหตุผลที่หน้าโปรไฟล์ของคุณแสดงรูปได้ ส่วนใบรับรองไม่เป็นสาธารณะ และจะแสดงต่อครอบครัวผ่านลิงก์ที่มีอายุจำกัดเท่านั้น
      </p>

      <h2>6. ฐานทางกฎหมายในการประมวลผล</h2>
      <p>
        เราประมวลผลข้อมูลของคุณโดยอาศัยความยินยอมอย่างชัดแจ้งของคุณ ซึ่งคุณให้ไว้โดยการทำเครื่องหมายในช่องยืนยันระหว่างการลงทะเบียน (พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล มาตรา 19) คุณสามารถถอนความยินยอมได้ทุกเมื่อโดยการติดต่อเรา
      </p>

      <h2>7. สิทธิ์ของคุณ</h2>
      <p>ภายใต้ พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล คุณมีสิทธิ์:</p>
      <ul>
        <li><strong>เข้าถึง</strong> — ขอสำเนาข้อมูลที่เราเก็บเกี่ยวกับคุณ</li>
        <li><strong>แก้ไข</strong> — ขอให้เราแก้ไขข้อมูลที่ไม่ถูกต้อง</li>
        <li><strong>ลบ</strong> — ขอให้เราลบข้อมูลของคุณ</li>
        <li><strong>ถอนความยินยอม</strong> — ถอนความยินยอมในการประมวลผลได้ทุกเมื่อ</li>
      </ul>
      <p>ติดต่อเราที่ <a href="mailto:support@thaihelper.app">support@thaihelper.app</a></p>

      <h2>8. การติดต่อ</h2>
      <p>
        หากคุณมีคำถามเกี่ยวกับนโยบายความเป็นส่วนตัวนี้ โปรดติดต่อเรา:<br />
        <a href="mailto:support@thaihelper.app">support@thaihelper.app</a>
      </p>
    </div>
  );
}
