/**
 * Soft-pill badge that shows whether a helper is currently:
 *   - 'available'       — actively looking for work (teal)
 *   - 'open_to_offers'  — has a job but interested in offers (gold)
 *   - 'working'         — has a job, doesn't want to be contacted (navy)
 *   - 'hidden'          — profile taken offline by the helper (grey)
 *
 * Used on helper cards, the "Recently joined" panel, and the helper's
 * own profile dashboard. Defaults to 'available' when status is missing
 * or unrecognised so existing rows pre-migration still render.
 *
 * Note: a 'hidden' helper is filtered out of every public list before it
 * reaches a family, so that pill is only ever seen by the helper on their
 * own dashboard. Mirrors EmployerStatusPill's 'hidden' on the family side.
 */

// "Looking for work" instead of "Available": families read "Available" as
// "online right now / instantly bookable" — the status means job-seeking.
const LABELS = {
  available:      { en: 'Looking for work', th: 'กำลังหางาน',
  my: "အလုပ်ရှာနေတာ", },
  open_to_offers: { en: 'Open to offers',   th: 'เปิดรับข้อเสนอ',
  my: "ကမ်းလှမ်းချက်များအတွက် ဖွင့်လှစ်ထားသည်", },
  working:        { en: 'Working',          th: 'มีงานแล้ว',
  my: "အလုပ်လုပ်နေသည်", },
  hidden:         { en: 'Hidden',           th: 'ซ่อนโปรไฟล์',
  my: "ဝှက်ထားသည်", },
};

// Soft pill styles using brand colour tokens with low-alpha backgrounds.
// Order: bg + text + (optional) border.
const STYLES = {
  available:      'bg-primary/10 text-primary',
  open_to_offers: 'bg-gold/15 text-[#A6612A]',
  working:        'bg-on-background/10 text-on-background/75',
  hidden:         'bg-on-background/10 text-on-background/60',
};

export default function AvailabilityPill({ status, lang = 'en', size = 'md', className = '' }) {
  const key = LABELS[status] ? status : 'available';
  const label = LABELS[key][lang === 'th' ? 'th' : 'en'];
  const colour = STYLES[key];
  const sizeClasses = size === 'sm'
    ? 'px-2 py-0.5 text-[10px]'
    : 'px-2.5 py-1 text-xs';
  return (
    <span className={`inline-flex items-center font-semibold rounded-full ${sizeClasses} ${colour} ${className}`}>
      {label}
    </span>
  );
}

export const AVAILABILITY_VALUES = Object.keys(LABELS);
export const AVAILABILITY_LABELS = LABELS;
