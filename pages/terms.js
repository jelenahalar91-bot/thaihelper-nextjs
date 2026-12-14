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
    title:         'Terms of Service',
    updated:       'Last updated: November 2026',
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
    title:         'ข้อกำหนดการใช้บริการ',
    updated:       'อัปเดตล่าสุด: พฤศจิกายน 2569',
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
    title:         "ဝန်ဆောင်မှုစည်းကမ်းချက်များ",
    updated:       "နောက်ဆုံးအပ်ဒိတ်လုပ်ခဲ့သည်- ၂၀၂၆ ခုနှစ်၊ နိုဝင်ဘာလ",
    back:          "← မူလစာမျက်နှာသို့ ပြန်သွားရန်",
    footer_desc: "ThaiHelper သည် ထိုင်းနိုင်ငံရှိ မိသားစုများနှင့် နိုင်ငံခြားသားများကို ယုံကြည်စိတ်ချရသော အိမ်ထောင်စုဝန်ထမ်းများနှင့် ချိတ်ဆက်ပေးသည်။",
    footer_product: "ထုတ်ကုန်", footer_find: "အကျိုးကျေးဇူးများ", footer_hire: "အမျိုးအစားများ", footer_pricing: "ဈေးနှုန်း", footer_employers: "မိသားစုများအတွက်",
    footer_company: "ကုမ္ပဏီ", footer_contact: "ဆက်သွယ်ရန်", footer_line: "လိုင်း", footer_about: "အကြောင်း", footer_press: "သတင်းစာ", footer_faq: "အမြဲမေးလေ့ရှိသောမေးခွန်းများ",
    footer_legal: "ဥပဒေရေးရာ", footer_privacy: "ကိုယ်ရေးအချက်အလက်မူဝါဒ", footer_terms: "ဝန်ဆောင်မှုစည်းကမ်းချက်များ",
    footer_disclaimer: "ThaiHelper.app ကို အခမဲ့အသုံးပြုနိုင်ပါသည်။ ကျွန်ုပ်တို့သည် အလုပ်ခန့်ထားရေးအေဂျင်စီမဟုတ်သလို အလုပ်နေရာချထားရေးဝန်ဆောင်မှုများကိုလည်း မပေးဆောင်ပါ။ ထိုင်းအလုပ်သမားနှင့် လူဝင်မှုကြီးကြပ်ရေးဥပဒေများကို လိုက်နာခြင်းသည် အသုံးပြုသူများ၏ တစ်ဦးတည်းသောတာဝန်ဖြစ်သည်။",
  },
};

