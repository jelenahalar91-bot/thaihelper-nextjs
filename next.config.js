const { withSentryConfig } = require('@sentry/nextjs');

// Hostname of the Supabase project this build talks to, for the image
// allow-list below. Falls back to the previous wildcard if the variable is
// not set, so a misconfigured build degrades to the old behaviour instead of
// serving a page with no photographs on it.
const SUPABASE_IMAGE_HOST = (() => {
  try {
    const u = process.env.NEXT_PUBLIC_SUPABASE_URL;
    return u ? new URL(u).hostname : '**.supabase.co';
  } catch {
    return '**.supabase.co';
  }
})();

// Content-Security-Policy. ENFORCING since 2026-10-14; it spent sixteen days
// in report-only first, and that was not ceremony — the run turned up exactly
// one real violation, the Meta Pixel posting to facebook.com/tr/, which an
// eagerly-enforced policy would have broken without anyone noticing until the
// conversion numbers went flat.
//
// Checked before flipping: the live console on /, /employer-register and
// /helpers reported that one violation and nothing else, and every other
// external host in the codebase is either a link (App Store, LINE, WhatsApp,
// Trustpilot) or a server-side call (LINE API, Google Translate, Expo) —
// neither of which CSP governs. One AWS endpoint showed up in the console and
// is deliberately NOT allowlisted: it appears nowhere in this repo and comes
// from a browser extension, and a policy that waves through unknown hosts is
// not a policy.
//
// The site had every other security header but no CSP — the one layer that
// would have neutered a JSON-LD injection instead of merely surviving it.
// Enforcing a wrong policy on a live marketplace breaks analytics, Turnstile
// or the whole page silently, so this reports violations to the browser
// console for a week or two and gets promoted to the enforcing header name
// (drop the `-Report-Only` suffix below) once the console stays clean on
// /, /helpers, /register, /login, /employer-dashboard and /directory/*.
//
// 'unsafe-inline' in script-src is unavoidable for now: GA4 and the Meta
// Pixel are injected as inline <Script> blocks in _app.js, as is Next's own
// hydration bootstrap. Dropping it needs per-request nonces, which the Pages
// Router can't do from a static header. The allowlist still shuts out every
// third-party host we don't name.
const CSP_DIRECTIVES = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://connect.facebook.net https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co https://images.unsplash.com https://www.facebook.com https://www.google.com https://www.google.co.th https://www.googletagmanager.com https://region1.google-analytics.com",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co https://www.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://connect.facebook.net https://*.sentry.io https://challenges.cloudflare.com",
  "frame-src https://challenges.cloudflare.com https://www.facebook.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "base-uri 'self'",
  // www.facebook.com is the Meta Pixel: it POSTs a form to /tr/ for its
  // standard events. Found by the report-only run, which is the whole reason
  // the policy spent two weeks in report-only — enforcing the stricter
  // version would have silently killed conversion tracking.
  "form-action 'self' https://www.facebook.com",
  "object-src 'none'",
  "frame-ancestors 'none'",
].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // Bilingual: English at the root (/), Thai under /th/. localeDetection
  // is disabled so visitors aren't auto-redirected based on browser
  // Accept-Language — the LangSwitcher gives explicit control instead.
  i18n: {
    // en/th/my serve the whole site. km/lo (Khmer, Lao) were added
    // 2026-10-05 for the MOU helper campaign: Thailand only issues household
    // work permits to nationals of Myanmar, Laos and Cambodia, and most of
    // them read neither Thai nor English — 111 of our 117 Myanmar helpers
    // speak Burmese, only 45 speak Thai. km/lo still cover the HELPER funnel
    // only (landing + registration); every other page falls back to English
    // via `T[lang] || T.en`, which is why that fallback is now mandatory.
    //
    // Burmese outgrew that on 2026-12-10: every page carries a `my` block,
    // and family job texts are stored translated too (job_description_my).
    // See lib/constants/locales.js — SITE_LOCALES is what the switcher, the
    // hreflang tags and the sitemap promise, and it is the list to edit.
    //
    // localeDetection stays false: nobody is auto-routed by browser language,
    // so a helper who registered in Burmese still lands on the English page
    // unless she picks Burmese or follows a /my link.
    locales: ['en', 'th', 'my', 'km', 'lo'],
    defaultLocale: 'en',
    localeDetection: false,
  },

  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        // Supabase Storage public URLs — running them through Next.js
        // Image lets Vercel's CDN absorb the bandwidth (free 100 GB/mo)
        // instead of hammering Supabase egress (free 5 GB/mo). Bots
        // scraping /helpers now hit Vercel for compressed WebPs, not
        // 2-5 MB originals on Supabase.
        //
        // OUR project, not every Supabase project. This used to read
        // '**.supabase.co', which matched any subdomain — measured on
        // 2026-11-18: a request naming a stranger's project passed the
        // allow-list and was only stopped by DNS, which means the optimiser
        // would happily have fetched, resized and CDN-cached images from any
        // Supabase account on the internet, on our bandwidth and our CPU.
        // Nothing was being abused; the door was simply wider than the room.
        //
        // Read from the env so it cannot drift from the project the app talks
        // to. If the variable is missing at build time we keep the old
        // wildcard rather than silently breaking every photo on the site.
        protocol: 'https',
        hostname: SUPABASE_IMAGE_HOST,
      },
    ],
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256],
    // Cache optimised images on Vercel's CDN for 30 days — once the
    // first user hits an (image, size) combo, every subsequent fetch
    // for the next 30 days bypasses both Supabase AND our function.
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },

  // Security & caching headers
  async headers() {
    return [
      {
        // `locale: false` is required when i18n is configured — otherwise
        // Next auto-prefixes the source with each locale (so `/(.*)` becomes
        // `/en/(.*)` and `/th/(.*)`), and the bare root URL `/` (which
        // internally rewrites to `/en`) stops matching. Without this flag,
        // /login, /th/login, /api/* all kept their security headers but
        // the homepage `/` dropped X-Frame-Options, nosniff, etc. after
        // the Next 16 upgrade.
        source: '/:path*',
        locale: false,
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Content-Security-Policy', value: CSP_DIRECTIVES },
        ],
      },
      {
        // Static assets: long-lived cache
        source: '/images/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/_next/static/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        // Fonts
        source: '/fonts/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
    ];
  },

  // Rewrites
  async rewrites() {
    return [
      {
        // Shareable address for a single helper profile. /helpers opens
        // profiles in a modal, so there was no URL a family could send to
        // each other — this gives one, without a second page that would
        // duplicate the browse page's SSR, its card privacy rules and the
        // profile layout. The browse page reads ?helper=<ref>, renders that
        // profile open on arrival and emits its share preview.
        //
        // A rewrite, not a redirect: the recipient keeps the clean
        // /helper/<ref> in the address bar, which is the link they'll
        // forward on. The canonical still points at /helpers (see
        // canonicalPath in pages/helpers.js), so these URLs don't compete
        // in search.
        source: '/helper/:ref',
        destination: '/helpers?helper=:ref',
      },
      {
        // Profile photos. The route lives at /api/p/ because it is an API
        // route; the address written into helper_profiles.photo_url is the
        // short one, because that string is what ends up in page source, in
        // the native app and in Google's image index, and it should read
        // like part of the site rather than like plumbing.
        //
        // See pages/api/p/[...path].js for why photos stopped being served
        // from the Supabase address at all.
        source: '/p/:path*',
        destination: '/api/p/:path*',
      },
    ];
  },

  // Redirects
  async redirects() {
    // Short links for marketing channels — keep them <= 5 chars after the slash
    // so they're easy to type into a Facebook comment. Each one preserves UTM
    // attribution via the destination query string, so analytics still work.
    const helperLinks = [
      { src: '/fb',  campaign: 'jobseekers' },
      { src: '/bk',  campaign: 'bangkok-jobs' },
      { src: '/cm',  campaign: 'chiangmai-jobs' },
      { src: '/pt',  campaign: 'pattaya-jobs' },
      { src: '/ph',  campaign: 'phuket-jobs' },
      { src: '/ks',  campaign: 'samui-jobs' },
      // Added 2026-10-05 for the resort-province helper push. Supply is
      // thinnest exactly here: 20 helpers for 17 Hua Hin families (1.2 each)
      // against 463 for 87 in Bangkok (5.3). See marketing/fb-ads-thai-south-2026-10.md.
      { src: '/hh',  campaign: 'huahin-jobs' },
      { src: '/kb',  campaign: 'krabi-jobs' },
      { src: '/bm',  campaign: 'burmese-jobs' },
      { src: '/cg',  campaign: 'caregiver-jobs' },
    ].map(({ src, campaign }) => ({
      source: src,
      destination: `/register?utm_source=facebook&utm_medium=comment&utm_campaign=${campaign}`,
      permanent: false,
    }));

    const familyLinks = [
      { src: '/fam',    campaign: 'family-search' },
      { src: '/fam-nn', campaign: 'family-nanny' },
      { src: '/fam-hk', campaign: 'family-housekeeper' },
      { src: '/fam-cg', campaign: 'family-caregiver' },
    ].map(({ src, campaign }) => ({
      source: src,
      destination: `/employers?utm_source=facebook&utm_medium=comment&utm_campaign=${campaign}`,
      permanent: false,
    }));

    // Group-post shortlinks — land on the homepage so both helpers and
    // families can self-select. utm_medium=group-post distinguishes these
    // from the comment shortlinks above.
    const groupPostLinks = [
      { src: '/fbg', campaign: 'bangkok-may-2026' },
    ].map(({ src, campaign }) => ({
      source: src,
      destination: `/?utm_source=facebook&utm_medium=group-post&utm_campaign=${campaign}`,
      permanent: false,
    }));

    // Expat-group posts targeting families → land directly on /employers.
    // Two variants so we can A/B which post wording converts better.
    const expatGroupEmployerLinks = [
      { src: '/fbe1', campaign: 'expat-2026-05-p1' }, // empathy hook variant
      { src: '/fbe2', campaign: 'expat-2026-05-p2' }, // direct-value variant
    ].map(({ src, campaign }) => ({
      source: src,
      destination: `/employers?utm_source=facebook&utm_medium=group-post&utm_campaign=${campaign}`,
      permanent: false,
    }));

    // Family group-posts that invite browsing → land directly on /helpers
    // (the public profile grid) so the "browse without signing up" promise
    // in the post is one click away.
    const familyBrowseGroupLinks = [
      { src: '/fbp', campaign: 'phuket-nanny-2026-05' }, // Phuket nanny/housekeeping group
    ].map(({ src, campaign }) => ({
      source: src,
      destination: `/helpers?utm_source=facebook&utm_medium=group-post&utm_campaign=${campaign}`,
      permanent: false,
    }));

    const shortlinks = [...helperLinks, ...familyLinks, ...groupPostLinks, ...expatGroupEmployerLinks, ...familyBrowseGroupLinks];

    return [
      {
        // Old confirmation emails linked to /inbox, but messaging lives in /profile (tab "Messages").
        // Keeps old email links working and removes the GSC 404.
        source: '/inbox',
        destination: '/profile',
        permanent: true,
      },
      {
        // Deleted 2026-11-02: /blog/filipino-helpers-thailand-guide. The post
        // was repivoted on 2026-10-05 from "household Filipino helpers" to
        // "Filipino tutors + teachers" (the only legally sponsorable route),
        // but 62 days later still zero impressions on the target queries. The
        // query cluster is dominated by agencies (Home Staff International,
        // Kiidu, Ayasan, Madawa) + Facebook groups. Collapse the signal into
        // the oldest, strongest Legal/work-permit URL, same destination that
        // the Myanmar MOU3 post's canonical already points at.
        source: '/blog/filipino-helpers-thailand-guide',
        destination: '/blog/work-permits-foreign-helpers-thailand',
        permanent: true,
      },
      {
        // Deleted 2026-11-02: /guide/hire-a-filipino-nanny-in-thailand. Same
        // reason — 62 days of zero impressions on `filipino nanny bangkok`
        // and sibling queries. The guide was already honestly framed ("a
        // private family cannot obtain a work permit for a Filipino nanny")
        // but Google never surfaced it. Query cluster is strategically dead
        // for us; signal collapses into the same work-permit destination.
        source: '/guide/hire-a-filipino-nanny-in-thailand',
        destination: '/blog/work-permits-foreign-helpers-thailand',
        permanent: true,
      },
      {
        // /th/th/* → /th/* (permanent 301). Cleans up the duplicate-prefix bug
        // introduced by next-sitemap on 2026-05-27 and crawled by Google on
        // 2026-05-28 before the fix went live on 2026-06-02. As of 2026-06-08
        // GSC still lists 61 of these URLs as "Alternative page with proper
        // canonical tag" — the canonical already points to the right /th/-URL,
        // but the duplicate is still in the index. A 301 collapses the two
        // permanently and tells Google to drop the /th/th/ variant.
        //
        // locale: false is required when i18n is configured, otherwise Next
        // prefixes the source pattern with each locale and the match breaks.
        source: '/th/th/:path*',
        destination: '/th/:path*',
        permanent: true,
        locale: false,
      },
      ...shortlinks,
    ];
  },

  // Compress output
  compress: true,

  // Optimize production builds
  poweredByHeader: false,
}

module.exports = withSentryConfig(nextConfig, {
  // Suppress source map upload warnings when SENTRY_AUTH_TOKEN is not set
  silent: true,
  // Don't widen the Next.js bundle with Sentry webpack plugin in dev
  disableServerWebpackPlugin: process.env.NODE_ENV !== 'production',
  disableClientWebpackPlugin: process.env.NODE_ENV !== 'production',
})
