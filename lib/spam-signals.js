// Spam detection for messaging — volume of CONTACT-SHARING, not content.
//
// Sharing a phone number or LINE ID in chat is explicitly allowed and is the
// point of a direct-connection platform (see the note in pages/api/messages.js).
// What is never legitimate is pushing the same handoff at a large number of
// different people: that is the signature of an off-platform recruitment scam,
// not of a family hiring a nanny.
//
// So we don't look at whether a message contains contact info — we look at how
// many DISTINCT conversations this sender has dropped contact info into within
// a rolling window. Measured against real traffic on 2026-09-09:
//
//     111 conversations  EMP-B4MUCP   (confirmed scam, suspended)
//      27 conversations  EMP-BXMD0E   (legitimate couple recruiting in Pai,
//                                      phone number inside their job ad)
//      ≤5 conversations  all 67 other senders who ever shared contact info
//
// Hence: only hard-block far above the legitimate broadcaster, where no honest
// pattern has ever landed.
//
// There used to be an admin mail at 12 conversations as well. Removed on
// 2026-12-31 at Jelena's request: sharing a number is allowed, and the mails
// reported exactly that. Of the last six, five were helpers applying for jobs
// with their own number and one was a date misread as a phone number.

import { findContactInfo } from './messaging-filter.js';
import { countRateLimit, recordRateLimit } from './rate-limit.js';

export const CONTACT_SPREAD_WINDOW_DAYS = 30;
// Refuse to send — 48% above the highest legitimate sender ever observed.
export const CONTACT_SPREAD_BLOCK = 40;

// Bound the scan: a spammer's history is the only thing that gets long, and
// 500 recent messages is far past either threshold.
const SCAN_LIMIT = 500;

/**
 * Count distinct conversations this sender has put contact info into during
 * the window. Returns 0 without querying when `content` is clean, so ordinary
 * messages (the overwhelming majority) add no latency to the send path.
 *
 * @returns {Promise<number>} distinct conversations, including the current one
 */
export async function contactSpread(supabase, senderRef, content, conversationId) {
  if (!findContactInfo(content).length) return 0;

  const since = new Date(
    Date.now() - CONTACT_SPREAD_WINDOW_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data, error } = await supabase
    .from('messages')
    .select('conversation_id, content_original')
    .eq('sender_ref', senderRef)
    .gt('created_at', since)
    .order('created_at', { ascending: false })
    .limit(SCAN_LIMIT);

  // Fail open — a DB hiccup must not stop people from messaging.
  if (error) {
    console.error('[spam-signals] contactSpread query failed:', error.message);
    return 0;
  }

  const convs = new Set([conversationId]); // the message being sent right now
  for (const row of data || []) {
    if (findContactInfo(row.content_original || '').length) {
      convs.add(row.conversation_id);
    }
  }
  return convs.size;
}

// ─── Identity documents ─────────────────────────────────────────────────
//
// Asking a helper to send a photo of her passport or ID card is the one
// request on this platform that cannot be undone. A passport image is enough
// to open accounts, apply for visas in her name, or hold over somebody who has
// moved into a stranger's house on an island — and she cannot take it back
// once it is sent.
//
// EMP-SMHEBC is why this exists. Its opening message asked all 23 helpers it
// approached whether they had a passport, and on 2026-10-03 it asked one of
// them for a photo of the document, before any video call. She hesitated and
// asked what it was for, which was the right instinct and not one we should
// rely on.
//
// TWO DIFFERENT THINGS, AND CONFLATING THEM WOULD MAKE THIS USELESS:
//
//   'send'    being asked to SEND or SHOW the document. Never appropriate
//             through this platform, at any volume — one is one too many, so
//             a single message alerts.
//
//   'screen'  being asked WHETHER she has a passport. Ordinary: families who
//             travel ask it, and EMP-BUTQW4 asked exactly this in July before
//             an otherwise completely normal conversation about a 4-year-old.
//             Alerting on it would train the inbox to ignore the alert. It
//             only means something at SCALE, which is why it is counted across
//             conversations the way contactSpread counts contact handles.
//
// Thai included: the account that prompted this wrote its screening question
// in Thai and its document request in English, which is exactly the split you
// would expect and exactly how a one-language rule would miss half of it.
const DOC_WORDS = '(passport|pass ?port|id ?card|identity card|national id|id document|work ?permit|พาสปอร์ต|หนังสือเดินทาง|บัตรประชาชน|บัตรประจำตัว)';

// "send me your passport", "photo of your ID", "ส่งพาสปอร์ตมา" — the ask, not
// the mention. Deliberately requires an imperative or a request verb near the
// document word, so "I will arrange your work permit" does not fire.
const DOC_SEND = new RegExp(
  `((send|upload|share|email|forward|attach|show|give)(\\s+\\w+){0,4}\\s+${DOC_WORDS}`
  + `|${DOC_WORDS}(\\s+\\w+){0,3}\\s+(photo|picture|image|copy|scan|number)`
  + `|(photo|picture|image|copy|scan)(\\s+\\w+){0,3}\\s+(of\\s+)?(your\\s+)?${DOC_WORDS}`
  + `|(ส่ง|ขอดู|ขอ)\\s*${DOC_WORDS}`
  + `|${DOC_WORDS}\\s*(มาด้วย|มาให้|ให้ดู))`,
  'i'
);

// The same ask with the document further down a list: "please send a recent
// photo of yourself, your passport, your work permit", "photos of your
// passport", "ส่งรูปถ่ายล่าสุด (ไม่ใช่รูปติดบัตร) บัตรประชาชน". EMP-SMHEBC wrote
// all three between 2026-10-08 and 2026-11-15 and DOC_SEND saw none of them:
// it allows four plain words between verb and document, no commas, no plural.
// The lookbehind keeps "รับส่ง" (the school run) from reading as "send".
//
// Kept apart from DOC_SEND because overseasPlacement() SUSPENDS on the narrow
// version. This one only ever sends a mail.
//
// Without "work permit": EMP-9STK12 wrote "send your profile, a photo, and
// confirm you have a valid work permit", which asks for a yes, not a document.
const ID_WORDS = DOC_WORDS.replace('|work ?permit', '');
const DOC_SEND_LISTED = new RegExp(
  `(\\b(send|share|upload|email|forward|attach)\\b[^.!?]{0,100}?\\b${ID_WORDS}`
  + `|\\b(photos|pictures|images|copies|scans)\\s+of\\s+(your\\s+)?${ID_WORDS}`
  + `|(?<!รับ[-\\s]?)ส่ง[^.!?]{0,80}?${ID_WORDS})`,
  'i'
);

// "do you have a passport?" — screening only.
const DOC_SCREEN = new RegExp(
  `((do you have|have you got|got a|is your|bring your|need a|must have|require a)(\\s+\\w+){0,3}\\s+${DOC_WORDS}`
  + `|${DOC_WORDS}(\\s+\\w+){0,2}\\s*\\?`
  + `|(มี|ได้)\\s*${DOC_WORDS}\\s*(ไหม|หรือไม่|รึเปล่า|มั้ย))`,
  'i'
);

