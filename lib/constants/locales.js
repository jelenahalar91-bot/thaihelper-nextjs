/**
 * Which locales are translated how far.
 *
 * `next.config.js` serves all five (en/th/my/km/lo) — that is a routing
 * fact, not a promise about content. These two lists are the promise, and
 * three separate things read them:
 *
 *   • the language switcher, which must not offer a language that renders
 *     as English the moment you pick it;
 *   • SEOHead's hreflang alternates and canonical;
 *   • next-sitemap's alternateRefs (duplicated there — see the note in
 *     next-sitemap.config.js, which is CommonJS and cannot import this).
 *
 * A locale belongs in SITE_LOCALES only once EVERY page's `T` object has a
 * block for it. Until then it belongs in FUNNEL_LOCALES at most: declaring
 * an hreflang alternate for a page that is actually English invites Google
 * to index a duplicate of the whole site, and offering it in the switcher
 * promises a translation we do not have.
 */

// Translated across the whole site. Burmese joined on 2026-12-10: every T
// object on every page now carries a `my` block (2.083 strings, checked by
// back-translation), so the switcher, the hreflang tags and the sitemap may
// all promise it.
export const SITE_LOCALES = ['en', 'th', 'my'];

// Translated on the helper funnel only (landing + registration). Added
// 2026-10-05 for the MOU campaign: Thailand issues household work permits
// only to nationals of Myanmar, Laos and Cambodia, and most of them read
// neither Thai nor English.
export const FUNNEL_LOCALES = ['en', 'th', 'my', 'km', 'lo'];

// URL prefix for a locale. The default locale is served from the bare root.
export const localePath = (locale) => (locale === 'en' ? '' : `/${locale}`);
