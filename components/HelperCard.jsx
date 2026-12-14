import Link from 'next/link';
import Image from 'next/image';
import { useLang } from '../pages/_app';
import { formatCity, formatAdditionalCities } from '../lib/constants/cities';
import { relativeTime } from '../lib/recent-helpers-display';
import { SUPABASE_IMAGE_OPTIMIZER_DISABLED } from '../lib/utils';
import AvailabilityPill from './AvailabilityPill';
import { StarRatingDisplay } from './StarRating';
import { readableText } from '@/lib/recent-helpers-display';
import { parseDurations } from '@/lib/constants/durations';

// Thai / CJK / other non-Latin script ranges — used to detect data
// quality issues where helpers typed text into structured fields
// (e.g. "หาดใหญ่" in the city slug field, or "30+ปี" in experience).
const NONLATIN = /[฀-๿一-鿿぀-ヿ]/;

// Strip everything except digits, +, -, . from the free-text experience
// field. Most legit values are numbers like "5" or "10+"; some users
// typed Thai ("30+ปี") or full sentences (which we hide entirely by
// returning empty). A sentence with digits scattered through it (e.g. "...with
// 34 years old. I have 3 pool villas...") also survives the character strip
// as junk like "34.3.-.." — so the result has to match a plausible
// year-count shape, not just contain a digit.
function cleanExperience(exp) {
  if (!exp) return '';
  const cleaned = String(exp).replace(/[^\d+\-.]/g, '').trim();
  const isPlausible = /^\d{1,3}(\.\d{1,2})?\+?$/.test(cleaned) || /^\d{1,3}-\d{1,3}$/.test(cleaned);
  return isPlausible ? cleaned : '';
}

/**
 * Shared helper card — used by:
 *   • the public landing           (mode="preview",  static marketing data)
 *   • /helpers public browse page  (mode="browse",   sign-in CTA)
 *   • employer dashboard           (ctaSlot override, "Message" button)
 *
 * Keeping the layout in one place guarantees that what helpers see in the
 * landing preview matches what employers see when browsing.
 *
 * Expected `helper` shape (all fields optional unless noted):
 *   photo, name OR (firstName + lastName) [required],
 *   age, categoryLabel, city, area, bio,
 *   experience, languages, verified
 *
 * Expected `t` keys: card_exp, card_signin, card_signin_btn,
 *   card_preview_note, card_verified
 *
 * `ctaSlot` (optional ReactNode): if provided, replaces the default
 * CTA section entirely. Use this from authenticated contexts that
 * need a custom action (e.g. employer dashboard "Message" button).
 *
 * NOTE: WhatsApp/Email contact badges are intentionally NOT shown.
 * All communication happens on-platform; users decide what contact
 * data to share AFTER messaging through ThaiHelper.
 */
