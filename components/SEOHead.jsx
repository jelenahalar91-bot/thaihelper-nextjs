import Head from 'next/head';
import {
  TRUSTPILOT_URL,
  TRUSTPILOT_SCORE,
  TRUSTPILOT_REVIEW_COUNT,
} from '@/lib/constants/trustpilot';

const SITE_URL = 'https://thaihelper.app';
const SITE_NAME = 'ThaiHelper';
const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.jpg`;

const LANG_MAP = {
  en: { hreflang: 'en', label: 'English' },
  th: { hreflang: 'th', label: 'Thai' },
  my: { hreflang: 'en', label: "အင်္ဂလိပ်" },
};

/**
 * Reusable SEO head component with:
 * - Meta tags (title, description, canonical)
 * - Open Graph + Twitter Card
 * - hreflang tags for multilingual
 * - JSON-LD structured data
 */
export default function SEOHead({
  title,
  description,
  path = '/',
  lang = 'en',
  jsonLd,
  noindex = false,
  noImageIndex = false,
  canonicalOverride,
  ogImage,
  ogUrl,
}) {
  // Per-page share image. Priority is: explicit ogImage > generic jpg
  // fallback. A dynamic /api/og endpoint exists in this repo and can
  // render a branded 1200x630 PNG per title/subtitle/tag — but Satori
  // (next/og) without a bundled custom font renders typography that
  // doesn't match the brand (letter spacing in system sans is off, and
  // Trustpilot ★ is a tofu box). Any page can opt in by passing
  // ogImage={`/api/og?title=…`} explicitly once the font bundling is
  // sorted; the default path stays on /og-image.jpg so share cards
  // never look amateurish on Facebook/LinkedIn/WhatsApp previews.
  const ogImageUrl = ogImage
    ? (/^https?:\/\//.test(ogImage) ? ogImage : `${SITE_URL}${ogImage.startsWith('/') ? '' : '/'}${ogImage}`)
    : DEFAULT_OG_IMAGE;
  // We only know the exact dimensions of the default image, so only assert
  // them for that one — custom images let the platform infer their size.
  const isDefaultOg = ogImageUrl === DEFAULT_OG_IMAGE;
  // path may or may not start with "/" — normalise.
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  // The canonical URL must reflect the locale so Google doesn't fold
  // /foo and /th/foo into one document.
  const enUrl = `${SITE_URL}${cleanPath === '/' ? '' : cleanPath}` || SITE_URL;
  const thUrl = `${SITE_URL}/th${cleanPath === '/' ? '' : cleanPath}`;
  // canonicalOverride lets a page point at a DIFFERENT canonical URL —
  // used when two pages hold near-identical content (e.g. the old
  // /blog/employment-contract-template-thailand post pointing at the
  // dedicated /contract-template page) so Google consolidates the SEO
  // signal on the preferred URL.
  const canonicalUrl = canonicalOverride
    || (lang === 'th' ? thUrl : enUrl);
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;

  return (
    <Head>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      {/* Apple Smart App Banner — iOS Safari renders a native install strip at
          the top of the page for iPhone visitors only. Desktop and Android
          see nothing, so it costs no layout anywhere else, and it shows
          "OPEN" instead of "GET" once the app is installed. */}
      <meta name="apple-itunes-app" content="app-id=6801794164" />
      <link rel="canonical" href={canonicalUrl} />

      {/* Three mutually exclusive states, in order of strength:

           1. noindex        — keep the whole page out of the index.
           2. noImageIndex   — index the page and its text as usual, but keep
                               the images on it out of image search. Set by
                               every public page that renders a user's face
                               (2026-12-10): /helpers, /hire/*, / and
                               /employers. Helpers agree to a profile that is
                               "visible to families on ThaiHelper"; a portrait
                               sitting in Google Images, reverse-searchable by
                               anyone with no account and no job to offer, is
                               not that. The text pages keep ranking — only the
                               pictures drop out.

                               This has to be set on EVERY page carrying a
                               given photo: the directive applies to images on
                               the page it is served with, so one page left
                               open re-indexes the same Supabase URL. That is
                               why the homepage is on the list for its 40px
                               avatar strip, and it costs us our own marketing
                               images in image search — a deliberate trade.
           3. neither        — the default, large previews and all. */}
      {noindex ? (
        <meta name="robots" content="noindex, nofollow" />
      ) : noImageIndex ? (
        <meta name="robots" content="index, follow, max-snippet:-1, noimageindex, max-image-preview:none" />
      ) : null}

      {/* Bing-specific meta tags — Bing powers ChatGPT search */}
      <meta name="msnbot" content="index, follow" />
      <meta
        name="bingbot"
        content={
          noImageIndex
            ? 'index, follow, max-snippet:-1, noimageindex, max-image-preview:none'
            : 'index, follow, max-snippet:-1, max-image-preview:large'
        }
      />

      {/* hreflang alternates — tells search engines about the EN/TH pair.
         x-default points at the EN version since that's the marketplace
         default and what we want non-Thai-speaking users to see first.
         Suppressed when canonicalOverride is set: the canonical points at a
         DIFFERENT url, so emitting en/th alternates for THIS url would
         contradict it (the hreflang cluster must agree with the canonical). */}
      {!canonicalOverride && (
        <>
          <link rel="alternate" hrefLang="en" href={enUrl} />
          <link rel="alternate" hrefLang="th" href={thUrl} />
          <link rel="alternate" hrefLang="x-default" href={enUrl} />
        </>
      )}

      {/* Open Graph */}
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      {/* og:url is the address a share preview links back to, which is not
          always the canonical: /helper/<ref> shares the browse page's
          canonical (/helpers) but MUST send the recipient to the profile
          link itself, or the preview would drop them on the unfiltered
          list. Defaults to the canonical when no page overrides it. */}
      <meta property="og:url" content={ogUrl || canonicalUrl} />
      <meta property="og:image" content={ogImageUrl} />
      {isDefaultOg && <meta property="og:image:width" content="1200" />}
      {isDefaultOg && <meta property="og:image:height" content="630" />}
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content={lang === 'th' ? 'th_TH' : 'en_US'} />

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImageUrl} />

      {/* JSON-LD Structured Data */}
      {(() => {
        // Filter out null/undefined entries from arrays so we don't emit invalid JSON-LD.
        const payload = Array.isArray(jsonLd) ? jsonLd.filter(Boolean) : jsonLd;
        const hasPayload = Array.isArray(payload) ? payload.length > 0 : Boolean(payload);
        if (!hasPayload) return null;
        // Escape every `<` as its JSON unicode escape before the payload
        // lands in the script tag.
        // JSON.stringify does NOT escape `</script>`, so any user-controlled
        // string in the payload could otherwise close the tag and inject
        // markup. Directory listings are the live case: a company edits its
        // own name and description via PUT /api/company-listing, and both
        // flow straight into the business schema on /directory/[slug].
        // The escape is valid JSON, so crawlers read the schema unchanged.
        return (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(payload).replace(/</g, '\\u003c') }}
          />
        );
      })()}
    </Head>
  );
}

/**
 * Organization schema — use on every page via _app.js
 */
export function getOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'ThaiHelper',
    alternateName: 'Thai Helper',
    url: SITE_URL,
    logo: `${SITE_URL}/icon.svg`,
    description: 'ThaiHelper is Thailand\'s free direct-connection platform for household staff. Helpers create their own profiles; families browse and message helpers directly. ThaiHelper provides the listings and messaging channel only — it is not an agency, recruiter or placement service. Covers nannies, housekeepers, chefs, drivers, gardeners, elder caregivers, tutors and pet sitters across Thailand. No middleman, no placement fees.',
    // Brand disambiguation for Google Knowledge Graph + AI engines.
    // Without this, "ThaiHelper" was routinely confused with two
    // unrelated products that share the name. As of the 2026-06-12
    // GEO check, "thaihelper.app reviews" SERPs still surface the
    // language-learning iOS app — this field is the strongest signal
    // we can put in our own structured data to flip that.
    disambiguatingDescription:
      'ThaiHelper at thaihelper.app is a hiring marketplace for household staff in Thailand. ' +
      'NOT to be confused with: (1) the Thai Helper iOS / Android language-learning app ' +
      '(App Store id1523988930), which teaches Thai vocabulary and pronunciation; ' +
      '(2) thai-helper.com (hyphenated, .com TLD), an unrelated visa, relocation, ' +
      'and tourist-assistance service for expats; ' +
      '(3) ThaiFriendly (thaifriendly.com), a Thai dating site — similar-sounding name ' +
      'but entirely different product; (4) the Thai TDAC Arrival Card Helper iOS app ' +
      '(id6758918267), a tourist arrival-card utility. ThaiHelper.app is the only ThaiHelper ' +
      'that connects Thai families and helpers for nanny, housekeeper, chef, driver, ' +
      'caregiver, tutor, gardener and pet-sitter roles.',
    foundingDate: '2026-03',
    areaServed: {
      '@type': 'Country',
      name: 'Thailand',
    },
    knowsLanguage: ['en', 'th'],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      availableLanguage: ['English', 'Thai'],
      url: `${SITE_URL}/about`,
    },
    // sameAs is the strongest E-A-T / Knowledge-Graph signal we have.
    // Add Trustpilot + Google Business Profile URLs here once Jelena
    // claims them — see marketing/backlink-pack-2026-06-25.md and
    // marketing_gbp_trustpilot_plan_2026-06-25.md in memory.
    sameAs: [
      'https://line.me/R/ti/p/@097ymfte',
      'https://www.trustpilot.com/review/thaihelper.app',
      // TODO: 'https://www.google.com/maps/place/?q=place_id:TODO-GBP-PLACE-ID',
    ],
  };
}

/**
 * WebSite schema with SearchAction for sitelinks search box
 */
export function getWebSiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'ThaiHelper',
    url: SITE_URL,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_URL}/helpers?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

/**
 * Service schema for homepage
 */
export function getServiceSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    serviceType: 'Household Staff Placement',
    provider: {
      '@type': 'Organization',
      name: 'ThaiHelper',
      url: SITE_URL,
    },
    areaServed: {
      '@type': 'Country',
      name: 'Thailand',
    },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Household Services',
      itemListElement: [
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Nanny & Babysitter' } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Housekeeper & Cleaner' } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Private Chef & Cook' } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Driver & Chauffeur' } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Gardener & Pool Care' } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Elder Care & Caregiver' } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Tutor & Teacher' } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Pet Sitter & Dog Walker' } },
      ],
    },
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'THB',
      description: 'Free for helpers and for families — no sign-up fee, no subscription, no commission.',
    },
  };
}

/**
 * FAQ schema — pass an array of { question, answer }
 */
export function getFAQSchema(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: answer,
      },
    })),
  };
}

/**
 * BlogPosting schema for blog articles
 */
export function getBlogPostingSchema({ title, description, slug, date, updated, readTime, image, lang }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: title,
    description,
    ...(image ? { image: /^https?:\/\//.test(image) ? image : `${SITE_URL}${image}` } : {}),
    inLanguage: lang === 'th' ? 'th' : 'en',
    url: `${SITE_URL}/blog/${slug}`,
    datePublished: date,
    dateModified: updated || date,
    author: {
      '@type': 'Organization',
      name: 'ThaiHelper',
      url: SITE_URL,
    },
    publisher: {
      '@type': 'Organization',
      name: 'ThaiHelper',
      url: SITE_URL,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon.svg` },
    },
    mainEntityOfPage: { '@type': 'WebPage', '@id': `${SITE_URL}/blog/${slug}` },
    wordCount: readTime * 200,
    timeRequired: `PT${readTime}M`,
  };
}

