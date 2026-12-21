/**
 * Modal showing a helper's full public profile.
 *
 * Opened from the conversation header so employers can quickly review
 * who they're chatting with without navigating away. The parent passes
 * a `helper` object already loaded from /api/helpers (employer-dashboard
 * has the full list in state, so no extra fetch needed).
 *
 * All raw database values (skills, rate, category, experience, languages)
 * are mapped to human-readable labels using the shared constants.
 *
 * Props:
 *   helper: full helper object from /api/helpers (public shape, no contacts)
 *   onClose: () => void
 *   t: translations from the parent page (employer-dashboard)
 *   lang: current language ('en' | 'th')
 */

import { useEffect, useState } from 'react';
import Image from 'next/image';
import {
  CATEGORIES,
  SKILLS_BY_CATEGORY,
  RATES,
  LANGUAGES,
} from '../../lib/constants/categories';
import { formatDurations } from '@/lib/constants/durations';
import { formatCity, formatAdditionalCities } from '../../lib/constants/cities';
import { relativeTime } from '../../lib/recent-helpers-display';
import { SUPABASE_IMAGE_OPTIMIZER_DISABLED } from '../../lib/utils';
import { StarRatingDisplay } from '../StarRating';
import PhotoLightbox from '../PhotoLightbox';
import { helperShareUrl, shareCopy, shareOrCopyLink } from '../../lib/share-profile';
import RateForm from '../RateForm';
import { readableText } from '@/lib/recent-helpers-display';

// ─── Label helpers ──────────────────────────────────────────────────────────

function getCategoryLabel(slugOrCsv, lang = 'en') {
  if (!slugOrCsv) return '';
  // Handle multi-category strings ("nanny, housekeeper") by translating
  // each slug separately and joining with " · ".
  const slugs = String(slugOrCsv).split(/[,]+/).map(s => s.trim()).filter(Boolean);
  return slugs
    .map(slug => {
      const cat = CATEGORIES.find(c => c.value === slug);
      return cat ? (cat[lang] || cat.en) : slug;
    })
    .join(' · ');
}

function getSkillLabels(skillsStr, category, lang = 'en') {
  if (!skillsStr) return [];
  const slugs = skillsStr.split(',').map(s => s.trim()).filter(Boolean);
  // Build a skill pool from every category the helper picked, so skills
  // get matched even when the helper is multi-category.
  const cats = String(category || '').split(/[,]+/).map(c => c.trim()).filter(Boolean);
  const pool = cats.flatMap(c => SKILLS_BY_CATEGORY[c] || []);
  // Also check all categories in case skills don't match the current category
  const allSkills = Object.values(SKILLS_BY_CATEGORY).flat();

  return slugs.map(slug => {
    const match = pool.find(s => s.value === slug) || allSkills.find(s => s.value === slug);
    return match ? (match[lang] || match.en) : slug;
  });
}

function getRateLabel(rateVal, lang = 'en') {
  if (!rateVal) return '';
  const rate = RATES.find(r => r.value === rateVal);
  return rate ? (rate[lang] || rate.en) : rateVal;
}

function getLanguageLabels(langStr) {
  if (!langStr) return '';
  const slugs = langStr.split(',').map(s => s.trim()).filter(Boolean);
  return slugs.map(slug => {
    const match = LANGUAGES.find(l => l.value === slug);
    return match ? match.label : slug;
  }).join(', ');
}

const EXP_MAP = {
  en: { '0': 'Less than 1 year', '1': '1–2 years', '3': '3–5 years', '6': '6–10 years', '10': '10+ years' },
  th: { '0': 'น้อยกว่า 1 ปี', '1': '1–2 ปี', '3': '3–5 ปี', '6': '6–10 ปี', '10': '10+ ปี' },
  my: { '0': "၁ နှစ်အောက်", '1': "၁–၂ နှစ်", '3': "၃–၅ နှစ်", '6': "၆–၁၀ နှစ်", '10': "၁၀ နှစ်ကျော်" },
};

function getExperienceLabel(exp, lang = 'en') {
  if (!exp) return '';
  const map = EXP_MAP[lang] || EXP_MAP.en;
  return map[String(exp)] || `${exp} years`;
}