// The narrow reading, for the one caller that suspends an account on it.
function strictDocumentRequestKind(content) {
  const text = String(content || '');
  if (!text) return null;
  if (DOC_SEND.test(text)) return 'send';
  if (DOC_SCREEN.test(text)) return 'screen';
  return null;
}

/**
 * What is this message asking for, document-wise? For alerts only.
 *
 * @returns {'send'|'screen'|null}
 */
export function documentRequestKind(content) {
  if (DOC_SEND_LISTED.test(String(content || ''))) return 'send';
  return strictDocumentRequestKind(content);
}

// ─── Refusing the request outright ──────────────────────────────────────
//
// Since 2026-12-31 a family's message asking for a picture or copy of a
// passport or ID card is not delivered (Jelena's decision: simpler than
// warning or suspending people after the fact). This is therefore the strict
// reading of the three on this page, and it stops at PICTURES of IDENTITY
// documents:
//
//   refused    "send me your passport", "photo of your ID card",
//              "ส่งรูปบัตรประชาชน", "passport copy"
//   delivered  "do you have a passport?", "please bring your ID card to the
//              interview", "can you show your ID before starting?", anything
//              about a work permit alone, a passport-size photo
//
// Families only. A helper who writes "why do you need a photo of my
// passport?" is doing exactly the right thing and has to get through.
const ID_DOC = '(?:pass ?ports?|id[ -]?cards?|identity cards?|national id|id documents?|identification (?:card|page)'
  + '|พาสปอร์ต|หนังสือเดินทาง|บัตรประชาชน|บัตรประจำตัว)';
