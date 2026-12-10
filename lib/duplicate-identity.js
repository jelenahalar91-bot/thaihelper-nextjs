// One person, one listing — checked on the way in, not cleaned up afterwards.
//
// Every duplicate profile we have closed came from the same place: a helper
// does not find her verification mail, assumes the signup failed and fills the
// form again. scripts/close-duplicate-profile.js is the cure and its header
// describes what the disease costs — two cards a family cannot tell apart,
// messages piling up unread on the one she abandoned, and in one case a family
// arranging a video call on the live profile while writing "I saw your
// profile" to the dead one.
//
// WHY IT STARTED HAPPENING AGAIN. Until 26 November a second attempt ran into
// the unique index on email and was refused with 'duplicate_email'. Then
// /api/register began accepting a verified number in place of an address, and
// the two channels cannot see each other: the email index has nothing to fire
// on when the signup carries no address, and numberTakenBy() in
// lib/phone-identity.js has nothing to fire on when the first account never
// verified a number. Both guards held. The person walked between them. Chue
// Chue registered at 16:38 with her address and again at 17:03 with her phone,
// and both cards stood on /helpers until a family pointed at them.
//
// WHAT COUNTS AS THE SAME PERSON. First name, last name and date of birth, all
// three. Measured against all 1112 accounts before shipping: that rule finds
// 14 pairs and every one of them is a real duplicate, most already closed by
// hand. The city agreed in all 14 too, which is exactly why it is not part of
// the test — it would have added nothing and would refuse a woman who moved
// from Pattaya to Phuket and re-registered. Two strangers sharing a full name
// AND a birthday is the case this gets wrong; it has not occurred yet, and the
// answer when it does is support@thaihelper.app, which the message names.
//
// WHY THIS REFUSES RATHER THAN MERGES. Hanging the new number onto the account
// we matched would be the kind thing and we cannot prove it is her. Her name,
// her city and her age are printed on the card for anyone to read; the only
// private part of this test is which day of that year she was born, so a
// stranger is one guess in 365 from her inbox, her conversations and the
// families writing to her. The signup is refused and she is sent to the login,
// which is the door that checks something only she holds.

/**
 * Collapse a name to something two spellings of the same name agree on.
 *
 * Only case and spacing, deliberately. romanizeThaiName() has already run by
 * the time we compare, so a name typed in Thai script arrives in the same
 * "Orawan (อรวรรณ)" shape it was stored in, and anything cleverer than this
 * (dropping the bracketed original, stripping accents) would start matching
 * people who are not the same person.
 */
function normaliseName(value) {
  return String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Enough of a contact to be recognised by its owner, and useless to anyone
 * else. "chuchunomad@gmail.com" becomes "c•••@gmail.com", "66824849451"
 * becomes "•••9451".
 *
 * She needs to know which door to knock on — the address she used or the phone
 * in her hand — and she is reading this on a page she reached by typing a name
 * and a birthday, so it cannot be the whole address.
 */
function maskEmail(email) {
  const at = String(email || '').indexOf('@');
  if (at < 1) return null;
  return `${email[0]}•••${email.slice(at)}`;
}

function maskPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 4) return null;
  return `•••${digits.slice(-4)}`;
}

/**
 * Does this person already have a helper account?
 *
 * @param {object} supabase  service-role client
 * @param {object} identity  { firstName, lastName, dob } — names as they will
 *                           be stored, i.e. after romanizeThaiName()
 * @returns {Promise<{found: boolean, suspended: boolean, ref?: string,
 *                    via?: 'email'|'phone', masked?: string}>}
 */
export async function existingHelperAccount(supabase, { firstName, lastName, dob }) {
  const first = normaliseName(firstName);
  const last = normaliseName(lastName);
  if (!first || !last || !dob) return { found: false, suspended: false };

  // Fetch by birthday and compare the names here. A date is an exact match the
  // database can do well, the name needs normalising that SQL would do badly,
  // and no birthday in this table has more than a handful of rows behind it.
  const { data, error } = await supabase
    .from('helper_profiles')
    .select('helper_ref, first_name, last_name, email, phone_number, phone_verified_at, status, last_login_at')
    .eq('date_of_birth', dob)
    // Most recently used first. It only matters where somebody already has two
    // accounts — four people do, which is what this file exists to stop — and
    // there the one she last got into is the one to send her back to. Without
    // an order the answer would be whichever row the database handed over
    // first, and the message would name a different inbox on different days.
    .order('last_login_at', { ascending: false, nullsFirst: false });

  // Fail OPEN, for the same reason lib/phone-identity.js does: a duplicate is
  // a thing we can close next week, and a registration she could not complete
  // is a helper who does not come back.
  if (error) {
    console.error('[duplicate-identity] lookup failed:', error.message);
    return { found: false, suspended: false };
  }

  const matches = (data || []).filter(
    (row) => normaliseName(row.first_name) === first && normaliseName(row.last_name) === last
  );
  if (!matches.length) return { found: false, suspended: false };

  // 'closed' is a profile we retired ourselves, usually one half of an older
  // duplicate. It must not stand in anybody's way: the account she should be
  // logging into is the one that survived, and that one is 'active' and in
  // this list too if it exists. If a closed profile is all that matches, she
  // is a returning helper we unlisted, and starting again is the right answer.
  const suspended = matches.find((row) => row.status === 'suspended');
  const active = matches.find((row) => row.status !== 'suspended' && row.status !== 'closed');
  const hit = suspended || active;
  if (!hit) return { found: false, suspended: false };

  // Which door she can get back in through. A verified number is the better
  // one to name when both exist — she is holding the handset, where the
  // address may be the inbox she opened once at our request and never read
  // again, which is how she ended up here.
  const via = hit.phone_verified_at && hit.phone_number ? 'phone' : (hit.email ? 'email' : null);
  const masked = via === 'phone' ? maskPhone(hit.phone_number)
    : via === 'email' ? maskEmail(hit.email)
    : null;

  return {
    found: true,
    suspended: !!suspended,
    ref: hit.helper_ref,
    via: via || undefined,
    masked: masked || undefined,
  };
}