const REL_LABELS = {
  employer: '👔 Former Employer',
  colleague: '🤝 Colleague',
  trainer: '🎓 Trainer',
  other: '📋 Reference',
};

// ─── Component ──────────────────────────────────────────────────────────────

// Why an employer cannot rate yet, in their own words. Each of these is a
// state the server can return from checkEligibility — see /api/ratings.
const RATE_NUDGE = {
  not_messaged: {
    en: 'You can leave a rating once you and the helper have messaged each other.',
    th: 'คุณจะให้คะแนนได้เมื่อคุณกับผู้ช่วยได้ส่งข้อความถึงกันแล้ว',
    my: "သင်နှင့် အကူအညီပေးသူ အပြန်အလှန် မက်ဆေ့ချ်ပို့ပြီးသည်နှင့် အဆင့်သတ်မှတ်ချက် ချန်ထားခဲ့နိုင်ပါသည်။",
  },
  too_few_messages: {
    en: 'You can leave a rating once you have really talked — a few messages each way.',
    th: 'คุณจะให้คะแนนได้เมื่อได้พูดคุยกันจริง ๆ คือมีข้อความหลายข้อความจากทั้งสองฝ่าย',
    my: "တကယ်စကားပြောပြီးသည်နှင့် အဆင့်သတ်မှတ်ချက်ချန်ထားခဲ့နိုင်သည် — တစ်ဖက်လျှင် မက်ဆေ့ချ်အနည်းငယ်။",
  },
  too_recent: {
    en: 'You can leave a rating a day after your conversation starts.',
    th: 'คุณจะให้คะแนนได้หนึ่งวันหลังจากเริ่มการสนทนา',
    my: "စကားဝိုင်းစတင်ပြီး တစ်ရက်အကြာမှာ အဆင့်သတ်မှတ်ချက်ချန်ထားနိုင်ပါတယ်။",
  },
};

