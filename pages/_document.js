import Document, { Html, Head, Main, NextScript } from 'next/document';
import { SITE_LOCALES } from '../lib/constants/locales';

// Locale-aware <html lang> — uses ctx.locale from Next.js i18n routing.
// Without this, /th/* pages would still render with lang="en" and
// confuse screen readers + AI crawlers that key on the html lang attr.
class MyDocument extends Document {
  static async getInitialProps(ctx) {
    const initialProps = await Document.getInitialProps(ctx);
    return { ...initialProps, locale: ctx.locale || 'en' };
  }

  render() {
    // Jede Sprache, die die Seite wirklich ausliefert — nicht nur th.
    // Stand 10.12.2026 hängt daran mehr als Vorleseprogramme: die
    // burmesischen Schrift- und Zeilenhöhen-Regeln in globals.css
    // greifen über html[lang="my"], und mit lang="en" griffen sie nie.
    const locale = SITE_LOCALES.includes(this.props.locale) ? this.props.locale : 'en';
    return (
      <Html lang={locale}>
        <Head>
          {/* Favicon */}
          <link rel="icon" href="/favicon.ico" sizes="any" />
          <link rel="icon" href="/icon.svg" type="image/svg+xml" />
          <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
          <link rel="manifest" href="/manifest.json" />

          {/* Fonts loaded via next/font in _app.js — self-hosted, no external requests */}

          {/* DNS prefetch for external resources */}
          <link rel="dns-prefetch" href="https://images.unsplash.com" />

          {/* Theme color */}
          <meta name="theme-color" content="#006a62" />

          {/* Bing Webmaster Tools verification */}
          <meta name="msvalidate.01" content="F12409946E0AC671E03AAAD5C5CA679C" />

          {/* Google Search Console verified via HTML file (public/google*.html) */}

          {/* Trustpilot domain verification — paste the token from
              business.trustpilot.com after claiming thaihelper.app,
              then uncomment. See marketing/backlink-pack-2026-06-25.md */}
          {/* <meta name="trustpilot-one-time-domain-verification-id" content="TODO-TRUSTPILOT-TOKEN" /> */}

          {/* Geo meta tags for local SEO */}
          <meta name="geo.region" content="TH" />
          <meta name="geo.placename" content="Thailand" />

          {/* App identification */}
          <meta name="application-name" content="ThaiHelper" />
          <meta name="apple-mobile-web-app-title" content="ThaiHelper" />
          <meta name="apple-mobile-web-app-capable" content="yes" />
          <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        </Head>
        <body>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}

export default MyDocument;