const PICTURE = '(?:photos?|pictures?|pics?|images?|cop(?:y|ies)|scans?|photocop(?:y|ies)|screenshots?)';
const ID_PHOTO_PATTERNS = [
  // "send me your passport", with anything but the end of a sentence between.
  new RegExp(`\\b(?:send|share|upload|email|forward|attach|whatsapp)\\b[^.!?]{0,100}?\\b${ID_DOC}(?![ -]?siz)`, 'gi'),
  // "a clear photo of your passport", "photos of your visa and passport"
  new RegExp(`\\b${PICTURE}\\s+(?:of|from)\\b[^.!?]{0,40}?\\b${ID_DOC}(?![ -]?siz)`, 'gi'),
  // "photo of your ID". Bare "ID" only here: "send me your ID" means LINE.
  new RegExp(`\\b${PICTURE}\\s+of\\s+(?:your|ur|the|an?)\\s+id\\b`, 'gi'),
  // "passport copy", "ID card photo"
  new RegExp(`\\b${ID_DOC}(?![ -]?siz)\\s+(?:\\w+\\s+)?${PICTURE}\\b`, 'gi'),
  // Thai. "รับส่ง" is the school run, not "send".
  new RegExp(`(?<!รับ[-\\s]?)ส่ง[^.!?]{0,80}?${ID_DOC}`, 'gi'),
  new RegExp(`(?:รูป|ภาพ|สำเนา)(?:ถ่าย)?[^.!?]{0,15}?${ID_DOC}`, 'gi'),
  new RegExp(`ขอ\\s*${ID_DOC}`, 'gi'),
  // Burmese puts the document first: "ပတ်စပို့ ဓာတ်ပုံ ပို့ပေးပါ".
  /(?:ပတ်စပို့|နိုင်ငံကူးလက်မှတ်|မှတ်ပုံတင်)[^။?!]{0,60}?(?:ဓာတ်ပုံ|မိတ္တူ|ပို့)/g,
];
// "please don't send your passport", "no need to send", "ไม่ต้องส่ง"
const REFUSAL_BEFORE = /(?:\b(?:don'?t|do not|never|not|no need to|without)\b[^.!?]{0,20}|(?:ไม่ต้อง|อย่า|ห้าม)\s*)$/i;
// "send me your number, do you have a passport" asks two things, neither of
// them for the document. "my passport" is the writer's own.
const NOT_THE_DOCUMENT = new RegExp(`\\b(?:have|hold|bring|my|our)\\b(?:\\s+\\w+){0,3}\\s+${ID_DOC}$`, 'i');

/**
 * Does this message ask for a picture or copy of a passport or ID card?
 *
 * @returns {boolean}
 */
export function asksForIdPhoto(content) {
  const text = String(content || '').replace(/’/g, "'");
  return ID_PHOTO_PATTERNS.some((re) => [...text.matchAll(re)].some((m) =>
    !REFUSAL_BEFORE.test(text.slice(0, m.index)) && !NOT_THE_DOCUMENT.test(m[0])));
}

// How many different people one account may ask about documents before the
// pattern is worth a look. Measured over every message ever sent here — see
// the calibration note in the commit — the only account that screened at any
// scale was EMP-SMHEBC at 23; the next highest asked one person.
export const DOC_SCREEN_SPREAD_ALERT = 5;

/**
 * Count distinct conversations this sender has asked about documents in.
 *
 * Mirrors contactSpread(): returns 0 without querying when the current message
 * is clean, so the overwhelming majority of sends add no latency.
 *
 * @returns {Promise<number>} distinct conversations, including the current one
 */
export async function documentRequestSpread(supabase, senderRef, content, conversationId) {
  if (!documentRequestKind(content)) return 0;

  const since = new Date(
    Date.now() - CONTACT_SPREAD_WINDOW_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data, error } = await supabase
    .from('messages')
    .select('conversation_id, content_original')
    .eq('sender_ref', senderRef)
    .gt('created_at', since)
    .order('created_at', { ascending: false })
    .limit(SCAN_LIMIT);

  // Fail open — a DB hiccup must not stop people from messaging.
  if (error) {
    console.error('[spam-signals] documentRequestSpread query failed:', error.message);
    return 0;
  }

  const convs = new Set([conversationId]);
  for (const row of data || []) {
    if (documentRequestKind(row.content_original || '')) {
      convs.add(row.conversation_id);
    }
  }
  return convs.size;
}

// ─── A job on the other side of the world ───────────────────────────────
//
// EMP-TLZAVL is why this exists. It registered on 2026-11-11, verified a
// phone number in the Cayman Islands, and over the next three days sent the
// same letter to eighteen helpers: a live-in housekeeping position in George
// Town, Grand Cayman, passport and police record required, work permit and
// flight arranged by the employer. To the helper who got furthest it put the
// flight cost back on her — "repaid through payroll over the first couple of
// months" — and every one of those eighteen letters named massage as a
// "bonus". It was found by hand, three days and eighteen women in, because
// the only rule it tripped (documentRequestSpread) alerts and does not act.
//
// It is not the first: EMP-ESWAAB asked two helpers "will u be interested to
// work in Sydney" on 2026-10-12. Both were caught late, by a person reading
// mail. EMP-SMHEBC, which promised trips to Dubai with the travel cost on the
// worker, is deliberately NOT one of these: its job was on Samui and the
// travel was travel. That account is the doc-screening alert's business, and
// the line between the two cases is exactly where this rule is drawn.
//
// WHAT MAKES THIS DIFFERENT FROM EVERY OTHER SIGNAL HERE. The others measure
// behaviour that is ordinary in small amounts and alarming at scale, so they
// count and escalate. This one is not a question of degree: ThaiHelper is for
// households in Thailand (pages/terms.js), a family account cannot lawfully
// place anybody abroad from here, and the first letter is already the whole
// harm — a woman who sends her passport to a stranger recruiting for an
// island she cannot afford to leave does not get that back by us noticing on
// day three. So this one SUSPENDS on the first message, and the people who
// were already written to are told why. Jelena asked for exactly that on
// 2026-11-14, having spent three days away from the alert mailbox.
//
// TWO CONDITIONS, BOTH REQUIRED, AND THE SECOND IS WHAT KEEPS IT HONEST:
//
//   1. the job itself is somewhere that is not Thailand — a named foreign
//      place in a phrase about where the work IS ("based in", "live and work
//      in", "<place> work permit"), never a place merely mentioned, and
//   2. the same message demands identity documents (strictDocumentRequestKind).
//
// Families travelling with their helper are the obvious false positive and
// the reason for condition 1's phrasing: "we go to Japan in April, do you
// have a passport?" names a foreign country and asks about a passport, and
// must never be touched. It is a trip, not a workplace — no honest family
// writes that the POSITION is in Japan. Measured over all 4,117 employer
// messages ever sent here, the only accounts this matches are the recruiting
// ones; see scripts/calibrate-overseas-placement.js, which re-runs the count.
const FOREIGN_PLACE = '\\b(cayman|grand cayman|singapore|hong ?kong|macau|taiwan|japan|tokyo'
  + '|south korea|korea|seoul|dubai|abu dhabi|uae|united arab emirates|saudi arabia|saudi'
  + '|riyadh|jeddah|qatar|doha|kuwait|bahrain|oman|muscat|israel|lebanon|jordan|malaysia'
  + '|kuala lumpur|brunei|australia|sydney|melbourne|perth|brisbane|new zealand|auckland'
  + '|canada|toronto|vancouver|usa|united states|america|new york|california|texas|florida'
  + '|united kingdom|england|scotland|london|ireland|dublin|germany|berlin|switzerland'
  + '|austria|norway|sweden|denmark|finland|netherlands|belgium|france|paris|spain|portugal'
  + '|italy|greece|malta|cyprus|poland|romania|russia|turkey|maldives|mauritius|seychelles'
  + '|south africa|nigeria|kenya|ghana|egypt|morocco|brazil|chile|mexico)\\b';

// Within one sentence. Place names arrive as "George Town, Grand Cayman,
// Cayman Islands", so the gap has to survive commas — an earlier version
// allowed only whole words between the preposition and the place and missed
// the exact sentence this rule was written for.
const GAP = '[^.!?]{0,40}?';

// WHERE THE WORK IS. Said about the job being offered, not about a country
// somebody has been to.
const PLACEMENT_WORK = new RegExp(
  `((based|located|situated|stationed)\\s+(in|on)\\b${GAP}${FOREIGN_PLACE}`
  + `|(position|job|post|placement|employment|role)\\s+(is|will be|would be)\\b${GAP}\\b(in|on)\\b${GAP}${FOREIGN_PLACE}`
  + `|(live|living|reside|residing)\\s+and\\s+work(ing)?\\b${GAP}\\b(in|on)\\b${GAP}${FOREIGN_PLACE}`
  + `|work(ing)?\\s+and\\s+(live|living|reside|residing)\\b${GAP}\\b(in|on)\\b${GAP}${FOREIGN_PLACE}`
  + `|(relocate|relocating|relocation|move|moving|migrate|migrating)\\s+to\\b${GAP}${FOREIGN_PLACE}`
  + `|${FOREIGN_PLACE}${GAP}\\b(work[ -]?permit|working visa|work visa|employment visa|residency)\\b`
  + `|\\b(work[ -]?permit|working visa|work visa|employment visa)\\b${GAP}${FOREIGN_PLACE})`,
  'i'
);

// A country merely in the picture: "did you work in Hong Kong before?", "we
// used to live in UAE", "will u be interested to work in Sydney". The last one
// is recruitment and the first two are small talk, and no regex can tell them
// apart — so this half only ever alerts.
const PLACEMENT_LOOSE = new RegExp(
  `((work|working|job|employed)\\b${GAP}\\b(in|on)\\s+(the\\s+)?${FOREIGN_PLACE}`
  + `|(live|living|lived|stay|staying)\\b${GAP}\\bin\\s+(the\\s+)?${FOREIGN_PLACE})`,
  'i'
);

// Asked OF her, not offered TO her: "did you work in Hong Kong?", "have you
// been to Singapore?" — a question about her own history, which is both
// ordinary and the likeliest way an honest family trips this.
const ABOUT_HER_PAST = /\b(did|do|have|has|had|were|was|where|which|how long)\b[^.!?]*\?/i;

// Thailand named in the same message. Martin Brehm wrote that he was living in
// Singapore and moving to Chiang Mai; the job was always here. An account
// recruiting for abroad does not mention the country it is recruiting out of
// as the workplace — Colin Massias never wrote the word Thailand once in
// eighteen letters. Where Thailand is in the message, this drops to an alert.
const THAI_PLACE = new RegExp(
  '\\b(thailand|thai|bangkok|chiang ?mai|chiang ?rai|phuket|pattaya|hua ?hin|krabi|ao ?nang'
  + '|samui|phangan|koh |chonburi|rayong|nonthaburi|samut|khon ?kaen|udon|isaan|isan|pai)\\b',
  'i'
);

/**
 * Is this employer talking about a job located outside Thailand?
 *
 * Employer → helper only, and deliberately so: a helper writing "I worked in
 * Singapore for two years" is describing her own CV, which is hers to
 * describe. The caller is responsible for not passing helper messages here.
 *
 * `strong` is the half that can cost an account: the message says where the
 * WORK is, it is not a question about her past, and Thailand is nowhere in
 * it. Everything else is `strong: false` and only ever alerts — "will u be
 * interested to work in Sydney" (EMP-ESWAAB, suspended 2026-10-12) lands
 * there, and so does a family asking "did you work in Hong Kong before?",
 * which must never cost anybody anything.
 *
 * @returns {{place: string, strong: boolean} | null}
 */
export function placementAbroad(content) {
  const text = String(content || '');
  if (!text) return null;
  const hit = PLACEMENT_WORK.exec(text) || PLACEMENT_LOOSE.exec(text);
  if (!hit) return null;
  const place = new RegExp(FOREIGN_PLACE, 'i').exec(hit[0]);
  // The sentence the place sits in, for the question test.
  const sentence = text.slice(0, hit.index + hit[0].length).split(/[.!?]/).pop() + '?';
  const strong = PLACEMENT_WORK.test(text)
    && !ABOUT_HER_PAST.test(sentence)
    && !THAI_PLACE.test(text);
  return { place: place ? place[0] : hit[0].slice(0, 40), strong };
}

/**
 * The suspending version: the job itself is abroad AND the same message
 * demands identity documents. Both halves are required — see the note above
 * the regexes, and scripts/calibrate-overseas-placement.js for the count.
 *
 * @returns {{place: string, documents: 'send'|'screen'} | null}
 */
export function overseasPlacement(content) {
  const found = placementAbroad(content);
  if (!found || !found.strong) return null;
  const documents = strictDocumentRequestKind(content);
  if (!documents) return null;
  return { place: found.place, documents };
}

// ─── Asking a helper for a personal service ─────────────────────────────
//
// People sign up here to clean, cook, mind children and drive. Being asked
// instead to massage the person who hired them is a different job, asked of
// somebody who is often alone in a stranger's home and in no position to say
// no comfortably.
//
// WHAT THE WHOLE CORPUS SAYS. Across every message ever sent on this platform,
// exactly three employer accounts have ever written one of these words:
//
//   EMP-GGTY8U  Paul Scott        suspended — wanted daily massages, bought a table
//   EMP-SGYS4L  Johan Andersson   suspended — pressed a housekeeper after she declined
//   EMP-HPM2HW  Shaik Emam        warned 2026-10-19 — asked twelve people, one of
//                                 whom he directed to his condo for an oil massage
//                                 at 1,000 baht after she had quoted for cleaning
//
// Three for three. Not one honest family has ever tripped this, which is rare
// enough in a content rule to be worth stating — and not a reason to trust it
// blindly, because the obvious false positive has simply not happened yet: a
// family caring for a bedridden parent who needs their legs rubbed is a real
// household job, and suspending them on a regex would be far worse than the
// thing it prevents.
//
// SO IT ESCALATES RATHER THAN DECIDES:
//
//   never warned   alert the admin, deliver the message. A human reads the
//                  conversation, which is how all three of these were caught.
//   already warned suspend, and refuse the message. The warning letter says
//                  exactly this will happen, so it is the letter being kept
//                  rather than a new judgement being made by a pattern.
//
// Matching a body part or a target, never the bare word: "massage" alone also
// appears in a helper's own profile text and in perfectly ordinary sentences.
const SOLICIT_WORDS = '(massage|นวด)';
const SOLICIT_TARGET = '(me|my|mine|you|your|yourself|ผม|ฉัน|ดิฉัน|ให้ผม|ให้ฉัน)';

const SOLICITATION = new RegExp(
  // "can you do massage", "do you do massage", "massage for me"
  `((can|could|do|would|will)\\s+(you|u)(\\s+\\w+){0,3}\\s+${SOLICIT_WORDS}`
  + `|${SOLICIT_WORDS}(\\s+\\w+){0,2}\\s+(for|on)\\s+${SOLICIT_TARGET}`
  + `|(body|oil|full[ -]?body)\\s*${SOLICIT_WORDS}`
  + `|${SOLICIT_WORDS}\\s*(with\\s+oil|บน|ให้)`
  // assisted stretching of the employer's own body — the wording EMP-HPM2HW
  // used in sixteen of his twenty-one messages, and never the word "massage".
  + `|stretch(ing)?(\\s+\\w+){0,3}\\s+(my|me|on me)\\b`
  + `|(assisted|simple|light|body)\\s+stretch(ing)?`
  + `|stretch\\s+my\\s+body`
  // "can we do a daily massage", "may I have a massage" — the request does not
  // have to be addressed as a question to the helper to be the same request.
  + `|(can|could|shall|may|should)\\s+(we|i)(\\s+\\w+){0,4}\\s+${SOLICIT_WORDS}`
  // "u cant massage?", "you can't massage" — a refusal being pushed back on,
  // which is the shape the pressing takes once somebody has already said no.
  + `|(you|u)\\s*(can'?t|cant|cannot|dont|don'?t)(\\s+\\w+){0,2}\\s*${SOLICIT_WORDS})`,
  'i'
);

/**
 * Is this employer asking the helper to perform a personal service on them?
 *
 * Employer → helper only. A helper who offers massage in her own profile is
 * advertising a skill she has, which is hers to offer; the caller is
 * responsible for not passing helper messages in here.
 *
 * @returns {boolean}
 */
export function isSolicitation(content) {
  const text = String(content || '');
  return !!text && SOLICITATION.test(text);
}

// The same words, but merely PRESENT rather than asked for.
//
// isSolicitation() above matches a request — "can you massage me". It missed
// both cases found in the 2026-11-18 sweep, because neither asked:
//
//   EMP-DZCDRL  a live-in job ad whose wish-list reads "young adult woman
//               (21-35)", "interest in traditional Thai massage", "train
//               together", and in one version "a person partner for my
//               rehabilitation and developmental needs. 22-40 years old."
//               Nothing is requested; the requirement simply sits in the ad.
//   EMP-TLZAVL  suspended by hand for overseas placement, and this would have
//               flagged it four days earlier.
//
// Across 4,241 employer messages this matches 8 accounts. Five are the ones
// this file already names; the other three are a man replying to a helper who
// advertises massage as her own skill, another doing the same, and one asking
// an assistant to ORDER massages as an errand. Call it one unnecessary mail
// every ten weeks — cheap for an alert, which is all this drives. It never
// suspends: only isSolicitation() does that, and only after a warning.
const PERSONAL_SERVICE_WORDS = /(massage|นวด|stretch)/i;

/**
 * Does an employer's message mention a personal service at all?
 *
 * Alert-only, and deliberately crude. Judging whether "I may even give you a
 * call for home massage" is a man crossing a line or a customer answering a
 * masseuse's own advert is not something a pattern can do — a person reads it
 * in ten seconds and the helper's profile is right there.
 */
export function mentionsPersonalService(content) {
  const text = String(content || '');
  return !!text && PERSONAL_SERVICE_WORDS.test(text);
}

/**
 * The moderation command to print in an alert mail.
 *
 * Every alert used to end in `scripts/suspend-employer.js <ref>`, including the
 * ones about helpers — and that script refuses anything that is not an EMP-
 * ref, so a helper alert ended in a command that exits with a usage error. The
 * tool takes both sides now; this is the one place that names it.
 */
export function suspendCommand(ref) {
  return `node scripts/suspend-account.js ${ref} --dry-run`;
}

// ─── Outreach volume ────────────────────────────────────────────────────
//
// contactSpread above only fires once a handoff is actually in a message.
// EMP-B4MUCP sent 110 messages containing no contact info at all ("are you
// available to work for us?") before any link appeared — a scammer who builds
// rapport first, or who moves people to LINE by voice note, never trips it.
// So we also bound how many NEW people one account may approach.
//
// WHAT COUNTS AS OUTREACH — redefined 2026-09-28.
//
// This used to count conversation ROWS: one event per request that created a
// conversation. 551 of the 1769 conversations ever created (31%) never carried
// a single message. Opening a chat and not writing is an ordinary thing to do
// from a profile page, and it reaches nobody — an empty thread is filtered out
// of both inboxes. Counting those made the number mean something other than
// what the alert mail claimed it meant: TH-BKBNIB tripped the alert at 31 on
// 2026-09-27 having actually written to 16 families, every message one of our
// own quick-reply buttons.
//
// An outreach event is now the FIRST MESSAGE in a conversation — you spoke to
// somebody who had not spoken to you. Replies never count, empty threads never
// count, and the figure in the alert is the number of people really approached.
//
// Busiest 30-day window per account under that definition, whole corpus
// (helper figures re-measured 2026-10-22 over all 1076 helper accounts):
//
//                         helpers   families
//   median                      2          3
//   p90                        11         13
//   highest honest             28         27   (TH-BKBNIB, EMP-BXMD0E)
//   confirmed scam              —        122   (EMP-B4MUCP)
//
// Helpers are now the majority of senders here, and what they are doing is
// applying for jobs. The thresholds below sit above every honest account on
// either side, which is why the alert mail says what normal looks like for
// the role it is talking about.
export const OUTREACH_WINDOW_DAYS = 30;
export const OUTREACH_ALERT = 30; // 7% above the highest honest account
// FAMILIES ONLY since 2026-11-09 — see the note in outreachGate(). A helper
// is never mailed about for volume alone, at any number.
export const OUTREACH_BLOCK = 60; // 114% above it, half the confirmed scam
// The busiest honest account on each side, for the alert mail. A number 30 is
// remarkable for is not the same number on both sides of the platform.
export const OUTREACH_HONEST_MAX = { helper: 28, employer: 27 };
// Unverified FAMILIES get a tighter ceiling. p90 of all accounts is 13 per 30
// days, so this is invisible to ~95% of families; the rare heavy recruiter who
// hits it is asked to verify a phone number rather than turned away. That is
// the point: volume is cheap, a real phone number is not, which is what makes
// it expensive to run an account like EMP-B4MUCP.
//
// FAMILIES ONLY — narrowed 2026-10-22. A cap whose entire purpose is to ask
// for a phone number may only be applied to somebody who is required to give
// one. Families are: phone verification has been mandatory at signup since
// 2026-09-16. Helpers are not, and deliberately so — they may verify, they
// never have to. Applying this to them charged them for declining something
// we told them was optional, and it was the only limit on this side that had
// ever bitten: both helpers it stopped (TH-1PVSSB, TH-JH21GH) were job
// seekers writing "did you get nanny?" to one family after another, and both
// sat pinned at exactly 25 — the cap, not their behaviour.
//
// The asymmetry is the whole design, not an oversight. Of 1076 helper
// accounts, zero have ever been suspended; every moderation case in the
// platform's history has been a family. We police the side that has produced
// the harm, and the other limits below (60 per 30d, 40 per day, the first
// day) stay in place for helpers as a net that no helper has ever touched.
export const OUTREACH_UNVERIFIED_BLOCK = 25;

// ─── The first day ───────────────────────────────────────────────────
//
// The 30-day window above cannot see a brand-new account. EMP-SMHEBC
// registered at 11:04 on 2026-10-02, verified a phone at 11:07, and sent the
// same Thai template to 16 helpers at two-minute intervals — carrying terms
// that put the travel cost on the worker and promised trips to Dubai. Sixteen
// is half of OUTREACH_ALERT, so nothing fired, and it was found by hand a day
// later. Volume over a month is the wrong question for an account four hours
// old; what it did on day one is the whole signal.
//
// Measured over all 210 families, first-message recipients inside 24h of
// signup:
//
//                        active    suspended
//   median                    0           10
//   p90                       4           22
//   highest                  17           23
//
// ALERT at 12. Five of 198 active accounts would ever have hit it — five mails
// in six months — and it sits well below the honest maximum of 17, so a busy
// real family is mailed about, never stopped.
//
// BLOCK at 20, above every honest account on record and below the busiest
// scam. Deliberately a wide gap from the alert: between 12 and 20 somebody is
// looked at, not cut off. A family that genuinely needs 20 openings on its
// first day can do them on its second — the counter is a 24h window, not a
// permanent ceiling.
export const OUTREACH_FIRST_DAY_HOURS = 24;
export const OUTREACH_FIRST_DAY_ALERT = 12;
export const OUTREACH_FIRST_DAY_BLOCK = 20;

/**
 * Is this account inside its first day?
 *
 * Returns false for a missing createdAt, so a caller that forgets to select
 * the column loses the extra check rather than applying it to everyone — the
 * same fail-open direction as every other gate here.
 */
export function isFirstDay(createdAt, now = Date.now()) {
  if (!createdAt) return false;
  const age = now - new Date(createdAt).getTime();
  return Number.isFinite(age) && age >= 0
    && age < OUTREACH_FIRST_DAY_HOURS * 60 * 60 * 1000;
}

/**
 * The tighter unverified cap only applies once people can actually verify.
 * With no Twilio credentials configured there is no way to lift it, so a
 * legitimate heavy recruiter would be blocked with no path out — the highest
 * honest account on record approached 27 people in 30 days, past the
 * unverified cap. Keying this on the credentials makes the tier switch itself
 * on the moment SMS starts working, and stay off until then.
 *
 * And it only applies to families. A helper is never required to verify a
 * phone number, so the tighter cap has nothing to ask her for: it would be a
 * penalty for declining something optional, which is why it is skipped for
 * her entirely. See OUTREACH_UNVERIFIED_BLOCK. Role is required rather than
 * defaulted, so a new call site cannot silently re-apply it to helpers.
 */
export function outreachCapFor(phoneVerified, role) {
  if (role === 'helper') return OUTREACH_BLOCK;
  if (phoneVerified) return OUTREACH_BLOCK;
  if (!process.env.TWILIO_ACCOUNT_SID) return OUTREACH_BLOCK;
  return OUTREACH_UNVERIFIED_BLOCK;
}
export const OUTREACH_DAILY_BLOCK = 40; // 54% above the busiest honest day (26)

// New bucket name on purpose. The rows in 'conversation-start' were written at
// conversation creation and mean something else — mixing them in would keep
// counting empty threads for another 30 days. They age out on their own.
const OUTREACH_BUCKET = 'outreach-sent';
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Record one outreach event. Called after a first message is actually stored,
 * so the counter only ever holds people who were really approached.
 */
export async function recordOutreach(ref) {
  await recordRateLimit({ bucket: OUTREACH_BUCKET, key: ref });
}

function outreachAlertLines({ ref, role, inWindow, today, cap, blocked, phoneVerified, firstDay }) {
  const isHelper = role === 'helper';
  const honest = OUTREACH_HONEST_MAX[isHelper ? 'helper' : 'employer'];
  return [
    `${ref} (${role}) has sent a first message to ${inWindow} different`,
    `${isHelper ? 'families' : 'helpers'} in the last ${OUTREACH_WINDOW_DAYS} days, ${today} of them in the last 24 hours.`,
    '',
    // The 30-day number is near-meaningless for an account that is hours old,
    // and reading this mail as a volume notice is exactly how EMP-SMHEBC's 16
    // openings went unread. Say which question is being asked.
    ...(firstDay
      ? [
          `THIS ACCOUNT IS LESS THAN ${OUTREACH_FIRST_DAY_HOURS} HOURS OLD. Read the`,
          'messages, not the number. What matters is whether the openings are one',
          'text sent many times.',
          ...(isHelper
            ? [
                'On day one the median helper approaches 0 families, so does the 90th',
                'percentile, and the busiest one on record reached 11. No helper account',
                'has ever been suspended, so there is no scam shape to compare against —',
                'an unusual number here is unusual, not yet wrong.',
              ]
            : [
                'On day one the median family approaches 0 helpers and the busiest honest',
                "one ever reached 17. A suspended account's median is 10.",
              ]),
          `(First-day limits: alert at ${OUTREACH_FIRST_DAY_ALERT}, block at ${OUTREACH_FIRST_DAY_BLOCK}.)`,
          '',
        ]
      : []),
    blocked
      ? `This attempt was BLOCKED (limits: ${cap} per ${OUTREACH_WINDOW_DAYS}d, ${OUTREACH_DAILY_BLOCK} per day).`
      : isHelper
        ? `Still allowed — block is ${cap} per ${OUTREACH_WINDOW_DAYS}d. Volume alone`
          + ' never mails about a helper; this is the first-day check.'
        : `Still allowed — alert threshold is ${OUTREACH_ALERT}, block is ${cap}.`,
    phoneVerified
      ? 'Phone: verified.'
      : isHelper
        ? 'Phone: not verified — helpers never have to, so the full cap applies.'
        : cap === OUTREACH_BLOCK
          ? 'Phone: not verified, but SMS is not configured yet, so the full cap applies.'
          : `Phone: NOT verified — that is why the cap is ${OUTREACH_UNVERIFIED_BLOCK} rather than ${OUTREACH_BLOCK}.`,
    '',
    'Replies do not count, and neither does opening a chat without writing.',
    '',
    ...(isHelper
      ? [
          `For a helper this is high: the busiest honest helper on record`,
          `approached ${honest} families in 30 days. But a helper at this volume is`,
          `applying for jobs, and the quick-reply buttons on her dashboard make`,
          `every opening line identical by design — identical text here is our`,
          `wording, not hers. Read the conversations before reading the number.`,
        ]
      : [
          `A busy legitimate family does reach the alert threshold — the highest`,
          `honest account on record approached ${honest} helpers in 30 days.`,
        ]),
    '',
    // Volume alone never suspends a helper — standing instruction, 2026-10-22.
    // She is applying for jobs; the busiest one on record approached 28
    // families and was entirely honest. Printing the suspend command here
    // made suspension look like the expected next step, which for this
    // signal, on this side, it is not. A helper is suspended for what she
    // writes (the contact-link and shortener alerts still offer the command),
    // never for how many people she wrote to.
    ...(isHelper
      ? [
          'Volume is not a reason to suspend a helper. If the messages themselves',
          'are wrong, that is a different alert and a different decision.',
        ]
      : [`Check before acting: ${suspendCommand(ref)}`]),
  ];
}

/**
 * May this account approach one more person?
 *
 * Asked in two places, because a conversation and its first message are two
 * separate requests: /api/conversations refuses to create the thread, and
 * /api/messages refuses the first message inside a thread that already exists.
 * Without the second check an account could open a hundred empty threads while
 * this counter sat at zero — they cost nothing now — and then write into all
 * of them unchecked.
 *
 * Alerts the admin at most once per account per day, whether or not the
 * attempt ends in a block.
 *
 * Callers MUST pass createdAt — without it the first-day check silently does
 * not apply, which is the fail-open direction but also the whole point of the
 * check. See isFirstDay().
 *
 * @returns {Promise<'phone'|'volume'|null>} null when the caller may proceed.
 *   'phone' when verifying a number would lift the cap right now, 'volume'
 *   when it would not (already verified, or a brake that a phone number does
 *   not lift). The caller turns that into an error code so the user is told
 *   which it is — the unverified cap exists to ask for a phone number, not to
 *   turn people away.
 */
export async function outreachGate({ ref, role, phoneVerified, createdAt }) {
  const cap = outreachCapFor(phoneVerified, role);
  const firstDay = isFirstDay(createdAt);
  const [inWindow, today] = await Promise.all([
    countRateLimit({
      bucket: OUTREACH_BUCKET,
      key: ref,
      windowMs: OUTREACH_WINDOW_DAYS * DAY_MS,
    }),
    countRateLimit({ bucket: OUTREACH_BUCKET, key: ref, windowMs: DAY_MS }),
  ]);

  // `today` is the 24h count, which for an account inside its first day IS its
  // first-day count — no separate counter needed.
  const firstDayBlocked = firstDay && today >= OUTREACH_FIRST_DAY_BLOCK;
  const blocked = inWindow >= cap || today >= OUTREACH_DAILY_BLOCK || firstDayBlocked;
  const firstDayAlert = firstDay && today + 1 >= OUTREACH_FIRST_DAY_ALERT;

  // VOLUME NEVER MAILS ABOUT A HELPER — switched off 2026-11-09.
  //
  // OUTREACH_ALERT sits at 30 and the busiest honest helper ever measured
  // reached 28, so every diligent job seeker trips it by construction. What
  // the mails actually contained, read before switching this off: TH-Z6JYSR
  // sent "Hi" to 37 families and the same self-introduction ("My name is Naw
  // Var. I am 22 years old. I am From Myanmar.") to 25 of them; TH-1PVSSB
  // sent "Hello", "Good morning" and a note about cooking Thai food. Those
  // are applications. Of 1076 helper accounts none has ever been suspended,
  // so this signal produced mail on this side that could never end in a
  // decision.
  //
  // A helper can still produce the FIRST-DAY mail below, and the content
  // signals (contactSpread, links, shorteners) are untouched — those are what
  // has ever caught anything. The 60-per-30d and 40-per-day brakes also still
  // block; they just no longer announce themselves for a helper.
  const volumeAlert = role !== 'helper' && (blocked || inWindow + 1 >= OUTREACH_ALERT);

  // One alert per account per day, whether it ends in a block or not.
  if (volumeAlert || firstDayAlert) {
    const fresh = await countRateLimit({
      bucket: 'outreach-alert',
      key: ref,
      windowMs: DAY_MS,
    });
    if (fresh === 0) {
      await recordRateLimit({ bucket: 'outreach-alert', key: ref });
      notifyAdminOfSpamSignal({
        subject: firstDay
          ? `\u{1F6A8} First day: ${role} ${ref} approached ${today} people hours after signing up`
          : `\u{1F6A8} Outreach volume: ${role} ${ref} (${inWindow} in ${OUTREACH_WINDOW_DAYS}d)`,
        lines: outreachAlertLines({ ref, role, inWindow, today, cap, blocked, phoneVerified, firstDay }),
      });
    }
  }

  if (blocked) {
    console.warn(`[spam] blocked outreach from ${ref}: ${inWindow} in ${OUTREACH_WINDOW_DAYS}d, ${today} today`);
    // Verifying only helps when the 30-day cap is the tighter unverified one
    // AND that is what was actually hit — not when the daily brake tripped,
    // and not when the first-day block did. A number lifts neither of those,
    // so offering it there would send someone to verify for nothing.
    const liftable = !phoneVerified
      && cap === OUTREACH_UNVERIFIED_BLOCK
      && inWindow >= cap
      && today < OUTREACH_DAILY_BLOCK
      && !firstDayBlocked;
    return liftable ? 'phone' : 'volume';
  }

  return null;
}

/**
 * Mail the admin inbox about a spam signal. Same destination as
 * /api/report-content — moderation is manual and mail-driven for now.
 * Never throws: a failed alert must not fail the user's request.
 */
export async function notifyAdminOfSpamSignal({ subject, lines }) {
  if (!process.env.RESEND_API_KEY || !process.env.ADMIN_EMAIL) return;
  try {
    const { Resend } = await import('resend');
    const resend = new Resend(process.env.RESEND_API_KEY);
    await resend.emails.send({
      from: 'ThaiHelper <noreply@thaihelper.app>',
      to: process.env.ADMIN_EMAIL,
      subject,
      text: lines.join('\n'),
    });
  } catch (err) {
    console.error('[spam-signals] admin alert failed:', err.message);
  }
}

// ─── REGISTRATION RESEMBLANCE ───────────────────────────────────────────────
//
// The admin already gets a mail for every new family (sendAdminNotification).
// On 2026-09-15 Jelena spotted the fourth incarnation of one scam family in
// that mail by eye, and had to ask for the comparison by hand. This puts the
// comparison in the mail.
//
// It does NOT block, score, or suspend. It attaches what a human would want to
// know before deciding — because the thing that actually caught this account
// was a person reading the mail, and the goal is to make that reading faster.
//
// WHAT IS DELIBERATELY NOT HERE — measured on real traffic, 2026-09-15:
//
//   Signup speed. 75 of 147 verified accounts confirm their email in under
//   30 seconds. Not a signal, it just means the inbox was open.
//
//   Opening many conversations fast. The busiest first 20 minutes on record
//   belongs to Grant Rieger (14 conversations), a legitimate family — ahead
//   of Elizabeth Borough (13) and both later scam accounts (11 each). A
//   threshold that catches the scam catches honest new families first. This
//   is why there is no burst rule anywhere in this file.
//
//   City/area mismatch. "Hua Takhe Market" under Bangkok and "Prachuap Khiri
//   Khan" under Hua Hin are correct sub-districts, not contradictions.
//
//   Registering shortly after a suspension. This one looked compelling —
//   Meredith came 31h after Elizabeth was stopped, Helen 14 minutes after
//   Anita. A point-in-time replay over all 164 registrations killed it: a 48h
//   window flags 11 accounts on timing alone and every one is a real family,
//   while both scam accounts it would have caught were already caught by the
//   rule below. It adds noise and nothing else.
//
// What is left compares what the person typed with what an account we stopped
// typed — an observation about a SUSPENDED account rather than a guess about
// this one.

/**
 * Notes for the admin registration mail. Empty array = nothing remarkable.
 *
 * @returns {Promise<string[]>} human-readable lines, most specific first
 */
// ─── Link shorteners ────────────────────────────────────────────────
//
// A shortener hides where a link goes, which is the whole point of using one
// in a phishing message. "Support ThaiHelper" (EMP-6J3VUE) sent ten helpers
// https://tinu.be/ThaiHelper on 2026-09-27 telling them their account was
// suspended; nothing in the platform looked at it, and the account was only
// found 21 hours later because Jelena happened to re-read the signup mail.
//
// Calibrated against the whole message corpus rather than by feel. Across
// every message ever sent, exactly 14 contain a shortener: the attacker's 10,
// and 4 maps.app.goo.gl links from families sharing their home address. So the
// rule below reports the 10 and leaves the 4 alone — no false positive on the
// record at all.
//
// Reported, never blocked. A family is entitled to send a short link, and
// blocking would teach the next attacker to spell the domain differently. The
// point is that a human sees it the same hour instead of the next day.
const SHORTENER_HOSTS = [
  'tinu.be', 'bit.ly', 't.ly', 'tinyurl.com', 'cutt.ly', 'rb.gy',
  'is.gd', 'ow.ly', 'rebrand.ly', 'shorturl.at', 'qrco.de',
  's.id', 'short.link', 'shorte.st', 'adf.ly', 'v.gd', 'buff.ly',
];

// Google Maps place links live on goo.gl and are the single most common
// legitimate short link here — families send their address that way. Never
// report those.
const SHORTENER_ALLOW = /maps\.app\.goo\.gl|goo\.gl\/maps/i;

/**
 * Shortener domains present in a message. Empty array for almost every
 * message ever sent, so calling it costs nothing.
 *
 * @param {string} content
 * @returns {string[]}
 */
export function shortenerLinks(content) {
  if (typeof content !== 'string' || !content) return [];
  const text = content.replace(SHORTENER_ALLOW, ' ');
  const found = new Set();
  for (const host of SHORTENER_HOSTS) {
    // Require a host boundary so "bit.ly" does not fire on "rabbit.lyrics".
    const re = new RegExp(`(?:^|[^a-z0-9.-])${host.replace(/\./g, '\\.')}(?:[/?#]|\\b)`, 'i');
    if (re.test(text)) found.add(host);
  }
  return [...found];
}

// A role combination shared by more accounts than this says nothing about the
// one that just signed up. Measured: the distinctive suspended combinations are
// shared by 0 or 1 other account, the useless ones by 23 and 26.
export const RESEMBLANCE_MAX_SHARED = 2;

// Share of three-word phrases two job texts must have in common. Replayed over
// all 322 registrations on 2026-11-17 with the role labels stripped: the one
// real pair (Helen Goodies / Anita Musket, same scam family) sits at 0.115,
// the closest pair of unrelated families at 0.083. The gap is thin because the
// texts are short — move this only after replaying it.
export const JOB_TEXT_OVERLAP_MIN = 0.1;
const JOB_TEXT_MIN_PHRASES = 8;

// Addresses at these hosts say nothing about who owns them.
const FREEMAIL = /^(gmail|googlemail|yahoo|ymail|hotmail|outlook|live|msn|icloud|me|mac|proton|protonmail|pm|aol|gmx|web|mail|yandex|qq|naver|163|126)\./;

function mailDomain(email) {
  const d = (email || '').trim().toLowerCase().split('@')[1] || '';
  return d && !FREEMAIL.test(d) ? d : '';
}

// buildJobDetailsPatch flattens the per-role boxes into one text and puts our
// own label in front of each ("Nanny & Babysitter: …"). Left in, two families
// who ticked the same boxes share phrases neither of them wrote — which is
// what made unrelated texts look 11% alike on the first replay.
function jobPhrases(text) {
  const words = (text || '')
    .replace(/(^|\n)\s*[A-Za-z][A-Za-z &/]{2,40}:\s/g, '$1')
    .toLowerCase()
    .replace(/[^a-z0-9฀-๿\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const out = new Set();
  for (let i = 0; i + 2 < words.length; i += 1) out.add(words.slice(i, i + 3).join(' '));
  return out;
}

export function jobTextOverlap(a, b) {
  const A = jobPhrases(a);
  const B = jobPhrases(b);
  if (A.size < JOB_TEXT_MIN_PHRASES || B.size < JOB_TEXT_MIN_PHRASES) return 0;
  let shared = 0;
  for (const p of A) if (B.has(p)) shared += 1;
  return shared / (A.size + B.size - shared);
}

export async function registrationResemblance(
  supabase,
  { employerRef, lookingFor, createdAt, email, jobDescription },
) {
  const notes = [];
  const now = createdAt ? new Date(createdAt) : new Date();

  const { data: rows, error } = await supabase
    .from('employer_accounts')
    .select('employer_ref, first_name, last_name, email, looking_for, job_description, status_changed_at')
    .eq('status', 'suspended');

  // How many accounts we have NOT stopped tick the same boxes — the number
  // that decides whether a match means anything. See RESEMBLANCE_MAX_SHARED.
  const { data: peers } = await supabase
    .from('employer_accounts')
    .select('looking_for, status');

  // Never compare an account against itself. Can't happen on a live signup —
  // a brand-new account is not suspended — but it silently poisons any replay
  // over historical data, which is how this rule gets re-calibrated.
  const suspended = (rows || []).filter((s) => s.employer_ref !== employerRef);

  // Never let this break a signup: the mail is a courtesy, the account is real.
  if (error) return notes;

  const who = (s) => `${s.first_name} ${s.last_name} (${s.employer_ref})`;

  // Something the person typed that an account we stopped also typed. These
  // are the lines that can open a mail. A shared phone number is not among
  // them only because it never gets this far: signup refuses it outright
  // (phone_blocked).
  const sameText = suspended
    .map((s) => ({ s, overlap: jobTextOverlap(jobDescription, s.job_description) }))
    .filter((x) => x.overlap >= JOB_TEXT_OVERLAP_MIN)
    .sort((a, b) => b.overlap - a.overlap);
  if (sameText.length) {
    notes.push(
      'Job text shares wording with a suspended account: '
      + sameText.map((x) => `${who(x.s)}, ${Math.round(x.overlap * 100)}% of phrases`).join('; ')
    );
  }

  const domain = mailDomain(email);
  const sameDomain = domain ? suspended.filter((s) => mailDomain(s.email) === domain) : [];
  if (sameDomain.length) {
    notes.push(`Same mail domain (${domain}) as a suspended account: ${sameDomain.map(who).join(', ')}`);
  }

  // The same combination of roles as an account we stopped. Measured over all
  // 164 registrations, judged only against what was already suspended at the
  // time: 2 hits, both scam accounts, no false positive ever. It would have
  // flagged Meredith Francis a full day before a helper reported her.
  //
  // IT DID START CRYING WOLF, on 2026-10-02. Ivy Chow was suspended wanting
  // «housekeeper» — which 26 families we have never doubted also tick — and
  // every housekeeper signup since has produced a mail reading "Wants exactly
  // what a suspended account wanted". Two went out that morning, both for
  // ordinary families, and they are indistinguishable from the real thing.
  // Suspending Maxime IORI the same day added «nanny, housekeeper», shared by
  // 23 more.
  //
  // So the match is only reported when the combination is actually rare. The
  // suspended set splits cleanly in two: «housekeeper» (26 peers) and
  // «nanny, housekeeper» (23) carry no information, and the other seven are
  // shared by one account or none. Nothing in between — which is what makes a
  // cutoff of 2 safe rather than a guess.
  //
  // AND AGAIN on 2026-11-15, past the rarity cutoff. Michael Tullos, retiring
  // to Chiang Mai, ticked «housekeeper, chef, driver» — as had Johan
  // Andersson, suspended six weeks earlier for something that had nothing to
  // do with which boxes he ticked. A rare combination is rare because there
  // are many combinations, not because it says anything about the person.
  // Replayed over all 322 registrations the rule fired for six accounts: the
  // two scam accounts from September and four ordinary families — and every
  // hit since the phone number became mandatory (2026-10-02) was a family.
  //
  // So the roles no longer open a mail. They are one more line under a note
  // that already stands on something the person wrote. The price, knowingly
  // paid: Meredith Francis would not be flagged today — her text shared
  // nothing with Elizabeth Borough's, only the boxes did.
  const wanted = (lookingFor || '').trim().toLowerCase();
  if (wanted && notes.length) {
    const sharedByOthers = (peers || []).filter(
      (p) => p.status !== 'suspended'
        && (p.looking_for || '').trim().toLowerCase() === wanted
    ).length;
    const twins = sharedByOthers > RESEMBLANCE_MAX_SHARED
      ? []
      : suspended.filter((s) => (s.looking_for || '').trim().toLowerCase() === wanted);
    if (twins.length) {
      notes.push(
        `Also ticks the same roles as ${twins.length === 1 ? 'a suspended account' : `${twins.length} suspended accounts`}: `
        + twins.map(who).join(', ')
      );
    }
  }

  // When something did match, say how fresh the precedent is — not as a rule
  // of its own (see the note above on why the timing window was dropped) but
  // as context for the one line that did fire.
  if (notes.length) {
    const last = suspended
      .filter((s) => s.status_changed_at)
      .map((s) => ({ ...s, hours: (now - new Date(s.status_changed_at)) / 36e5 }))
      .filter((s) => s.hours >= 0)
      .sort((a, b) => a.hours - b.hours)[0];
    if (last && last.hours <= 48) {
      notes.push(
        `For context: ${last.first_name} ${last.last_name} (${last.employer_ref}) was suspended `
        + `${last.hours < 1 ? `${Math.round(last.hours * 60)} minutes` : `${Math.round(last.hours)} hours`} ago.`
      );
    }
  }

  return notes;
}