export default function Terms() {
  const { lang } = useLang();
  const t = T[lang] || T.en;

  return (
    <>
      <SEOHead
        title="Terms of Service"
        description="ThaiHelper terms of service. Read our terms and conditions for using the platform."
        path="/terms"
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

          {lang === 'en' ? <TermsEN /> : <TermsTH />}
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

function TermsEN() {
  return (
    <div className="legal-content">
      <h2>1. About ThaiHelper</h2>
      <p>
        ThaiHelper.app is a community connection platform and passive digital bulletin board that helps families in Thailand discover household service providers, and helps service providers find work opportunities. ThaiHelper does not provide recruitment or placement services.
      </p>
      <p>
        <strong>Operator:</strong> ThaiHelper.app. Contact: <a href="mailto:support@thaihelper.app">support@thaihelper.app</a>.
      </p>
      <p>
        By using ThaiHelper — whether as a service provider registering a profile, or as a family browsing the platform — you agree to these Terms of Service.
      </p>

      <h2>2. Who ThaiHelper Is For</h2>
      <p>
        ThaiHelper welcomes <strong>all families in Thailand</strong> — including international expats, tourists, digital nomads and local Thai families — who are looking for household help. The platform also serves helpers and service providers seeking work opportunities.
      </p>
      <p>
        <strong>The work itself must be in Thailand.</strong> Families who live abroad are welcome to look for household help here before or after a move to Thailand, but the position being offered must be located in Thailand. ThaiHelper may not be used to advertise, offer or enquire about a job in another country or to recruit anyone for employment abroad — including where the employer would arrange the visa, the work permit or the flight.
      </p>
      <p>
        By registering on ThaiHelper, you confirm that you are at least 18 years of age and that you will use the platform in compliance with all applicable laws.
      </p>

      <h2>3. Nature of Service — Digital Bulletin Board, Not an Agency</h2>
      <p>
        ThaiHelper.app is a digital bulletin board that allows users to post profiles and communicate. We do not provide local employment services in Thailand. We are a venue, not an employer, agent or recruiter. We are not a recruitment agency and do not engage in placement services as defined under Thai law.
      </p>
      <p>
        Any agreement between a "Helper" (service provider) and a "Family" (employer) is a private contract to which ThaiHelper.app is not a party. ThaiHelper does not employ, supervise or control any service providers listed on the platform and accepts no liability arising from any such agreement.
      </p>

      <h2>4. For Service Providers (Helpers)</h2>
      <p>By registering on ThaiHelper, you confirm that:</p>
      <ul>
        <li>You are at least 18 years of age.</li>
        <li>All information you provide is accurate and truthful to the best of your knowledge.</li>
        <li>You have the legal right to work in Thailand (appropriate visa or work permit where required).</li>
        <li>You understand that your profile — your first name and the initial of your surname, your photo, city, skills and experience — appears on public pages that anyone can open without an account, and that search engines index those pages.</li>
        <li>You understand that your surname in full, your phone number, your email address and your WhatsApp number are never shown on your profile. Families reach you through messages on ThaiHelper.</li>
        <li>You are responsible for negotiating and agreeing on your own working conditions, rate and schedule directly with families.</li>
        <li>You are solely responsible for your own compliance with Thai immigration and labour laws.</li>
      </ul>

      <h2>5. For Families (Employers)</h2>
      <p>By using ThaiHelper to find a service provider, you acknowledge that:</p>
      <ul>
        <li>ThaiHelper does not conduct background checks, does not verify identities or credentials and does not guarantee the suitability or legal eligibility of any service provider.</li>
        <li>You are responsible for conducting your own due diligence, including interviews, reference checks and any applicable legal employment steps.</li>
        <li>Any hiring or working arrangement you enter into is entirely at your own risk and discretion.</li>
        <li>ThaiHelper accepts no liability for any loss, damage or injury arising from a service provider found through the platform.</li>
        <li>You are strictly advised to consult with the Thai Department of Employment or a legal professional before formalizing an employment arrangement.</li>
      </ul>

      <h2>6. Platform Access</h2>
      <p>
        <strong>ThaiHelper is 100% free to use for all users.</strong> No fees are charged to service providers (Helpers) or to families (Employers).
      </p>

      <h2>7. Work Permits &amp; Visas</h2>
      <p>
        Users acknowledge that working in Thailand is subject to strict regulations under the Thai Labour Act, the Foreign Employment Act and immigration laws. ThaiHelper.app does not guarantee that any candidate is legally permitted to work in a specific role or that any employer is compliant with applicable labour regulations.
      </p>
      <p>
        Compliance with all work permit, visa and employment regulations under Thai law is the <strong>sole responsibility of the employer and the candidate</strong>. ThaiHelper does not provide legal advice regarding work permits, visas or employment law.
      </p>
      <p>
        <strong>Directory &amp; Wizard Disclaimer:</strong> The expert directory and work permit wizard on ThaiHelper provide general information only. ThaiHelper does not endorse, guarantee or verify the qualifications of any listed professional. Users are solely responsible for verifying credentials and making hiring decisions. ThaiHelper is not liable for the quality, legality or outcome of any services provided by listed professionals.
      </p>

      <h2>8. Prohibited Use</h2>
      <p>You may not use ThaiHelper to:</p>
      <ul>
        <li>Post false, misleading or fraudulent information.</li>
        <li>Harass, intimidate or threaten other users.</li>
        <li>Solicit or engage in any illegal activities.</li>
        <li>Scrape, copy or distribute platform content without permission.</li>
        <li>Use the platform for any commercial purpose other than finding or offering household services.</li>
        <li>Advertise, offer or enquire about a position located outside Thailand or recruit anyone for employment abroad.</li>
        <li>Ask a helper for massage, for any other personal or physical service, or for any work beyond the household work listed in their profile.</li>
      </ul>

      <h2>9. Profile Removal</h2>
      <p>
        ThaiHelper reserves the right to remove any profile or listing at any time, without prior notice, if we believe it violates these Terms or is otherwise inappropriate. Service providers may also request removal of their own profile at any time by contacting us at <a href="mailto:support@thaihelper.app">support@thaihelper.app</a>.
      </p>

      <h2>10. Disclaimer of Warranties</h2>
      <p>
        ThaiHelper is provided "as is" without any warranties, express or implied. We make no guarantees regarding the availability, accuracy or completeness of the platform or any profiles listed on it. We do not guarantee that you will find work or find a suitable helper through the platform.
      </p>

      <h2>11. Limitation of Liability</h2>
      <p>
        To the fullest extent permitted by applicable law, ThaiHelper.app and its operator shall not be held liable for any disputes, legal issues or damages arising from connections made through the platform. This includes, but is not limited to:
      </p>
      <ul>
        <li>The inability to obtain a work permit or visa for any candidate.</li>
        <li>Any breach of labour laws, immigration laws or tax obligations by users.</li>
        <li>Any loss, injury, theft or damage arising from an employment or service arrangement.</li>
        <li>Any indirect, incidental, special or consequential damages arising out of or in connection with the use of this platform.</li>
      </ul>

      <h2>12. Governing Law</h2>
      <p>
        These Terms are governed by the laws of the Kingdom of Thailand. Any disputes arising from the use of this platform shall be subject to the non-exclusive jurisdiction of the competent courts in Thailand.
      </p>

      <h2>13. Changes to These Terms</h2>
      <p>
        We may update these Terms from time to time. Continued use of the platform after any changes constitutes acceptance of the new Terms. We will notify registered users of significant changes by WhatsApp or email.
      </p>

      <h2>14. Contact</h2>
      <p>
        Questions about these Terms? Contact us at:<br />
        <a href="mailto:support@thaihelper.app">support@thaihelper.app</a>
      </p>
    </div>
  );
}

function TermsTH() {
  return (
    <div className="legal-content">
      <h2>1. เกี่ยวกับ ThaiHelper</h2>
      <p>
        ThaiHelper.app เป็นแพลตฟอร์มเชื่อมต่อชุมชนและกระดานประกาศดิจิทัลแบบพาสซีฟที่ช่วยให้ครอบครัวในประเทศไทยค้นหาผู้ให้บริการในบ้าน และช่วยให้ผู้ให้บริการค้นหาโอกาสในการทำงาน ThaiHelper ไม่ได้ให้บริการสรรหาหรือจัดหางาน
      </p>
      <p>
        <strong>ผู้ดำเนินการ:</strong> ThaiHelper.app ติดต่อ: <a href="mailto:support@thaihelper.app">support@thaihelper.app</a>
      </p>
      <p>
        การใช้ ThaiHelper ไม่ว่าจะในฐานะผู้ให้บริการที่ลงทะเบียนโปรไฟล์ หรือครอบครัวที่ค้นหาผู้ช่วย ถือว่าคุณยอมรับข้อกำหนดการใช้บริการเหล่านี้
      </p>

      <h2>2. ThaiHelper มีไว้สำหรับใคร</h2>
      <p>
        ThaiHelper ยินดีต้อนรับ <strong>ครอบครัวทุกคนในประเทศไทย</strong> รวมถึงชาวต่างชาติ นักท่องเที่ยว ดิจิทัลโนแมด และครอบครัวชาวไทย ที่ต้องการผู้ช่วยในบ้าน แพลตฟอร์มยังให้บริการผู้ช่วยและผู้ให้บริการที่กำลังหาโอกาสในการทำงาน
      </p>
      <p>
        <strong>ตัวงานต้องอยู่ในประเทศไทย</strong> ครอบครัวที่อาศัยอยู่ต่างประเทศสามารถหาผู้ช่วยในบ้านที่นี่ได้ ทั้งก่อนและหลังย้ายมาประเทศไทย แต่ตำแหน่งงานที่เสนอต้องอยู่ในประเทศไทย ห้ามใช้ ThaiHelper เพื่อประกาศ เสนอ หรือสอบถามเกี่ยวกับงานในประเทศอื่น หรือเพื่อชักชวนให้ไปทำงานในต่างประเทศ รวมถึงกรณีที่นายจ้างจะจัดการวีซ่า ใบอนุญาตทำงาน หรือตั๋วเครื่องบินให้
      </p>
      <p>
        เมื่อลงทะเบียนบน ThaiHelper คุณยืนยันว่าคุณมีอายุอย่างน้อย 18 ปี และจะใช้แพลตฟอร์มตามกฎหมายที่เกี่ยวข้องทั้งหมด
      </p>

      <h2>3. ลักษณะของบริการ — กระดานประกาศดิจิทัล ไม่ใช่ตัวแทนจัดหางาน</h2>
      <p>
        ThaiHelper.app เป็นกระดานประกาศดิจิทัลที่อนุญาตให้ผู้ใช้โพสต์โปรไฟล์และสื่อสารกัน เราไม่ได้ให้บริการจ้างงานในประเทศไทย เราเป็นสถานที่ (venue) ไม่ใช่นายจ้าง ตัวแทน หรือผู้สรรหา เราไม่ใช่บริษัทจัดหางานและไม่ได้ให้บริการจัดหางานตามที่กฎหมายไทยกำหนด
      </p>
      <p>
        ข้อตกลงใดๆ ระหว่าง "ผู้ช่วย" (ผู้ให้บริการ) และ "ครอบครัว" (นายจ้าง) เป็นสัญญาส่วนตัวที่ ThaiHelper.app ไม่ใช่คู่สัญญา ThaiHelper ไม่ได้จ้าง ดูแล หรือควบคุมผู้ให้บริการที่แสดงอยู่บนแพลตฟอร์ม และไม่รับผิดชอบใดๆ ที่เกิดจากข้อตกลงดังกล่าว
      </p>

      <h2>4. สำหรับผู้ให้บริการ (ผู้ช่วย)</h2>

      <p>เมื่อลงทะเบียนบน ThaiHelper คุณยืนยันว่า:</p>
      <ul>
        <li>คุณมีอายุอย่างน้อย 18 ปี</li>
        <li>ข้อมูลทั้งหมดที่คุณให้ไว้ถูกต้องและเป็นความจริง</li>
        <li>คุณมีสิทธิ์ทำงานในประเทศไทยตามกฎหมาย (วีซ่าหรือใบอนุญาตทำงานที่เหมาะสม)</li>
        <li>โปรไฟล์ของคุณ ซึ่งได้แก่ ชื่อจริงและอักษรแรกของนามสกุล รูปภาพ เมือง ทักษะ และประสบการณ์ จะปรากฏบนหน้าเว็บสาธารณะที่ใครก็เปิดดูได้โดยไม่ต้องมีบัญชี และเครื่องมือค้นหาจะจัดทำดัชนีหน้าเหล่านั้น</li>
        <li>นามสกุลเต็ม หมายเลขโทรศัพท์ ที่อยู่อีเมล และหมายเลข WhatsApp ของคุณจะไม่แสดงบนโปรไฟล์ ครอบครัวจะติดต่อคุณผ่านข้อความบน ThaiHelper</li>
        <li>คุณรับผิดชอบในการเจรจาเงื่อนไขการทำงาน อัตราค่าจ้าง และตารางเวลากับครอบครัวโดยตรง</li>
        <li>คุณเป็นผู้รับผิดชอบแต่เพียงผู้เดียวในการปฏิบัติตามกฎหมายตรวจคนเข้าเมืองและกฎหมายแรงงานไทย</li>
      </ul>

      <h2>5. สำหรับครอบครัว (นายจ้าง)</h2>
      <p>เมื่อใช้ ThaiHelper เพื่อค้นหาผู้ให้บริการ คุณรับทราบว่า:</p>
      <ul>
        <li>ThaiHelper ไม่ได้ตรวจสอบประวัติ ยืนยันตัวตนหรือคุณสมบัติ หรือรับรองความเหมาะสมหรือสิทธิ์ตามกฎหมายของผู้ให้บริการ</li>
        <li>คุณรับผิดชอบในการสัมภาษณ์ ตรวจสอบอ้างอิง และดำเนินการตามกฎหมายแรงงานที่เกี่ยวข้อง</li>
        <li>การจ้างงานใดๆ เป็นความเสี่ยงและดุลยพินิจของคุณเอง</li>
        <li>ThaiHelper ไม่รับผิดชอบต่อความเสียหาย การสูญเสีย หรือการบาดเจ็บใดๆ ที่เกิดจากผู้ให้บริการที่พบผ่านแพลตฟอร์ม</li>
        <li>แนะนำอย่างยิ่งให้ปรึกษากรมการจัดหางานหรือผู้เชี่ยวชาญทางกฎหมายก่อนทำข้อตกลงการจ้างงาน</li>
      </ul>

      <h2>6. การเข้าถึงแพลตฟอร์ม</h2>
      <p>
        <strong>ThaiHelper ให้บริการฟรี 100% สำหรับผู้ใช้ทุกคน</strong> ไม่มีการเรียกเก็บค่าธรรมเนียมจากผู้ให้บริการ (ผู้ช่วย) หรือครอบครัว (นายจ้าง)
      </p>

      <h2>7. ใบอนุญาตทำงานและวีซ่า</h2>
      <p>
        ผู้ใช้รับทราบว่าการทำงานในประเทศไทยอยู่ภายใต้กฎระเบียบที่เข้มงวดตามพระราชบัญญัติคุ้มครองแรงงาน พระราชบัญญัติการทำงานของคนต่างด้าว และกฎหมายตรวจคนเข้าเมือง ThaiHelper.app ไม่รับประกันว่าผู้สมัครรายใดได้รับอนุญาตให้ทำงานในตำแหน่งใดตำแหน่งหนึ่งตามกฎหมาย หรือนายจ้างรายใดปฏิบัติตามกฎระเบียบแรงงานที่เกี่ยวข้อง
      </p>
      <p>
        การปฏิบัติตามกฎระเบียบทั้งหมดเกี่ยวกับใบอนุญาตทำงาน วีซ่า และการจ้างงานตามกฎหมายไทยเป็น <strong>ความรับผิดชอบของนายจ้างและผู้สมัครแต่เพียงผู้เดียว</strong> ThaiHelper ไม่ให้คำปรึกษาทางกฎหมายเกี่ยวกับใบอนุญาตทำงาน วีซ่า หรือกฎหมายแรงงาน
      </p>
      <p>
        <strong>ข้อจำกัดความรับผิดชอบสำหรับรายชื่อผู้เชี่ยวชาญและตัวช่วย:</strong> รายชื่อผู้เชี่ยวชาญและตัวช่วยใบอนุญาตทำงานบน ThaiHelper เป็นข้อมูลทั่วไปเท่านั้น ThaiHelper ไม่รับรอง รับประกัน หรือยืนยันคุณสมบัติของผู้เชี่ยวชาญที่อยู่ในรายชื่อ ผู้ใช้มีหน้าที่รับผิดชอบในการตรวจสอบคุณสมบัติและตัดสินใจจ้างงานเอง ThaiHelper ไม่รับผิดชอบต่อคุณภาพ ความถูกต้องตามกฎหมาย หรือผลของบริการใดๆ ที่ผู้เชี่ยวชาญที่อยู่ในรายชื่อให้บริการ
      </p>

      <h2>8. การใช้งานที่ห้าม</h2>
      <p>คุณไม่สามารถใช้ ThaiHelper เพื่อ:</p>
      <ul>
        <li>โพสต์ข้อมูลเท็จ ทำให้เข้าใจผิด หรือฉ้อโกง</li>
        <li>คุกคาม ข่มขู่ หรือหมิ่นประมาทผู้ใช้อื่น</li>
        <li>ชักชวนหรือมีส่วนร่วมในกิจกรรมที่ผิดกฎหมาย</li>
        <li>คัดลอก ดึงข้อมูล หรือเผยแพร่เนื้อหาแพลตฟอร์มโดยไม่ได้รับอนุญาต</li>
        <li>ใช้แพลตฟอร์มเพื่อวัตถุประสงค์เชิงพาณิชย์อื่นนอกเหนือจากการหาหรือเสนอบริการในบ้าน</li>
        <li>ประกาศ เสนอ หรือสอบถามเกี่ยวกับตำแหน่งงานที่อยู่นอกประเทศไทย หรือชักชวนให้ไปทำงานในต่างประเทศ</li>
        <li>ขอให้ผู้ช่วยนวดให้แก่ตน หรือขอบริการส่วนตัวหรือบริการที่เกี่ยวกับร่างกายในลักษณะอื่น หรือขอให้ทำงานอื่นนอกเหนือจากงานบ้านที่ระบุไว้ในโปรไฟล์ของผู้ช่วย</li>
      </ul>

      <h2>9. การลบโปรไฟล์</h2>
      <p>
        ThaiHelper ขอสงวนสิทธิ์ในการลบโปรไฟล์หรือรายชื่อใดๆ ได้ตลอดเวลาโดยไม่ต้องแจ้งล่วงหน้า หากเราเชื่อว่ามีการละเมิดข้อกำหนดเหล่านี้ ผู้ให้บริการสามารถขอลบโปรไฟล์ของตนได้ตลอดเวลาโดยติดต่อ <a href="mailto:support@thaihelper.app">support@thaihelper.app</a>
      </p>

      <h2>10. ข้อจำกัดการรับประกัน</h2>
      <p>
        ThaiHelper ให้บริการ "ตามที่เป็น" โดยไม่มีการรับประกันใดๆ ทั้งโดยชัดแจ้งหรือโดยนัย เราไม่รับประกันความพร้อม ความถูกต้อง หรือความสมบูรณ์ของแพลตฟอร์มหรือโปรไฟล์ที่แสดงอยู่ เราไม่รับประกันว่าคุณจะหางานหรือหาผู้ช่วยที่เหมาะสมผ่านแพลตฟอร์ม
      </p>

      <h2>11. ข้อจำกัดความรับผิด</h2>
      <p>
        ในขอบเขตสูงสุดที่กฎหมายอนุญาต ThaiHelper.app และผู้ดำเนินการจะไม่รับผิดชอบต่อข้อพิพาท ปัญหาทางกฎหมาย หรือความเสียหายใดๆ ที่เกิดจากการเชื่อมต่อผ่านแพลตฟอร์ม รวมถึงแต่ไม่จำกัดเพียง:
      </p>
      <ul>
        <li>การไม่สามารถขอใบอนุญาตทำงานหรือวีซ่าสำหรับผู้สมัคร</li>
        <li>การละเมิดกฎหมายแรงงาน กฎหมายตรวจคนเข้าเมือง หรือภาระภาษีโดยผู้ใช้</li>
        <li>การสูญเสีย การบาดเจ็บ การโจรกรรม หรือความเสียหายที่เกิดจากข้อตกลงการจ้างงานหรือบริการ</li>
        <li>ความเสียหายทางอ้อม โดยบังเอิญ พิเศษ หรือเป็นผลสืบเนื่องที่เกิดจากหรือเกี่ยวข้องกับการใช้แพลตฟอร์มนี้</li>
      </ul>

      <h2>12. กฎหมายที่ใช้บังคับ</h2>
      <p>
        ข้อกำหนดเหล่านี้อยู่ภายใต้กฎหมายแห่งราชอาณาจักรไทย ข้อพิพาทใดๆ ที่เกิดจากการใช้แพลตฟอร์มนี้จะอยู่ภายใต้เขตอำนาจศาลที่มีอำนาจในประเทศไทย
      </p>

      <h2>13. การเปลี่ยนแปลงข้อกำหนด</h2>
      <p>
        เราอาจปรับปรุงข้อกำหนดเหล่านี้เป็นครั้งคราว การใช้แพลตฟอร์มต่อหลังจากการเปลี่ยนแปลงถือว่ายอมรับข้อกำหนดใหม่ เราจะแจ้งผู้ใช้ที่ลงทะเบียนเกี่ยวกับการเปลี่ยนแปลงสำคัญผ่าน WhatsApp หรืออีเมล
      </p>

      <h2>14. ติดต่อเรา</h2>
      <p>
        มีคำถามเกี่ยวกับข้อกำหนดเหล่านี้? ติดต่อเราที่:<br />
        <a href="mailto:support@thaihelper.app">support@thaihelper.app</a>
      </p>
    </div>
  );
}
