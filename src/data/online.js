// নমুনা: অন্য কোম্পানির নিজের সাইটের টেন্ডার, যেগুলোতে Press থেকেই দর দেওয়া যায়, আর এক টেন্ডারে ৩০টার বেশি দর।
// সব নাম কাল্পনিক, তাই মূল লিংকও example.com-এ যায়।
import { box, sized } from '../lib/box.js';
import { calendar } from '../lib/calendar.js';
import { inDays } from '../lib/format.js';
import { sampleWall } from './companies.js';
import { CROWD, PRESSES } from './presses.js';

const p = (bn, en) => ({ bn, en });

export const OUTSIDE = [
  { id: 'shaplakanon', name: p('শাপলাকানন গ্রুপ', 'Shaplakanon Group'), does: p('শিল্প গ্রুপ', 'Business group'), place: 'dhaka', managed: true },
  { id: 'dhrubotara', name: p('ধ্রুবতারা সিমেন্ট', 'Dhrubotara Cement'), does: p('সিমেন্ট কোম্পানি', 'Cement company'), place: 'chattogram', managed: true },
  { id: 'jhornadhara', name: p('ঝর্ণাধারা ওয়াটার', 'Jhornadhara Water'), does: p('পানির কোম্পানি', 'Water company'), place: 'gazipur', managed: true },
  { id: 'kuasha', name: p('কুয়াশা সিরামিকস', 'Kuasha Ceramics'), does: p('সিরামিক কোম্পানি', 'Ceramics company'), place: 'mymensingh', managed: true },
];

const t = (id, buyerId, type, title, qty, unit, size, paper, colors, finishes, proof, days, note, extra = {}) => {
  const c = OUTSIDE.find((x) => x.id === buyerId);
  return {
    id, buyerId, buyer: c.name, place: c.place, type, title, qty, unit, ...sized(size), paper, colors, finishes, proof, deadline: inDays(days), note, min: null, max: null, noBudget: true,
    verified: false, status: 'open', source: `https://example.com/#${buyerId}`, ...extra,
  };
};
export const onlineTenders = () => [
  t('PR-121', 'shaplakanon', 'calendar', p('২০২৮ সালের দেয়াল ক্যালেন্ডার', 'Wall calendars for 2028'), 30000, 'piece', p('১৪ × ২০ ইঞ্চি', '14 × 20 inch'), 'art150', '4/0', ['wireo'], 'print', -1, p('ছয় পাতা আর কভার। প্রতি পাতায় আলাদা ছবি।', 'Six pages and a cover, with a different photo on each page.'), sampleWall()),
  t('PR-122', 'shaplakanon', 'stationery', p('সব অফিসের প্যাড', 'Pads for every office'), 9000, 'pad', p('A5, ৫০ পাতা', 'A5, 50 sheets'), 'offset80', '2/0', ['pad'], 'digital', 8, p('এক বছরের চুক্তি, প্রতি মাসে ডেলিভারি।', 'One-year contract, delivered monthly.'), { leaves: 50, same: true }),
  t('PR-123', 'dhrubotara', 'banner', p('ডিলারের দোকানের সাইনবোর্ড', 'Signboards for dealer shops'), 400, 'piece', p('৮ × ৪ ফুট', '8 × 4 ft'), 'flex', '4/0', ['eyelet'], 'digital', 9, p('সারা দেশের ৪০০ দোকানে বসাতে হবে।', 'To be put up at 400 shops across the country.')),
  t('PR-124', 'jhornadhara', 'label', p('পানির বোতলের লেবেল', 'Water bottle labels'), 2000000, 'piece', p('২০ × ৫ সেমি', '20 × 5 cm'), 'art130', '4/0', ['gloss'], 'print', 16, p('৫০০ মিলি আর ১ লিটার, দুই ডিজাইন।', 'Two designs, for 500 ml and 1 litre.')),
  t('PR-125', 'kuasha', 'carton', p('কাপ সেটের বক্স', 'Cup set boxes'), 50000, 'piece', box(30, 20, 12, 'cm'), 'duplex300', '4/0', ['diecut', 'paste'], 'dummy', 21, p('ভেতরে খোপ লাগবে।', 'Needs dividers inside.')),
];

// তিন পাতার দেয়াল আর বারো পাতার ডেস্ক ক্যালেন্ডার, যাতে সব রকম দেখা যায়
export const calendarTenders = () => [
  t('PR-127', 'dhrubotara', 'calendar', p('তিন পাতার দেয়াল ক্যালেন্ডার', 'Three-sheet wall calendars'), 20000, 'piece', p('১৮ × ২৩ ইঞ্চি', '18 × 23 inch'), 'art130', '4/0', ['wireo'], 'print', 12, p('প্রতি পাতায় চার মাস। টপ শিটে শুধু কোম্পানির নাম আর লোগো।', 'Four months on each sheet. The top sheet carries only the company name and logo.'),
    calendar('wall', 3, 'art130', '4/0', { top: { paper: 'art130', colors: '1/0' } })),
  t('PR-128', 'kuasha', 'calendar', p('বারো পাতার ডেস্ক ক্যালেন্ডার', 'Twelve-sheet desk calendars'), 5000, 'piece', p('৮ × ৬ ইঞ্চি', '8 × 6 inch'), 'card250', '4/4', ['wireo'], 'dummy', 14, p('সামনে মাসের তারিখ, পেছনে নোট লেখার জায়গা।', 'Dates on the front of each sheet, space for notes on the back.'),
    calendar('desk', 12, 'card250', '4/4', { top: { paper: 'card300', colors: '4/0' }, board: { mm: 2, size: p('৮ × ১৫ ইঞ্চি', '8 × 15 inch') } })),
];