export default function HelperProfileModal({ helper, onClose, t, lang = 'en', footerCta = null }) {
  const [references, setReferences] = useState([]);
  const [refsLoading, setRefsLoading] = useState(true);
  const [certDocs, setCertDocs] = useState([]);
  // Photo being shown full size — the profile photo or a revealed
  // certificate scan. null means the overlay is closed.
  const [lightbox, setLightbox] = useState(null);
  // Certificates are shown clear to every logged-in employer from the
  // moment the modal opens. The earlier "blur until first message"
  // gating was removed on 2026-06-05 — being able to verify
  // qualifications upfront is the core value an employer comes here
  // for, and the messaging-API contact wall is what protects helpers
  // from cold harvesting (only authenticated employers reach here).
  const [certsRevealed] = useState(true);
  const [certsLoading, setCertsLoading] = useState(true);

  // Sharing one profile with the person who isn't at the screen. Families
  // decide together, and before this the only way to carry a profile into
  // that conversation was a screenshot — /helpers has no per-profile URL in
  // the address bar, because profiles open in this modal. See
  // lib/share-profile.js for the link it builds.
  //
  // `shareNote` replaces the button label for a moment when there was no OS
  // share sheet and the link went to the clipboard instead — otherwise a
  // click looks like it did nothing at all.
  const [shareNote, setShareNote] = useState(null);
  useEffect(() => {
    if (!shareNote) return;
    const timer = setTimeout(() => setShareNote(null), 2200);
    return () => clearTimeout(timer);
  }, [shareNote]);

  // Ratings: list of public reviews + whether the current user (an
  // employer) is eligible to leave a rating. Loaded on open and
  // refetched after a successful submit so the list updates without
  // closing/reopening the modal.
  const [reviews, setReviews] = useState([]);
  const [canRate, setCanRate] = useState(false);
  const [cannotRateReason, setCannotRateReason] = useState(null);
  const [myRating, setMyRating] = useState(null);
  const [ratingsLoading, setRatingsLoading] = useState(true);
  // Reviews exist but are still below the public threshold. The API sends
  // the count and the threshold so this copy never drifts from the server.
  const [pendingReviewCount, setPendingReviewCount] = useState(0);
  const [minPublicReviews, setMinPublicReviews] = useState(3);
  // Aggregate computed from the local reviews so the modal stays in
  // sync after submit (helper.ratingAvg/Count come from props and are
  // stale once we POST a new rating). Falls back to prop values on first
  // render while reviews are still loading.
  const ratingCount = reviews.length || helper?.ratingCount || 0;
  const ratingAvg = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.stars, 0) / reviews.length
    : (helper?.ratingAvg ?? null);

  async function loadRatings() {
    if (!helper?.ref) { setRatingsLoading(false); return; }
    try {
      const res = await fetch(`/api/ratings?helper=${encodeURIComponent(helper.ref)}`);
      if (res.ok) {
        const data = await res.json();
        setReviews(data.reviews || []);
        setCanRate(!!data.canRate);
        setCannotRateReason(data.cannotRateReason || null);
        setMyRating(data.myRating || null);
        setPendingReviewCount(data.pendingReviewCount || 0);
        if (data.minPublicReviews) setMinPublicReviews(data.minPublicReviews);
      }
    } catch (err) {
      console.error('Failed to load ratings:', err);
    }
    setRatingsLoading(false);
  }

  // Close on Escape
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Prevent body scroll while modal open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  // Fetch references when modal opens
  useEffect(() => {
    if (!helper?.ref) { setRefsLoading(false); return; }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/helper-references?ref=${helper.ref}`);
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) setReferences(data.references || []);
        }
      } catch (err) {
        console.error('Failed to load references:', err);
      }
      if (!cancelled) setRefsLoading(false);
    })();
    return () => { cancelled = true; };
  }, [helper?.ref]);

  // Load ratings + eligibility when modal opens
  useEffect(() => {
    let cancelled = false;
    setRatingsLoading(true);
    (async () => {
      if (cancelled) return;
      await loadRatings();
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [helper?.ref]);

  // Fetch certificate documents when modal opens
  useEffect(() => {
    if (!helper?.ref) { setCertsLoading(false); return; }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/helper-documents?ref=${helper.ref}`);
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) {
            setCertDocs(data.documents || []);
            // `data.hasContacted` is still returned by the API for now
            // but no longer drives the UI — every employer sees certs
            // unblurred from the start.
          }
        }
      } catch (err) {
        console.error('Failed to load certificate documents:', err);
      }
      if (!cancelled) setCertsLoading(false);
    })();
    return () => { cancelled = true; };
  }, [helper?.ref]);

  if (!helper) return null;

  const displayName =
    [helper.firstName, helper.lastName].filter(Boolean).join(' ') || 'Helper';
  const initial = (helper.firstName || '?')[0].toUpperCase();
  const categoryLabel = getCategoryLabel(helper.category, lang);
  const rateLabel = getRateLabel(helper.rate, lang);
  const expLabel = getExperienceLabel(helper.experience, lang);
  const langLabels = getLanguageLabels(helper.languages);
  const skillLabels = getSkillLabels(helper.skills, helper.category, lang);
  // "other" is the catch-all slug people pick when their province isn't
  // listed — it formats to the word "Other", which says nothing in a share.
  const shareCity = String(helper.city || '').toLowerCase() === 'other'
    ? '' : formatCity(helper.city);
  const shareText = [displayName, [categoryLabel, shareCity].filter(Boolean).join(' · ')]
    .filter(Boolean).join(' — ');
  const share = shareCopy(lang);

  async function handleShare() {
    const result = await shareOrCopyLink({
      url: helperShareUrl(helper.ref),
      title: shareText,
      text: shareText,
    });
    // 'shared' and 'cancelled' both happened inside the OS sheet, which
    // already showed the outcome — saying it twice is noise.
    if (result === 'copied') setShareNote(share.copied);
    else if (result === 'failed') setShareNote(share.failed);
  }

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(4px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '16px',
        animation: 'fadeIn 0.2s ease-out',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: 'white',
          borderRadius: '24px',
          width: '100%',
          maxWidth: '520px',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: '0 24px 64px rgba(0,0,0,0.25)',
          animation: 'slideUp 0.25s ease-out',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        {/* Gradient hero with photo + close button */}
        <div style={{
          position: 'relative',
          background: 'linear-gradient(135deg, #006a62 0%, #00897e 50%, #00b29c 100%)',
          padding: '28px 24px 24px',
          color: 'white',
        }}>
          {/* Share — sits beside the close button because that is where a
              phone user's thumb already looks for the actions on a sheet.
              Labelled, not icon-only: an unlabelled glyph in a coloured
              hero is exactly the control nobody finds. */}
          <button
            onClick={handleShare}
            title={share.shareTitle}
            style={{
              position: 'absolute', top: '14px', left: '14px',
              zIndex: 10,
              height: '34px',
              padding: '0 12px',
              borderRadius: '999px',
              background: 'rgba(255,255,255,0.2)',
              backdropFilter: 'blur(8px)',
              border: 'none', color: 'white',
              cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', gap: '6px',
              fontSize: '13px', fontWeight: 700,
              transition: 'background 0.15s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.32)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.2)'; }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
            </svg>
            {shareNote || share.share}
          </button>

          <button
            onClick={onClose}
            aria-label="Close"
            style={{
              position: 'absolute', top: '14px', right: '14px',
              zIndex: 10,
              width: '34px', height: '34px', borderRadius: '50%',
              background: 'rgba(255,255,255,0.2)',
              backdropFilter: 'blur(8px)',
              border: 'none', color: 'white',
              cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'background 0.15s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.32)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.2)'; }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>

          {/* Decorative blobs — pointerEvents:none so they don't block the X */}
          <div aria-hidden style={{
            position: 'absolute', top: '-40px', right: '-40px',
            width: '140px', height: '140px', borderRadius: '50%',
            background: 'rgba(255,255,255,0.08)',
            pointerEvents: 'none',
          }} />
          <div aria-hidden style={{
            position: 'absolute', bottom: '-20px', left: '-30px',
            width: '100px', height: '100px', borderRadius: '50%',
            background: 'rgba(255,255,255,0.06)',
            pointerEvents: 'none',
          }} />

          <div style={{ position: 'relative', textAlign: 'center' }}>
            {/* The photo opens full size. 96px is not enough to judge a
                face, and the circle did not look clickable either — hence
                the badge. */}
            <div style={{ position: 'relative', width: '96px', margin: '0 auto 14px' }}>
              <div
                onClick={helper.photo ? () => setLightbox(helper.photo) : undefined}
                role={helper.photo ? 'button' : undefined}
                tabIndex={helper.photo ? 0 : undefined}
                onKeyDown={helper.photo ? (e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setLightbox(helper.photo);
                  }
                }) : undefined}
                aria-label={helper.photo
                  ? `${displayName} — ${lang === 'th' ? 'ดูรูปขนาดเต็ม' : lang === 'my' ? "ဓာတ်ပုံကို အရွယ်အစားအပြည့်ကြည့်ရန်" : 'view photo full size'}`
                  : undefined}
                style={{
                  width: '96px', height: '96px', borderRadius: '50%',
                  background: 'white',
                  border: '4px solid rgba(255,255,255,0.5)',
                  overflow: 'hidden',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '36px', color: '#006a62', fontWeight: 800,
                  boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
                  cursor: helper.photo ? 'zoom-in' : 'default',
                }}
              >
                {helper.photo ? (
                  (!SUPABASE_IMAGE_OPTIMIZER_DISABLED && helper.photo.includes('.supabase.co')) ? (
                    <Image
                      src={helper.photo}
                      alt={displayName}
                      width={96}
                      height={96}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={helper.photo}
                      alt={displayName}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  )
                ) : initial}
              </div>
              {helper.photo && (
                <span aria-hidden style={{
                  position: 'absolute', right: '-2px', bottom: '-2px',
                  width: '28px', height: '28px', borderRadius: '50%',
                  background: 'rgba(27,58,75,0.85)',
                  border: '2px solid rgba(255,255,255,0.65)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  pointerEvents: 'none',
                }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="15 3 21 3 21 9" />
                    <polyline points="9 21 3 21 3 15" />
                    <line x1="21" y1="3" x2="14" y2="10" />
                    <line x1="3" y1="21" x2="10" y2="14" />
                  </svg>
                </span>
              )}
            </div>
            <h2 style={{
              fontSize: '24px', fontWeight: 800, margin: '0 0 4px',
              letterSpacing: '-0.3px',
            }}>
              {displayName}
              {helper.age && (
                <span style={{ fontWeight: 500, opacity: 0.85 }}> · {helper.age}</span>
              )}
            </h2>
            {categoryLabel && (
              <div style={{
                fontSize: '14px', opacity: 0.95, fontWeight: 500,
              }}>
                {categoryLabel}
              </div>
            )}
            {ratingCount > 0 && (
              <div style={{
                marginTop: '8px',
                display: 'inline-flex',
                padding: '4px 10px',
                borderRadius: '12px',
                background: 'rgba(255,255,255,0.18)',
                backdropFilter: 'blur(4px)',
              }}>
                <StarRatingDisplay avg={ratingAvg} count={ratingCount} size="sm" lang={lang} dark />
              </div>
            )}
          </div>
        </div>

        {/* Content */}
        <div style={{
          padding: '16px 24px 28px',
        }}>
          {/* Info pill card */}
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '18px 20px',
            marginBottom: '16px',
            boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
            border: '1px solid #e5e7eb',
          }}>
            <InfoRow icon="📍" label={t?.profile_location || 'Location'}>
              {(() => {
                // Same logic as HelperCard — hide non-Latin city in EN
                // mode and hide "Other" prefix when slug is 'other'.
                // Prefer areaEn for English viewers.
                const NONLATIN_RE = /[฀-๿一-鿿぀-ヿ]/;
                let cityLabel = formatCity(helper.city);
                const cityIsOther = !helper.city || String(helper.city).toLowerCase() === 'other';
                if (lang === 'en' && NONLATIN_RE.test(cityLabel)) cityLabel = '';
                if (cityIsOther) cityLabel = '';
                const area = readableText(helper.area, helper.areaEn, lang);
                if (!cityLabel && !area) return '—';
                if (!cityLabel) return area;
                if (!area || area === cityLabel) return cityLabel;
                return `${cityLabel} · ${area}`;
              })()}
              {(() => {
                const extras = formatAdditionalCities(helper.additionalCities, helper.city);
                if (!extras) return null;
                const alsoLabel = lang === 'th' ? 'ทำงานที่' : lang === 'my' ? "လည်း" : 'also';
                return (
                  <span style={{ display: 'block', fontSize: '13px', color: '#6b7280', fontWeight: 400, marginTop: '2px' }}>
                    ↳ {alsoLabel}: {extras}
                  </span>
                );
              })()}
            </InfoRow>
            {expLabel && (
              <InfoRow icon="⏱" label={t?.profile_experience || 'Experience'}>
                {expLabel}
              </InfoRow>
            )}
            {langLabels && (
              <InfoRow icon="🗣" label={t?.profile_languages || 'Languages'}>
                {langLabels}
              </InfoRow>
            )}
            {helper.education && (
              <InfoRow icon="🎓" label={t?.profile_education || 'Education'}>
                {readableText(helper.education, helper.educationEn, lang)}
              </InfoRow>
            )}
            {/* Which engagement lengths she accepts. Sits above the rate
                because a family hiring for three weeks needs to know she
                takes the job at all before the price matters. Hidden for
                the helpers who have not answered yet rather than shown as
                "any", which would be a guess on their behalf. */}
            {helper.acceptedDurations && (
              <InfoRow icon="📅" label={t?.profile_durations || (lang === 'th' ? 'ระยะเวลางาน' : lang === 'my' ? "အလုပ်အရှည်များ" : 'Job lengths')}>
                {formatDurations(helper.acceptedDurations, lang)}
              </InfoRow>
            )}
            {rateLabel && (
              <InfoRow icon="💰" label={t?.profile_rate || 'Rate'} last>
                {rateLabel}
              </InfoRow>
            )}
          </div>

          {/* About / bio — show English translation to English viewers when available */}
          {(() => {
            // See readableText() — a Russian bio is unreadable to a Thai reader too.
            const displayBio = readableText(helper.bio, helper.bioEn, lang);
            if (!displayBio) return null;
            return (
              <Section title={t?.profile_about || 'About'}>
                <p style={{
                  fontSize: '14px', lineHeight: 1.65, color: '#374151', margin: 0,
                  whiteSpace: 'pre-wrap',
                }}>
                  {displayBio}
                </p>
              </Section>
            );
          })()}

          {/* Skills — mapped to readable labels with emoji */}
          {skillLabels.length > 0 && (
            <Section title={t?.profile_skills || 'Skills'}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {skillLabels.map((label, i) => (
                  <span key={i} style={{
                    display: 'inline-block',
                    padding: '6px 12px',
                    borderRadius: '20px',
                    background: '#f0fdf4',
                    border: '1px solid #bbf7d0',
                    fontSize: '13px',
                    color: '#166534',
                    fontWeight: 500,
                  }}>
                    {label}
                  </span>
                ))}
              </div>
            </Section>
          )}

          {/* Certificates */}
          <Section title={t?.profile_certificates || 'Certificates'}>
            {/* Text description (from free-text field) */}
            {helper.certificates && (
              <p style={{
                fontSize: '14px', lineHeight: 1.6, color: '#374151',
                margin: certDocs.length > 0 ? '0 0 14px' : 0,
              }}>
                {helper.certificates}
              </p>
            )}

            {/* Uploaded certificate images with privacy overlay */}
            {certsLoading ? (
              <p style={{ fontSize: '13px', color: '#9ca3af', margin: 0 }}>
                Loading...
              </p>
            ) : certDocs.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {certDocs.map((doc) => (
                  <CertificatePreview
                    key={doc.id}
                    doc={doc}
                    t={t}
                    revealed={certsRevealed}
                    onOpen={() => setLightbox(doc.url)}
                  />
                ))}
              </div>
            ) : !helper.certificates ? (
              <p style={{ fontSize: '13px', color: '#9ca3af', margin: 0, fontStyle: 'italic' }}>
                {t?.profile_no_certificates || 'No certificates uploaded yet.'}
              </p>
            ) : null}
          </Section>

          {/* Reviews — families who have really talked with this helper can
              leave 1-5 star ratings + optional comment. Eligibility and
              visibility both come from /api/ratings: it returns an empty
              list until the helper has minPublicReviews reviews, so one
              angry family cannot be someone's whole reputation. */}
          <Section title={lang === 'th' ? 'รีวิว' : lang === 'my' ? "သုံးသပ်ချက်များ" : 'Reviews'}>
            {ratingsLoading ? (
              <p style={{ fontSize: '13px', color: '#9ca3af', margin: 0 }}>Loading...</p>
            ) : (
              <>
                {reviews.length === 0 ? (
                  <p style={{
                    fontSize: '13px', color: '#9ca3af', margin: 0,
                    fontStyle: 'italic',
                  }}>
                    {pendingReviewCount > 0
                      ? (lang === 'th'
                          ? `รีวิวจะแสดงเมื่อมีครบ ${minPublicReviews} รายการ เพื่อไม่ให้ความเห็นเดียวตัดสินคนคนหนึ่ง`
                          : lang === 'my' ? `${minPublicReviews} ရှိသည်နှင့် သုံးသပ်ချက်များ ပေါ်လာသောကြောင့် တစ်ခုတည်းသော ထင်မြင်ယူဆချက်ကမျှ တစ်စုံတစ်ယောက်၏ ဂုဏ်သတင်းကို မဆုံးဖြတ်ပါ။` : `Reviews appear once there are ${minPublicReviews}, so that no single opinion decides someone's reputation.`)
                      : (lang === 'th'
                          ? 'ยังไม่มีรีวิว — เป็นครอบครัวแรกที่ให้คะแนน'
                          : lang === 'my' ? "သုံးသပ်ချက်များ မရှိသေးပါ — ပထမဆုံး အဆင့်သတ်မှတ်ပေးသူ မိသားစု ဖြစ်ပါစေ။" : 'No reviews yet — be the first family to rate.')}
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {reviews.map((r, i) => (
                      <ReviewItem key={i} review={r} lang={lang} />
                    ))}
                  </div>
                )}

                {/* Inline rating form — only for eligible employers */}
                {canRate && (
                  <div style={{
                    marginTop: '16px',
                    padding: '16px',
                    background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
                    borderRadius: '14px',
                    border: '2px solid #fcd34d',
                    boxShadow: '0 2px 8px rgba(245,158,11,0.15)',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                      <span style={{ fontSize: '20px' }}>⭐</span>
                      <div style={{ fontSize: '14px', fontWeight: 700, color: '#92400e' }}>
                        {lang === 'th' ? 'ให้คะแนนผู้ช่วยคนนี้' : lang === 'my' ? "သင့်အတွေ့အကြုံကို မျှဝေပါ" : 'Share your experience'}
                      </div>
                    </div>
                    <RateForm
                      helperRef={helper.ref}
                      helperName={displayName}
                      existingRating={myRating}
                      onSubmitted={loadRatings}
                      lang={lang}
                    />
                  </div>
                )}

                {/* Friendly nudge for employers who aren't eligible yet */}
                {!canRate && RATE_NUDGE[cannotRateReason] && (
                  <p style={{
                    fontSize: '12px', color: '#9ca3af', marginTop: '14px',
                    fontStyle: 'italic',
                  }}>
                    {RATE_NUDGE[cannotRateReason][lang === 'th' ? 'th' : 'en']}
                  </p>
                )}
              </>
            )}
          </Section>

          {/* Recommendations / References */}
          <Section title={t?.profile_recommendations || 'Recommendations'}>
            {refsLoading ? (
              <p style={{ fontSize: '13px', color: '#9ca3af', margin: 0 }}>
                Loading...
              </p>
            ) : references.length === 0 ? (
              <p style={{ fontSize: '13px', color: '#9ca3af', margin: 0, fontStyle: 'italic' }}>
                {t?.profile_no_recommendations || 'No recommendations yet.'}
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {references.map((ref) => (
                  <div key={ref.id} style={{
                    padding: '12px 14px',
                    background: '#faf5ff',
                    borderRadius: '12px',
                    border: '1px solid #e9d5ff',
                  }}>
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: '8px',
                      marginBottom: ref.reference_text || ref.file ? '6px' : 0,
                    }}>
                      <span style={{ fontSize: '14px', fontWeight: 600, color: '#1a1a1a' }}>
                        {ref.reference_name}
                      </span>
                      <span style={{
                        fontSize: '11px', color: '#7c3aed', fontWeight: 500,
                        background: '#ede9fe', padding: '2px 8px', borderRadius: '10px',
                      }}>
                        {REL_LABELS[ref.relationship] || ref.relationship}
                      </span>
                    </div>
                    {ref.reference_text && (
                      <p style={{
                        fontSize: '13px', color: '#555', margin: 0,
                        lineHeight: 1.5, fontStyle: 'italic',
                      }}>
                        &ldquo;{ref.reference_text}&rdquo;
                      </p>
                    )}
                    {ref.file && (
                      <CertificatePreview
                        doc={ref.file}
                        t={t}
                        revealed
                        onOpen={() => setLightbox(ref.file.url)}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </Section>
        </div>

        {footerCta && (
          <div style={{
            position: 'sticky', bottom: 0, background: 'white',
            borderTop: '1px solid #e5e7eb',
            padding: '16px 20px',
          }}>
            {footerCta}
          </div>
        )}
      </div>

      <PhotoLightbox
        src={lightbox}
        alt={displayName}
        onClose={() => setLightbox(null)}
      />

      {/* Inline keyframes (kept local so the modal doesn't depend on globals) */}
      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { transform: translateY(20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}

function CertificatePreview({ doc, t, revealed = false, onOpen }) {
  if (!doc.isImage || !doc.url) {
    // A PDF certificate, or an image whose signed URL could not be minted.
    // This badge used to be inert markup — a file name and the words "PDF
    // document" — because the API sent no URL for non-images at all. It now
    // sends one once the employer has messaged the helper, so the badge is a
    // real link whenever we have a URL, and says plainly what unlocks it
    // when we don't. An unsignable image lands here too rather than
    // vanishing: a certificate that exists should not silently disappear.
    const openable = !!doc.url;
    const body = (
      <>
        <span style={{ fontSize: '20px' }}>📄</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontSize: '13px', fontWeight: 600, color: '#374151',
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {doc.fileName}
          </div>
          <div style={{ fontSize: '11px', color: openable ? '#006a62' : '#9ca3af' }}>
            {openable
              ? (t?.profile_pdf_open || 'PDF — tap to open')
              : (t?.profile_pdf_locked || 'PDF — send a message to open')}
          </div>
        </div>
      </>
    );
    const frame = {
      display: 'flex', alignItems: 'center', gap: '10px',
      padding: '10px 14px',
      background: '#f9fafb', borderRadius: '10px',
      border: '1px solid #e5e7eb',
      textDecoration: 'none',
    };

    if (!openable) return <div style={frame}>{body}</div>;

    return (
      <a
        href={doc.url}
        target="_blank"
        rel="noopener noreferrer"
        style={{ ...frame, cursor: 'pointer' }}
      >
        {body}
      </a>
    );
  }

  // Image certificate — blurred until the employer has contacted the
  // helper (sent at least one message). After contact, the helper has
  // implicitly accepted engagement, so the image is shown in full.
  // Pre-contact, certs can contain DOBs, addresses, full names so we
  // blur defensively.
  return (
    <div
      // A certificate is a document to read, so once it is unblurred it
      // opens full size like the profile photo does.
      onClick={revealed && onOpen ? onOpen : undefined}
      style={{
        position: 'relative',
        borderRadius: '12px',
        overflow: 'hidden',
        border: '1px solid #e5e7eb',
        background: '#f9fafb',
        minHeight: '180px',
        cursor: revealed && onOpen ? 'zoom-in' : 'default',
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={doc.url}
        alt={doc.fileName}
        loading="lazy"
        style={{
          width: '100%',
          display: 'block',
          borderRadius: '12px',
          filter: revealed ? 'none' : 'blur(14px)',
          WebkitFilter: revealed ? 'none' : 'blur(14px)',
          transform: revealed ? 'none' : 'scale(1.05)', // avoid blur edge artifacts
        }}
      />

      {/* Centered privacy badge — only shown pre-contact */}
      {!revealed && (
        <div style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
        }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: '8px',
            background: 'rgba(0, 106, 98, 0.95)',
            color: 'white',
            padding: '10px 18px',
            borderRadius: '24px',
            fontSize: '12px',
            fontWeight: 600,
            letterSpacing: '0.2px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            {t?.profile_cert_privacy || 'Certificate available after contact'}
          </div>
        </div>
      )}

      {/* File name label */}
      <div style={{
        position: 'absolute',
        top: '8px', left: '8px',
        background: 'rgba(0,0,0,0.6)',
        color: 'white',
        padding: '3px 10px',
        borderRadius: '8px',
        fontSize: '11px',
        fontWeight: 500,
        maxWidth: '80%',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      }}>
        {doc.fileName}
      </div>
    </div>
  );
}

function InfoRow({ icon, label, children, last }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'flex-start', gap: '12px',
      padding: '10px 0',
      borderBottom: last ? 'none' : '1px solid #f3f4f6',
    }}>
      <div style={{
        fontSize: '18px', width: '24px', textAlign: 'center', flexShrink: 0,
      }}>
        {icon}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontSize: '11px', fontWeight: 700, color: '#9ca3af',
          textTransform: 'uppercase', letterSpacing: '0.4px',
          marginBottom: '2px',
        }}>
          {label}
        </div>
        <div style={{ fontSize: '14px', color: '#1a1a1a', fontWeight: 500 }}>
          {children}
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: '16px' }}>
      <h3 style={{
        fontSize: '12px', fontWeight: 800, color: '#9ca3af',
        textTransform: 'uppercase', letterSpacing: '0.6px',
        margin: '0 0 8px', padding: '0 4px',
      }}>
        {title}
      </h3>
      <div style={{
        background: 'white',
        borderRadius: '14px',
        padding: '16px 18px',
        border: '1px solid #e5e7eb',
      }}>
        {children}
      </div>
    </div>
  );
}

// ─── Reviews sub-components ──────────────────────────────────────────────────

function ReviewItem({ review, lang }) {
  return (
    <div style={{
      padding: '12px 14px',
      background: '#fffbeb',
      borderRadius: '12px',
      border: '1px solid #fde68a',
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        gap: '8px', marginBottom: review.comment ? '6px' : 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <StarRatingDisplay avg={review.stars} count={1} size="sm" lang={lang} />
        </div>
        <div style={{ fontSize: '11px', color: '#9ca3af' }}>
          {review.employerFirstName} · {relativeTime(review.createdAt, lang)}
        </div>
      </div>
      {review.comment && (
        <p style={{
          fontSize: '13px', color: '#555', margin: 0,
          lineHeight: 1.5, fontStyle: 'italic',
        }}>
          &ldquo;{review.comment}&rdquo;
        </p>
      )}
    </div>
  );
}
