import { useEffect, createContext, useContext } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Script from 'next/script';
import { Plus_Jakarta_Sans, Manrope, Sarabun, Noto_Sans_Myanmar } from 'next/font/google';
import '../styles/globals.css';
import { getOrganizationSchema, getWebSiteSchema } from '@/components/SEOHead';
import { GA_ID, FB_PIXEL_ID, pageview, fbPageview } from '@/lib/analytics';
import { captureAttribution } from '@/lib/utm';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-headline',
});

// 'cyrillic' is here for /ru. Browsers fetch a subset only when the page
// actually renders glyphs from its unicode-range, so the Latin and Thai
// pages download exactly what they did before — the Cyrillic file is only
// requested by the Russian page. Plus Jakarta Sans (--font-headline) has no
// Cyrillic at all, which is why /ru sets its headings in Manrope instead.
const manrope = Manrope({
  subsets: ['latin', 'cyrillic'],
  weight: ['400', '600', '700'],
  display: 'swap',
  variable: '--font-body',
});

const sarabun = Sarabun({
  subsets: ['thai', 'latin'],
  weight: ['400', '600', '700'],
  display: 'swap',
  variable: '--font-thai',
});

// Burmese has no system font we can rely on. macOS ships Myanmar Sangam MN
// and Windows Myanmar Text, but plenty of the Android phones our Myanmar
// helpers actually use carry either nothing (tofu boxes) or a Zawgyi-era
// font that renders Unicode text with the wrong glyph order. Shipping
// Noto Sans Myanmar ourselves is the only way the Burmese pages read
// correctly on the devices they were translated for.
const notoMyanmar = Noto_Sans_Myanmar({
  subsets: ['myanmar'],
  weight: ['400', '600', '700'],
  display: 'swap',
  variable: '--font-myanmar',
});

// Language context — derived from the Next.js router locale.
// The URL is now the source of truth: `/` is English, `/th/...` is Thai.
// Keep in sync with `i18n.locales` in next.config.js.
export const SUPPORTED_LANGS = ['en', 'th', 'my', 'km', 'lo'];

const LangContext = createContext({ lang: 'en', setLang: () => {} });

export function useLang() {
  return useContext(LangContext);
}

export default function App({ Component, pageProps }) {
  const router = useRouter();
  // Locales the helper funnel is translated into. Anything else — and any
  // page without a block for the active locale — falls back to English.
  const lang = SUPPORTED_LANGS.includes(router.locale) ? router.locale : 'en';

  // setLang now switches the URL locale (which re-renders the page).
  // We use shallow routing where possible so SSG data isn't refetched.
  const setLang = (l) => {
    if (l === lang) return;
    router.push(router.asPath, router.asPath, { locale: l });
  };

  useEffect(() => {
    captureAttribution();

    // One-time migration: visitors who set `th` in the old localStorage-
    // based system before the i18n switch (2026-05-27) get bounced to
    // the /th/ equivalent of whatever page they landed on. Then we
    // delete the key so the bounce only happens once.
    try {
      const saved = localStorage.getItem('th_lang');
      if (saved) {
        localStorage.removeItem('th_lang');
        if (saved === 'th' && router.locale === 'en') {
          router.replace(router.asPath, router.asPath, { locale: 'th' });
        }
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep <html lang> in sync with the active locale.
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Track page views on route change — fires both GA and Meta Pixel
  useEffect(() => {
    if (!GA_ID && !FB_PIXEL_ID) return;
    const handleRouteChange = (url) => {
      if (GA_ID) pageview(url);
      if (FB_PIXEL_ID) fbPageview();
    };
    router.events.on('routeChangeComplete', handleRouteChange);
    return () => router.events.off('routeChangeComplete', handleRouteChange);
  }, [router.events]);

  // Register Service Worker — production only, required for PWA installability + TWA
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);

  return (
    <LangContext.Provider value={{ lang, setLang }}>
      {/* Google Analytics 4 */}
      {GA_ID && (
        <>
          <Script
            strategy="lazyOnload"
            src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
          />
          <Script
            id="ga4-init"
            strategy="lazyOnload"
            dangerouslySetInnerHTML={{
              __html: `
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${GA_ID}', {
                  page_path: window.location.pathname,
                  anonymize_ip: true,
                  cookie_flags: 'SameSite=None;Secure',
                });
              `,
            }}
          />
        </>
      )}

      {/* Meta Pixel — fires PageView on load; subsequent route changes fire
          via fbPageview() in the effect above. Standard events
          (CompleteRegistration, Lead) are fired from the relevant pages via
          fbTrack(). */}
      {FB_PIXEL_ID && (
        <Script
          id="fb-pixel-init"
          strategy="lazyOnload"
          dangerouslySetInnerHTML={{
            __html: `
              !function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
              n.callMethod.apply(n,arguments):n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
              n.queue=[];t=b.createElement(e);t.async=!0;
              t.src=v;s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)}(window, document,'script',
              'https://connect.facebook.net/en_US/fbevents.js');
              fbq('init', '${FB_PIXEL_ID}');
              fbq('track', 'PageView');
            `,
          }}
        />
      )}
      <Head>
        {/* Viewport — critical for mobile rendering */}
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        {/* PWA — installable + Android TWA */}
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#006a62" />
        <meta name="application-name" content="ThaiHelper" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="ThaiHelper" />
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        {/* Global JSON-LD: Organization + WebSite */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            // Same `<` escape as components/SEOHead.jsx — JSON.stringify
            // does not escape `</script>`. Nothing user-controlled reaches
            // these two schemas today, but the two JSON-LD sinks should not
            // drift apart in how safely they serialise.
            __html: JSON.stringify([
              getOrganizationSchema(),
              getWebSiteSchema(),
            ]).replace(/</g, '\\u003c'),
          }}
        />
      </Head>
      {/* Die Sprachklasse MUSS auf dasselbe Element wie die next/font-
          Variablen: eine CSS-Variable gilt nur ab dem Element, das sie
          setzt, und abwärts. Eine Regel auf <html> oder <body> — beide
          liegen darüber — sieht --font-myanmar nicht, und eine
          font-family mit undefinierter var() ist komplett ungültig:
          der Fließtext fiel dadurch auf Times zurück. */}
      <div className={`${plusJakarta.variable} ${manrope.variable} ${sarabun.variable} ${notoMyanmar.variable}${lang === 'my' ? ' lang-my' : ''}`}>
        <Component {...pageProps} />
      </div>
    </LangContext.Provider>
  );
}