// কাগজ, ছাপা, ফিনিশিং, ডেলিভারি: প্রতি পিসের মাঝামাঝি দর, সেখান থেকে একেক প্রেস একটু কম বা বেশি
const AROUND = [['PR-121', [29, 21, 11, 3.5], ['purbali', 'dhansiri', 'shital', 'harf', 'nobanno']], ['PR-101', [3.1, 1.35, 1.2, 0.3], []]];
const spread = (tender, cost, more) => [...CROWD.map((x) => x.id), ...more].map((press, i) => {
  const m = 0.94 + ((i * 37) % 29) / 120;
  const [paper, print, finish, delivery] = cost.map((v) => Math.round(v * m * 100) / 100);
  return { id: `${tender}-${press}`, tender, press, paper, print, finish, delivery, days: 10 + ((i * 7) % 15), similar: 2 + ((i * 11) % 24), status: 'sent' };
});
export const onlineBids = () => AROUND.flatMap((x) => spread(...x));

// দর নেওয়া শেষ, এখন কোম্পানির বাছাইয়ের পালা: নিজের অ্যাকাউন্ট আছে এমন কোম্পানির একটা কাজ
export const closedTender = () => ({
  id: 'PR-126', buyerId: 'meghmala', buyer: p('মেঘমালা ফুডস', 'Meghmala Foods'), place: 'gazipur', type: 'carton', title: p('ঈদের উপহারের বক্স', 'Eid gift boxes'), qty: 60000, unit: 'piece',
  ...sized(box(25, 18, 6, 'cm')), paper: 'duplex300', colors: '4/0', finishes: ['diecut', 'paste', 'matt'], proof: 'dummy', min: 750000, max: 950000, deadline: inDays(-1),
  note: p('তিন ধাপে ডেলিভারি।', 'Deliver in three lots.'), verified: true, status: 'open',
});
export const closedBids = () => spread('PR-126', [6.4, 3.3, 3.5, 0.6], ['dhansiri', 'purbali', 'shital', 'harf']);

const YEAR = new Date().getFullYear();
// নমুনা কাগজ, সব যাচাই করা। কয়েকটা প্রেসের সব কাগজ নেই, যাতে তফাতটা দেখা যায়।
export const samplePapers = () => [...PRESSES, ...CROWD].flatMap((x, i) => [
  ['trade', `SAMPLE-T${100 + i}`, inDays(60 + ((i * 41) % 300))], ['tin', `SAMPLE-N${100 + i}`, null], ['bin', `SAMPLE-B${100 + i}`, null],
  ...(i % 3 === 2 ? [] : [['fire', `SAMPLE-F${100 + i}`, inDays(30 + ((i * 53) % 320))]]),
  ...(i % 4 === 0 ? [['work', `${(3 + (i % 5)) * 10000} calendars for a bank, ${YEAR - 1}`, null, { work: { client: 'Sample Bank', year: YEAR - 1, amount: (3 + (i % 5)) * 10000 * 42 } }]] : []),
].map(([kind, detail, expires, more], n) => ({ id: i * 20 + n + 1, press: x.id, kind, detail, expires, status: 'ok', file: false, ...more })));

// স্ট্যান্ডার্ড হিসাবের নমুনা: বাকি কাগজ, আগের ওয়ার্ক অর্ডার আর ব্যাংক অ্যাকাউন্ট। নম্বরগুলো বানানো।
const PAST = [['400000 biscuit boxes', 'Sample Foods'], ['90000 textbooks', 'Sample Publishers'], ['250000 medicine boxes', 'Sample Pharma'], ['60000 diaries', 'Sample Insurance']];
const SIZE = { 1: 450000, 2: 1900000, 3: 9500000 };
export const sampleProofs = () => [...PRESSES, ...CROWD].flatMap((x, i) => {
  const job = (n, year, part) => {
    const [what, client] = PAST[(i + n) % 4];
    return ['work', what, { work: { client, year, amount: Math.round((SIZE[x.tier] * part * (1 + (i % 7) / 4)) / 10000) * 10000 } }];
  };
  return [
    ['vat', `SAMPLE-V${100 + i}`], ...(i % 4 === 1 ? [] : [['bgpress', `SAMPLE-G${100 + i}`]]),
    ...(i % 5 === 3 ? [] : [['bank', 'Sample Bank, Motijheel', { account: { holder: x.name.en, number: `0000${String(100000000 + i * 7919)}` } }]]),
    ...(i % 6 === 4 ? [] : [job(0, YEAR - 1 - (i % 2), 1), job(1, YEAR - 4 - (i % 6), 0.5)]),
  ].map(([kind, detail, more], n) => ({ id: i * 20 + n + 11, press: x.id, kind, detail, expires: null, status: 'ok', file: false, ...more }));
});
