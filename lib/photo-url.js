/**
 * Where a profile photo is served from.
 *
 * Until 2026-12-18 the answer was "straight from Supabase Storage": the
 * upload route handed back the bucket's public URL and that string went
 * into helper_profiles.photo_url, so every page, every API response and the
 * native app pointed browsers at ecwocphswvtfkwencpyz.supabase.co.
 *
 * That address is not ours, and the consequence only became visible when
 * someone searched Google Images for "thaihelper": 124 helpers' faces, each
 * one hosted on a domain we cannot set a header on and cannot verify in
 * Search Console. `noimageindex` on the embedding pages (live since
 * 2026-12-14) asks Google not to index them, but it is advice attached to a
 * page, and it only reaches images Google finds through that page. The one
 * instruction Google says it honours for an image wherever it appears is an
 * `X-Robots-Tag: noindex` header on the image response itself — which needs
 * the image to come from a host we control.
 *
 * So photos now come from thaihelper.app/p/<path>, which is pages/api/p/
 * [...path].js reading the object with the service role and setting that
 * header. The bucket path is unchanged; only the address in front of it is.
 */

/**
 * The origin photo URLs are written with. Absolute on purpose: photo_url is
 * read by the native app and by e-mail templates, where a site-relative path
 * resolves to nothing. Matches the canonical host in components/SEOHead.jsx —
 * apex, no www.
 */
export const PHOTO_ORIGIN = 'https://thaihelper.app';

/** 'ABCD1234/profile-photo.jpg' → 'https://thaihelper.app/p/ABCD1234/profile-photo.jpg' */
export function photoUrlForPath(storagePath) {
  return `${PHOTO_ORIGIN}/p/${storagePath}`;
}

/**
 * The reverse, for the backfill: pull the bucket path back out of whatever
 * is currently stored. Returns null for anything that isn't one of our own
 * profile-photos URLs — an Unsplash demo photo, an empty string, a URL from
 * another bucket — so a caller can leave those alone rather than mangle them.
 */
export function storagePathFromPhotoUrl(url) {
  if (typeof url !== 'string' || !url) return null;
  const supabase = url.match(/\/storage\/v1\/object\/public\/profile-photos\/(.+)$/);
  if (supabase) return decodeURIComponent(supabase[1].split('?')[0]);
  const proxied = url.match(/^https?:\/\/[^/]+\/p\/(.+)$/);
  if (proxied) return decodeURIComponent(proxied[1].split('?')[0]);
  return null;
}
