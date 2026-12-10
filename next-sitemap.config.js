// Kept in step with lib/constants/locales.js by hand: that file is an ES
// module and this config is CommonJS, so it cannot be imported here.
// SITE_LOCALES is the list that gets hreflang alternates; ALL_LOCALES is
// every prefix Next.js serves, all of which stay out of <loc>.
const SITE_LOCALES = ['en', 'th', 'my'];
const ALL_LOCALES = ['en', 'th', 'my', 'km', 'lo'];
const SITE = 'https://thaihelper.app';

/** @type {import('next-sitemap').IConfig} */
module.exports = {
  siteUrl: SITE,
  // robots.txt is managed manually in public/robots.txt (see commit
  // 413204b — bot-blocking strategy from the May 2026 Egress overage).
  // next-sitemap was silently overwriting the manual file on every
  // build, undoing the deliberate blocks. Keeping this false so the
  // manual file is the single source of truth.
  generateRobotsTxt: false,
  changefreq: 'weekly',
  priority: 0.7,
  sitemapSize: 5000,

  // Bilingual: Next.js i18n adds /th/ URLs automatically. We add
  // hreflang alternates so search engines know the relationship.
  //
  // CRITICAL: next-sitemap auto-discovers BOTH /foo and /th/foo from the
  // Next.js i18n build output and emits each as a <loc>. Combined with
  // these alternateRefs that prepend `/th` to every path, the /th/foo
  // entries get hreflang alternates pointing at /th/th/foo — a duplicate
  // URL that Google indexed and ranked (GSC showed /th/th/hire/X with
  // real clicks on 2026-06-02). Fix: emit only EN paths as <loc>, with
  // hreflang alternates linking each to its /th/ pendant. Done by
  // excluding /th/* paths below and returning null for them in transform.
  alternateRefs: [
    ...SITE_LOCALES.map((l) => ({
      href: l === 'en' ? SITE : `${SITE}/${l}`,
      hreflang: l,
    })),
    { href: SITE, hreflang: 'x-default' },
  ],

  // Do NOT index auth, dashboard, or user-specific pages.
  // /th and /th/* are excluded too — they're referenced as hreflang
  // alternates on the EN <loc> entries instead (see alternateRefs).
  exclude: [
    '/login',
    '/verify',
    '/profile',
    '/profile/*',
    '/employer-login',
    '/employer-dashboard',
    '/employer-profile',
    '/employer-register',
    '/api/*',
    // Every non-default locale prefix is kept out of <loc>. A fully
    // translated one is carried as an hreflang alternate on the EN entry
    // instead (see alternateRefs); a funnel-only one is not declared at
    // all, because the pages under it render English and claiming
    // otherwise would hand Google a duplicate copy of the whole site.
    // Those are reached from the ads by direct link, which needs no sitemap.
    ...ALL_LOCALES.filter((l) => l !== 'en').flatMap((l) => [`/${l}`, `/${l}/*`]),
  ],

  // Pages that next-sitemap can't discover on its own:
  //   • /directory/<slug>  — slugs live in Supabase (`directory_listings`).
  //   • /blog/<slug>       — new blog posts sometimes miss the sitemap
  //     because a stand-alone `next-sitemap` run (no full `next build`)
  //     works from the previous build output. Parsing content/blog/posts.js
  //     directly ensures every published post shows up on first commit.
  additionalPaths: async (config) => {
    const lastmod = new Date().toISOString();
    const paths = [];

    // 1) Directory listings from Supabase (skips silently if env vars missing).
    try {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (url && key) {
        const { createClient } = require('@supabase/supabase-js');
        const supabase = createClient(url, key);
        const { data, error } = await supabase
          .from('directory_listings')
          .select('slug')
          .eq('status', 'active');
        if (!error && data) {
          for (const row of data) {
            if (!row.slug) continue;
            paths.push({
              loc: `/directory/${row.slug}`,
              changefreq: 'weekly',
              priority: 0.7,
              lastmod,
              alternateRefs: config.alternateRefs,
            });
          }
        }
      }
    } catch (err) {
      console.error('additionalPaths (directory) failed:', err);
    }

    // 2) Blog posts from content/blog/posts.js. Regex-extract slugs from the
    //    ES-module source instead of importing (this config is CommonJS).
    try {
      const fs = require('fs');
      const path = require('path');
      const src = fs.readFileSync(path.join(__dirname, 'content/blog/posts.js'), 'utf8');
      const slugMatches = src.matchAll(/^\s*slug:\s*['"]([a-z0-9-]+)['"]/gm);
      for (const m of slugMatches) {
        paths.push({
          loc: `/blog/${m[1]}`,
          changefreq: 'monthly',
          priority: 0.8,
          lastmod,
          alternateRefs: config.alternateRefs,
        });
      }
    } catch (err) {
      console.error('additionalPaths (blog) failed:', err);
    }

    return paths;
  },

  // Custom priority per page — tells Google what matters most.
  // alternateRefs must be passed through manually: next-sitemap drops
  // the top-level alternateRefs when a custom transform is provided.
  transform: async (config, path) => {
    // Belt-and-suspenders: even with /th/* in exclude, return null here
    // for any /th-prefixed path that slips through. Prevents the
    // /th/th/ alternateRef bug from ever recurring.
    for (const loc of ALL_LOCALES.filter((l) => l !== 'en')) {
      if (path === `/${loc}` || path.startsWith(`/${loc}/`)) {
        return null;
      }
    }
    // /employers-browse got noindex on 2026-06-16 (GSC Soft 404).
    // Keep it out of the sitemap so we don't send Google mixed signals
    // ("visit this URL, but by the way it's noindex").
    if (path === '/employers-browse') {
      return null;
    }
    const lastmod = new Date().toISOString();
    const alternateRefs = config.alternateRefs;
    // /ru is written in Russian whichever locale serves it, so declaring an
    // English and a Thai alternate for it would be a claim about pages that
    // do not exist. It carries no alternateRefs, and the page itself emits no
    // hreflang either (SEOHead suppresses them when canonicalOverride is set).
    if (path === '/ru') {
      return { loc: path, changefreq: 'weekly', priority: 0.7, lastmod };
    }
    // Homepage = highest priority
    if (path === '/') {
      return { loc: path, changefreq: 'daily', priority: 1.0, lastmod, alternateRefs };
    }
    // High-value SEO pages
    if (['/helpers', '/register', '/employers'].includes(path)) {
      return { loc: path, changefreq: 'daily', priority: 0.9, lastmod, alternateRefs };
    }
    // City/category landing pages (SEO gold)
    if (path.startsWith('/hire/')) {
      return { loc: path, changefreq: 'weekly', priority: 0.9, lastmod, alternateRefs };
    }
    // Job pages — the supply side of the same landing-page network, and
    // the only pages on the site a helper searching for work can land on.
    if (path.startsWith('/jobs/')) {
      return { loc: path, changefreq: 'daily', priority: 0.9, lastmod, alternateRefs };
    }
    // Blog posts
    if (path.startsWith('/blog/')) {
      return { loc: path, changefreq: 'monthly', priority: 0.8, lastmod, alternateRefs };
    }
    // Blog index, FAQ, about, press
    if (['/blog', '/faq', '/about', '/press'].includes(path)) {
      return { loc: path, changefreq: 'weekly', priority: 0.8, lastmod, alternateRefs };
    }
    // Legal pages — low priority
    if (['/privacy', '/terms', '/pricing'].includes(path)) {
      return { loc: path, changefreq: 'monthly', priority: 0.3, lastmod, alternateRefs };
    }
    // Default
    return {
      loc: path,
      changefreq: config.changefreq,
      priority: config.priority,
      lastmod,
      alternateRefs,
    };
  },
};