export default function HelperCard({
  helper,
  mode = 'browse',
  t,
  ctaSlot,
  isFavorite = false,
  onToggleFavorite,
  favoriteHint,
  onViewProfile,
}) {
  const { lang } = useLang();
  const displayName =
    helper.name || [helper.firstName, helper.lastName].filter(Boolean).join(' ');

  // Show the English translation when the viewer's UI is English and we have
  // one stored. Thai viewers (and the helper themselves) always see the
  // original they wrote.
  // See readableText(): a Thai reader gets the original only when it IS Thai.
  const displayBio = readableText(helper.bio, helper.bioEn, lang);

  const showFavBtn = typeof onToggleFavorite === 'function' && helper.ref;
  const hintText = favoriteHint ||
    (isFavorite ? (t?.fav_remove || 'Remove from favourites') : (t?.fav_add || 'Save to favourites'));

  const clickable = typeof onViewProfile === 'function' && helper.ref;
  // Open the profile modal on card click. The heart button and the CTA
  // button both stopPropagation so clicking them doesn't ALSO open the
  // modal. We also guard against clicks on interactive elements inside
  // ctaSlot (buttons, links) which might not stopPropagation themselves.
  const handleCardClick = (e) => {
    if (!clickable) return;
    const target = e.target;
    if (target.closest && target.closest('button, a, input, textarea, select, label')) return;
    onViewProfile(helper);
  };
  const handleCardKeyDown = (e) => {
    if (!clickable) return;
    if (e.key === 'Enter' || e.key === ' ') {
      if (e.target.closest && e.target.closest('button, a, input')) return;
      e.preventDefault();
      onViewProfile(helper);
    }
  };

  return (
    <div
      onClick={handleCardClick}
      onKeyDown={handleCardKeyDown}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      aria-label={clickable ? `${t?.card_view_profile || 'View profile'}: ${displayName}` : undefined}
      className={`bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow flex flex-col sm:flex-row ${clickable ? 'cursor-pointer hover:border-[#006a62]/40 focus:outline-none focus:ring-2 focus:ring-[#006a62]/40' : ''}`}>
      {/* Photo — square on mobile, fixed 224px-wide column filling the card
          height on desktop.
          MOBILE: the wide square over-zooms with object-cover and can crop a
          tight selfie down to the eyes, so we show the WHOLE photo
          (object-contain) — the face is never cut — and fill the gaps with a
          blurred, zoomed copy of the same photo (Instagram-style) so frames
          still look full and uniform.
          DESKTOP: the narrow column barely zooms, so object-cover fills it
          edge-to-edge (the blurred layer sits hidden behind) and keeps the
          punchy full-bleed look. object-top biases toward the head. */}
      <div className="relative bg-gray-100 overflow-hidden flex-shrink-0 sm:w-56 aspect-square sm:aspect-auto">
        {showFavBtn && (
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onToggleFavorite(helper.ref, !isFavorite); }}
            aria-label={hintText}
            title={hintText}
            className="absolute top-2 right-2 z-10 w-10 h-10 rounded-full bg-white/95 shadow-sm hover:bg-white hover:scale-110 active:scale-95 transition-all flex items-center justify-center"
          >
            <span
              aria-hidden="true"
              style={{ fontSize: '20px', lineHeight: 1, color: isFavorite ? '#e11d48' : '#9ca3af' }}
            >
              {isFavorite ? '♥' : '♡'}
            </span>
          </button>
        )}
        {helper.photo ? (
          // Both local (/images/...) and Supabase Storage URLs go through
          // next/image so Vercel's CDN serves compressed WebPs instead of
          // 2-5 MB Supabase originals. data: URLs and unknown hosts still
          // need the plain <img> escape hatch. Supabase URLs are excluded
          // while SUPABASE_IMAGE_OPTIMIZER_DISABLED is set — see lib/utils.js.
          (helper.photo.startsWith('/') || (!SUPABASE_IMAGE_OPTIMIZER_DISABLED && helper.photo.includes('.supabase.co'))) ? (
            <>
              {/* Blurred fill (same src → one fetch, cached). aria-hidden:
                  decorative. */}
              <Image
                src={helper.photo}
                alt=""
                aria-hidden="true"
                fill
                sizes="(max-width: 640px) 100vw, 224px"
                className="object-cover blur-lg scale-110"
              />
              <Image
                src={helper.photo}
                alt={displayName}
                fill
                sizes="(max-width: 640px) 100vw, 224px"
                className="object-contain sm:object-cover sm:object-top"
              />
            </>
          ) : (
            <>
              {/* eslint-disable @next/next/no-img-element */}
              <img
                src={helper.photo}
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover blur-lg scale-110"
              />
              <img
                src={helper.photo}
                alt={displayName}
                loading="lazy"
                className="absolute inset-0 w-full h-full object-contain sm:object-cover sm:object-top"
              />
              {/* eslint-enable @next/next/no-img-element */}
            </>
          )
        ) : (
          <div className="w-full h-full flex items-center justify-center text-5xl text-gray-300">
            👤
          </div>
        )}
      </div>

      {/* Body */}
      <div className="p-5 sm:p-6 flex flex-col flex-1 min-w-0 gap-3">
        <div>
          <div className="flex items-start justify-between gap-2 mb-1">
            <h3 className="text-xl font-bold text-gray-900 leading-tight flex-1 min-w-0">
              {displayName}
              {helper.age && (
                <span className="text-gray-400 font-medium text-base ml-1">
                  · {helper.age}
                </span>
              )}
            </h3>
            {helper.availabilityStatus && (
              <AvailabilityPill status={helper.availabilityStatus} lang={lang} size="sm" />
            )}
          </div>
          {/* Trust badges, beside the name rather than over the photo. As a
              white pill on a bright photograph they were invisible — and
              "Phone" on its own reads as "has a phone number somewhere",
              which is not the claim being made.

              Each badge encodes a fact we checked ("an SMS code reached this
              number", "this account has a linked LINE"), never a vouching
              claim about the person. We do not check identity documents and
              no badge may imply that we do. */}
          {(helper.phoneVerified || helper.lineVerified || helper.verified) && (
            <div className="flex flex-wrap items-center gap-1.5 mb-1">
              {helper.phoneVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-[#006a62]">
                  📞 {t.card_phone_verified || 'Phone verified'}
                </span>
              )}
              {helper.lineVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#06C755]/10 px-2 py-0.5 text-[11px] font-bold text-[#06C755]">
                  💬 {t.card_line_connected || 'LINE connected'}
                </span>
              )}
              {helper.verified && !helper.phoneVerified && !helper.lineVerified && (
                <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-[#006a62]">
                  ✓ {t.card_verified || 'Verified'}
                </span>
              )}
            </div>
          )}
          {helper.categoryLabel && (
            <div className="text-sm text-gray-700 mt-1 font-medium">
              {helper.categoryLabel}
            </div>
          )}
          {helper.ratingCount > 0 && (
            <div className="mt-1">
              <StarRatingDisplay avg={helper.ratingAvg} count={helper.ratingCount} size="sm" lang={lang} />
            </div>
          )}
          {/* Quality chips — visible proof-of-qualification. These are the
              "verified & open" answer to invitation-only competitors: the
              family sees who has documents/references right in the list. */}
          {(helper.hasCertificates || helper.referenceCount > 0) && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {helper.hasCertificates && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-semibold">
                  📄 {lang === 'th' ? 'มีใบรับรอง' : lang === 'my' ? "လေ့ကျင့်ရေးလက်မှတ်များ" : 'Certificates'}
                </span>
              )}
              {helper.referenceCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-semibold">
                  👥 {lang === 'th'
                    ? `${helper.referenceCount} ผู้อ้างอิง`
                    : `${helper.referenceCount} ${helper.referenceCount === 1 ? 'reference' : 'references'}`}
                </span>
              )}
            </div>
          )}
          <div className="text-sm text-gray-500 mt-1">
            📍 {(() => {
              // City should be a slug ("bangkok") that formatCity maps to
              // a display name. Two failure modes we guard against:
              //  1. Free Thai text instead of a slug — display would be
              //     gibberish in EN mode, so we hide.
              //  2. city === 'other' — slug is real but the display
              //     label ("Other") is meaningless on a card. Let the
              //     area carry the real location.
              let cityLabel = formatCity(helper.city);
              const cityIsOther = !helper.city || String(helper.city).toLowerCase() === 'other';
              if (lang === 'en' && NONLATIN.test(cityLabel)) cityLabel = '';
              if (cityIsOther) cityLabel = '';
              // Same rule as the bio: a Thai reader gets the original only
              // when it IS Thai. See readableText().
              const area = readableText(helper.area, helper.areaEn, lang);
              if (!cityLabel && !area) return '—';
              if (!cityLabel) return area;
              if (!area || area === cityLabel) return cityLabel;
              return `${cityLabel} · ${area}`;
            })()}
          </div>
          {helper.additionalCities && (() => {
            const extras = formatAdditionalCities(helper.additionalCities, helper.city);
            if (!extras) return null;
            const alsoLabel = lang === 'th' ? 'ทำงานที่' : lang === 'my' ? "လည်း" : 'also';
            return (
              <div className="text-xs text-gray-500 mt-0.5">
                <span className="text-gray-400">↳ {alsoLabel}:</span> {extras}
              </div>
            );
          })()}
          {(helper.lastActiveAt || helper.createdAt) && (() => {
            // Prefer last_login_at — families want to know "is this person
            // still around", not just "when did they sign up". Falls back
            // to created_at only for legacy rows where the backfill hasn't
            // run yet, so we never render an empty timestamp.
            const ts = helper.lastActiveAt || helper.createdAt;
            const isActive = !!helper.lastActiveAt;
            const label = isActive
              ? (lang === 'th' ? 'ใช้งานล่าสุด' : lang === 'my' ? "နောက်ဆုံးတက်ကြွသော" : 'Last active')
              : (lang === 'th' ? 'เข้าร่วมเมื่อ' : lang === 'my' ? "ဝင်ရောက်သည့်ရက်စွဲ" : 'Joined');
            return (
              <div className="text-xs text-gray-400 mt-1">
                🕐 {label} {relativeTime(ts, lang)}
              </div>
            );
          })()}
        </div>

        {displayBio && (
          // Clamp to 4 lines AND reserve that height on desktop, so cards
          // stay an even height regardless of bio length — which in turn
          // keeps the photo column the same size across cards. The full
          // text is shown in the profile modal on click.
          <p className="text-sm text-gray-600 leading-relaxed line-clamp-4 sm:min-h-[5.25rem]">{displayBio}</p>
        )}

        <div className="flex flex-wrap gap-1.5 text-sm">
          {(() => {
            // Sanitise experience: see cleanExperience above. Hides the
            // badge entirely when the field contains a full sentence or
            // is otherwise non-numeric.
            const exp = cleanExperience(helper.experience);
            if (!exp) return null;
            return (
              <span className="px-2 py-1 rounded-md bg-gray-100 text-gray-700">
                ⏱ {exp} {t.card_exp}
              </span>
            );
          })()}
          {helper.languages && (
            <span className="px-2 py-1 rounded-md bg-gray-100 text-gray-700">
              🗣 {helper.languages}
            </span>
          )}
          {/* Short-work badge. Only the short end of accepted_durations gets
              a badge: "takes permanent work" is what a family already
              assumes, while "will take a two-week job" is the thing they
              currently have to ask four helpers to find out. Showing all
              four buckets would be four badges saying almost nothing. */}
          {(() => {
            const accepted = parseDurations(helper.acceptedDurations);
            const short = accepted.includes('one_time') || accepted.includes('short_term');
            if (!short) return null;
            return (
              <span className="px-2 py-1 rounded-md bg-amber-100 text-amber-900 font-medium">
                📅 {lang === 'th' ? 'รับงานระยะสั้น' : lang === 'my' ? "ရေတိုအလုပ်တွေ အဆင်ပြေပါတယ်" : 'Short jobs OK'}
              </span>
            );
          })()}
          {helper.wpStatus === 'thai_national' && (
            <span className="px-2 py-1 rounded-md bg-emerald-100 text-emerald-800 font-medium">
              🇹🇭 {lang === 'th' ? 'คนไทย' : lang === 'my' ? "ထိုင်းအမျိုးသား" : 'Thai National'}
            </span>
          )}
          {helper.wpStatus === 'valid_wp' && (
            <span className="px-2 py-1 rounded-md bg-blue-100 text-blue-800 font-medium">
              ✅ {lang === 'th' ? 'มีใบอนุญาตทำงาน' : lang === 'my' ? "အလုပ်လုပ်ခွင့်ပါမစ်" : 'Work Permit'}
            </span>
          )}
        </div>

        {/* CTA */}
        <div className="mt-auto pt-3 border-t border-gray-100">
          {ctaSlot ? (
            ctaSlot
          ) : mode === 'preview' ? (
            <div className="text-sm text-gray-500 text-center py-2">
              🔒 {t.card_preview_note}
            </div>
          ) : (
            <>
              <div className="text-sm text-gray-500 text-center mb-2">
                🔒 {t.card_signin}
              </div>
              <Link
                href="/login"
                className="block w-full text-center px-4 py-2.5 rounded-lg bg-[#006a62] text-white text-sm font-bold hover:bg-[#004d47] transition-colors"
              >
                {t.card_signin_btn}
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