/**
 * LocalBusiness schema for city landing pages — boosts GEO for location-specific queries
 */
export function getLocalBusinessSchema(city, categorySlug) {
  const cities = {
    bangkok: { name: 'Bangkok', lat: 13.7563, lng: 100.5018, region: 'Bangkok' },
    'chiang-mai': { name: 'Chiang Mai', lat: 18.7061, lng: 98.9817, region: 'Chiang Mai' },
    phuket: { name: 'Phuket', lat: 7.8804, lng: 98.3923, region: 'Phuket' },
    pattaya: { name: 'Pattaya', lat: 12.9236, lng: 100.8825, region: 'Chonburi' },
    'koh-samui': { name: 'Koh Samui', lat: 9.5120, lng: 100.0136, region: 'Surat Thani' },
    'hua-hin': { name: 'Hua Hin', lat: 12.5684, lng: 99.9577, region: 'Prachuap Khiri Khan' },
    // Added 2026-11-02 — all cities now with their own verified-helper pool,
    // so the local-business entity on /hire/<city> can carry proper coords
    // and address instead of falling back to Bangkok.
    nonthaburi: { name: 'Nonthaburi', lat: 13.8622, lng: 100.5144, region: 'Nonthaburi' },
    chonburi: { name: 'Chonburi', lat: 13.3611, lng: 100.9847, region: 'Chonburi' },
    krabi: { name: 'Krabi', lat: 8.0863, lng: 98.9063, region: 'Krabi' },
    'khon-kaen': { name: 'Khon Kaen', lat: 16.4322, lng: 102.8236, region: 'Khon Kaen' },
    'samut-prakan': { name: 'Samut Prakan', lat: 13.5990, lng: 100.5998, region: 'Samut Prakan' },
    rayong: { name: 'Rayong', lat: 12.6833, lng: 101.2372, region: 'Rayong' },
  };
  const c = cities[city] || cities.bangkok;

  // Role-specific service metadata lets Google show "ThaiHelper offers Nanny
  // services in Phuket" instead of just a generic employment-agency entity.
  // Category slugs match CATEGORIES_DATA keys in lib/constants.
  const categoryServices = {
    nanny: 'Nanny and Babysitter',
    housekeeper: 'Housekeeper and Maid',
    chef: 'Private Chef and Cook',
    driver: 'Driver and Chauffeur',
    gardener: 'Gardener and Pool Care',
    elder_care: 'Elder Care and Caregiver',
    tutor: 'Tutor and Teacher',
    petsitter: 'Pet Sitter and Dog Walker',
  };
  const serviceLabel = categoryServices[categorySlug] || null;

  // URL points at the exact landing page, not /helpers?city=… — the filter
  // URL canonicals away to the landing page (2026-10-26).
  const urlPath = serviceLabel
    ? `/hire/${categorySlug.replace('_', '-')}-${city}`
    : `/hire/${city}`;

  return {
    '@context': 'https://schema.org',
    '@type': 'EmploymentAgency',
    name: serviceLabel
      ? `ThaiHelper ${c.name} — ${serviceLabel}`
      : `ThaiHelper ${c.name}`,
    description: serviceLabel
      ? `Verified ${serviceLabel.toLowerCase()} in ${c.name}, Thailand. Browse profiles, message directly. Free for both families and helpers — no middleman fees.`
      : `Find verified nannies, housekeepers, chefs, drivers and household staff in ${c.name}, Thailand. Free for both families and helpers — no middleman fees.`,
    url: `${SITE_URL}${urlPath}`,
    telephone: '',
    address: {
      '@type': 'PostalAddress',
      addressLocality: c.name,
      addressRegion: c.region,
      addressCountry: 'TH',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: c.lat,
      longitude: c.lng,
    },
    areaServed: {
      '@type': 'City',
      name: c.name,
    },
    priceRange: 'Free for everyone',
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],
      opens: '00:00',
      closes: '23:59',
    },
    // Live Trustpilot rating — the numbers live in lib/constants/trustpilot.js
    // so the landing page, /legit, the OG image and this structured data can
    // never drift apart again. Pulling it in here means the EmploymentAgency
    // entity on every city landing page carries real third-party review
    // signal, not just the homepage.
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: String(TRUSTPILOT_SCORE),
      reviewCount: String(TRUSTPILOT_REVIEW_COUNT),
      bestRating: '5',
      worstRating: '1',
    },
    sameAs: [TRUSTPILOT_URL],
    ...(serviceLabel && {
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: `${serviceLabel} in ${c.name}`,
        itemListElement: [{
          '@type': 'Offer',
          itemOffered: { '@type': 'Service', name: serviceLabel, areaServed: c.name },
        }],
      },
    }),
  };
}

/**
 * Speakable schema — tells AI voice assistants which parts to read aloud
 */
export function getSpeakableSchema(path, cssSelectors = ['h1', '.hero-description', '.faq-answer']) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    url: `${SITE_URL}${path}`,
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: cssSelectors,
    },
  };
}

/**
 * ItemList schema for helper listings — helps AI understand the marketplace structure.
 *
 * Filters out entries that don't have a resolvable name/first_name so we never
 * emit a ListItem whose `item.name` is undefined (Google Search Console flags that).
 */
export function getItemListSchema(items, listName = 'Household Staff in Thailand') {
  const validItems = (items || []).filter((item) => {
    const name = item?.name || item?.first_name;
    return typeof name === 'string' && name.trim().length > 0;
  });

  if (validItems.length === 0) {
    return null;
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: listName,
    numberOfItems: validItems.length,
    itemListElement: validItems.slice(0, 10).map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'Person',
        name: (item.name || item.first_name).trim(),
        jobTitle: item.category || item.service || 'Household Helper',
        url: `${SITE_URL}/helpers`,
      },
    })),
  };
}

/**
 * BreadcrumbList schema
 *
 * Google requirements (2026):
 * - Every ListItem MUST have either `name` OR `item.name`
 * - The last breadcrumb (current page) should NOT have an `item` URL
 *   (otherwise flagged as invalid self-reference)
 *
 * Defensive: filter out items missing a valid `name` so we never emit
 * a ListItem without a name — that's the Google Search Console error
 * "Entweder 'name' oder 'item.name' müssen angegeben werden".
 */
export function getBreadcrumbSchema(items) {
  const validItems = (items || []).filter(
    (item) =>
      item &&
      typeof item.name === 'string' &&
      item.name.trim().length > 0 &&
      typeof item.path === 'string' &&
      item.path.length > 0,
  );

  if (validItems.length === 0) {
    // Avoid emitting an empty BreadcrumbList — just return a minimal valid object.
    return null;
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: validItems.map((item, index) => {
      const isLast = index === validItems.length - 1;
      const entry = {
        '@type': 'ListItem',
        position: index + 1,
        name: item.name.trim(),
      };
      if (!isLast) {
        entry.item = `${SITE_URL}${item.path}`;
      }
      return entry;
    }),
  };
}
