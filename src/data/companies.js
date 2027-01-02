// নমুনা কোম্পানি আর তাদের নিয়মিত ছাপার কাজ। সব নাম কাল্পনিক, সব দর বানানো।
import { calendar } from '../lib/calendar.js';
import { inDays } from '../lib/format.js';
import { materialsOf, paperCost } from '../lib/materials.js';
import { pressOf, PRESSES } from './presses.js';
import { tierFor } from './tiers.js';

const p = (bn, en) => ({ bn, en });
// একটা পণ্য: ধরন, নাম, পরিমাণ, একক, মাপ, কাগজ, রঙ, ফিনিশিং, আগে কী দেখাবে, [ছাপা, ফিনিশিং, ডেলিভারি] প্রতি পিস টাকা
const k = (type, bn, en, qty, unit, size, paper, colors, finishes, proof, cost, extra = {}) => ({ type, name: p(bn, en), qty, unit, size, paper, colors, finishes, proof, cost, extra });
const artCard = { gsm: 250, name: p('২৫০ GSM আর্ট কার্ড', '250 GSM art card') };

// নমুনা ক্যালেন্ডার: দেয়ালে ছয় পাতা চার রঙে আর এক রঙের টপ শিট, ডেস্কে ছয় পাতা দুই পিঠে আর বোর্ডের স্ট্যান্ড
export const sampleWall = () => calendar('wall', 6, 'art150', '4/0', { top: { paper: 'art150', colors: '1/0' } });
export const sampleDesk = () => calendar('desk', 6, 'card250', '4/4', { top: { paper: 'card250', colors: '4/0' }, board: { mm: 2, size: p('৯ × ১৬ ইঞ্চি', '9 × 16 inch') } });

export const COMPANIES = [
  {
    id: 'meghmala', name: p('মেঘমালা ফুডস', 'Meghmala Foods'), does: p('খাবারের কোম্পানি', 'Food company'), place: 'gazipur', count: 36,
    kinds: [p('কমলা', 'orange'), p('চকলেট', 'chocolate'), p('দুধ', 'milk'), p('নারিকেল', 'coconut'), p('আম', 'mango'), p('বাদাম', 'peanut')],
    items: [
      k('carton', 'ক্রিম বিস্কুটের প্যাকেট', 'Cream biscuit boxes', 120000, 'piece', p('১৪ × ৮ × ৪ সেমি', '14 × 8 × 4 cm'), 'duplex300', '4/0', ['diecut', 'paste', 'gloss'], 'print', [0.9, 0.8, 0.2]),
      k('carton', 'কেকের বক্স', 'Cake boxes', 40000, 'piece', p('২০ × ২০ × ৮ সেমি', '20 × 20 × 8 cm'), 'duplex300', '4/0', ['diecut', 'paste'], 'dummy', [1.8, 1.5, 0.5]),
      k('label', 'জুসের বোতলের লেবেল', 'Juice bottle labels', 300000, 'piece', p('১০ × ৬ সেমি', '10 × 6 cm'), 'art130', '4/0', ['uv'], 'print', [0.14, 0.08, 0.02]),
      k('carton', 'ওয়েফারের বক্স', 'Wafer boxes', 150000, 'piece', p('১৬ × ৬ × ৪ সেমি', '16 × 6 × 4 cm'), 'card250', '4/0', ['diecut', 'paste'], 'print', [0.8, 0.6, 0.2]),
      k('leaflet', 'দোকানের অফার লিফলেট', 'Shop offer leaflets', 150000, 'piece', 'A5', 'art130', '4/4', [], 'digital', [0.4, 0.05, 0.1]),
      k('banner', 'দোকানের ব্যানার', 'Shop banners', 400, 'piece', p('৬ × ৩ ফুট', '6 × 3 ft'), 'flex', '4/0', ['eyelet'], 'digital', [150, 25, 30]),
    ],
  },
  {
    id: 'alokdhara', name: p('আলোকধারা বিশ্ববিদ্যালয়', 'Alokdhara University'), does: p('বিশ্ববিদ্যালয়', 'University'), place: 'dhaka', count: 36,
    kinds: [p('অর্থনীতি', 'Economics'), p('গণিত', 'Mathematics'), p('ইংরেজি', 'English'), p('পদার্থবিজ্ঞান', 'Physics'), p('হিসাববিজ্ঞান', 'Accounting'), p('বাংলা', 'Bangla')],
    items: [
      k('book', 'কোর্সের বই', 'Course books', 12000, 'copy', p('৭.২৫ × ৯.৫ ইঞ্চি', '7.25 × 9.5 inch'), 'offset80', '1/1', ['perfect', 'matt'], 'dummy', [14, 11, 2], { leaves: 120, cover: artCard }),
      k('book', 'পরীক্ষার উত্তরপত্র', 'Exam answer scripts', 60000, 'copy', p('৮.৫ × ১১ ইঞ্চি', '8.5 × 11 inch'), 'offset70', '1/1', ['fold'], 'print', [2.5, 1, 0.4], { leaves: 16, same: true }),
      k('book', 'ল্যাবের খাতা', 'Lab notebooks', 15000, 'copy', p('৭ × ৯.৫ ইঞ্চি', '7 × 9.5 inch'), 'offset80', '1/1', ['perfect', 'gloss'], 'dummy', [7, 8, 1], { leaves: 60, same: true, cover: artCard }),
      k('leaflet', 'ভর্তির লিফলেট', 'Admission leaflets', 50000, 'piece', 'A4', 'art130', '4/4', ['fold'], 'digital', [0.9, 0.2, 0.15]),
      k('stationery', 'নোটের প্যাড', 'Note pads', 8000, 'pad', p('A5, ৫০ পাতা', 'A5, 50 sheets'), 'offset80', '2/0', ['pad'], 'digital', [7, 5, 1], { leaves: 50, same: true }),
      k('banner', 'সেমিনারের ব্যানার', 'Seminar banners', 120, 'piece', p('১০ × ৪ ফুট', '10 × 4 ft'), 'flex', '4/0', ['eyelet'], 'digital', [330, 40, 60]),
    ],
  },
  {
    id: 'nodipoth', name: p('নদীপথ ব্যাংক', 'Nodipoth Bank'), does: p('ব্যাংক', 'Bank'), place: 'dhaka', count: 34,
    kinds: [p('ঢাকা অঞ্চল', 'Dhaka region'), p('চট্টগ্রাম অঞ্চল', 'Chattogram region'), p('সিলেট অঞ্চল', 'Sylhet region'), p('খুলনা অঞ্চল', 'Khulna region'), p('রাজশাহী অঞ্চল', 'Rajshahi region'), p('রংপুর অঞ্চল', 'Rangpur region')],
    items: [
      k('cheque', 'সঞ্চয়ী হিসাবের চেকবই', 'Savings cheque books', 40000, 'book', p('৮ × ৩.৫ ইঞ্চি', '8 × 3.5 inch'), 'security90', '4/4', ['pad'], 'print', [11, 6, 1.5], { leaves: 25, same: true }),
      k('stationery', 'জমার স্লিপ', 'Deposit slip pads', 30000, 'pad', p('৮ × ৪ ইঞ্চি, ১০০ পাতা', '8 × 4 inch, 100 sheets'), 'offset70', '2/0', ['pad'], 'print', [8, 5, 1], { leaves: 100, same: true }),
      k('stationery', 'হিসাব খোলার ফর্ম', 'Account opening forms', 80000, 'copy', p('A4, ৪ পাতা', 'A4, 4 sheets'), 'offset80', '2/2', ['fold'], 'print', [1.8, 0.4, 0.3], { leaves: 4 }),
      k('calendar', 'দেয়াল ক্যালেন্ডার', 'Wall calendars', 15000, 'piece', p('১৪ × ২০ ইঞ্চি', '14 × 20 inch'), 'art150', '4/0', ['wireo'], 'print', [22, 11, 4], sampleWall()),
      k('leaflet', 'ঋণের ব্রোশিওর', 'Loan brochures', 60000, 'piece', 'A4', 'art150', '4/4', ['fold', 'matt'], 'digital', [1, 0.7, 0.15]),
      k('banner', 'শাখার ব্যানার', 'Branch banners', 250, 'piece', p('৮ × ৪ ফুট', '8 × 4 ft'), 'flex', '4/0', ['eyelet'], 'digital', [260, 40, 60]),
    ],
  },
  {
    id: 'bunonghor', name: p('বুননঘর টেক্সটাইল কলেজ', 'Bunonghor Textile College'), does: p('কলেজ', 'College'), place: 'dhaka', count: 33,
    kinds: [p('সুতা বিভাগ', 'Yarn'), p('কাপড় বিভাগ', 'Fabric'), p('ডাইং বিভাগ', 'Dyeing'), p('পোশাক বিভাগ', 'Apparel'), p('ফ্যাশন ডিজাইন', 'Fashion design'), p('ব্যবস্থাপনা', 'Management')],
    items: [
      k('book', 'ক্লাসের খাতা', 'Class notebooks', 20000, 'copy', p('৭ × ৯.৫ ইঞ্চি', '7 × 9.5 inch'), 'offset80', '1/1', ['perfect', 'matt'], 'dummy', [8, 9, 1], { leaves: 80, same: true, cover: artCard }),
      k('book', 'ল্যাব ম্যানুয়াল', 'Lab manuals', 5000, 'copy', p('৮.৫ × ১১ ইঞ্চি', '8.5 × 11 inch'), 'offset80', '1/1', ['perfect', 'gloss'], 'dummy', [22, 12, 2], { leaves: 90, cover: artCard }),
      k('book', 'উত্তরপত্র', 'Answer scripts', 30000, 'copy', p('৮.৫ × ১১ ইঞ্চি', '8.5 × 11 inch'), 'offset70', '1/1', ['fold'], 'print', [2, 1, 0.4], { leaves: 12, same: true }),
      k('leaflet', 'ভর্তির ব্রোশিওর', 'Admission brochures', 25000, 'piece', 'A4', 'art150', '4/4', ['fold', 'gloss'], 'digital', [1.3, 0.7, 0.2]),
      k('label', 'কাপড়ের স্যাম্পল ট্যাগ', 'Fabric sample tags', 60000, 'piece', p('৫ × ৮ সেমি', '5 × 8 cm'), 'card300', '2/2', ['diecut'], 'print', [0.3, 0.3, 0.05]),
      k('banner', 'প্রদর্শনীর ব্যানার', 'Exhibition banners', 90, 'piece', p('১০ × ৪ ফুট', '10 × 4 ft'), 'flex', '4/0', ['eyelet'], 'digital', [340, 40, 60]),
    ],
  },
  {
    id: 'sutoghor', name: p('সুতোঘর ফ্যাশন', 'Sutoghor Fashion'), does: p('পোশাকের ব্র্যান্ড', 'Clothing brand'), place: 'narayanganj', count: 36,
    kinds: [p('শার্ট', 'shirts'), p('টি-শার্ট', 'T-shirts'), p('বাচ্চাদের', 'kids'), p('শীতের', 'winter'), p('ডেনিম', 'denim'), p('ঈদ', 'Eid')],
    items: [
      k('label', 'হ্যাং ট্যাগ', 'Hang tags', 250000, 'piece', p('৫ × ৯ সেমি', '5 × 9 cm'), 'card300', '4/4', ['diecut', 'uv'], 'print', [0.35, 0.35, 0.04]),
      k('label', 'সাইজ স্টিকার', 'Size labels', 400000, 'piece', p('৩ × ৫ সেমি', '3 × 5 cm'), 'art130', '1/0', ['diecut'], 'print', [0.06, 0.07, 0.01]),
      k('bag', 'শপিং ব্যাগ', 'Shopping bags', 30000, 'piece', p('১২ × ১৬ × ৪ ইঞ্চি', '12 × 16 × 4 inch'), 'kraft170', '2/0', ['paste', 'handle'], 'dummy', [3.5, 6, 0.8]),
      k('carton', 'উপহারের বক্স', 'Gift boxes', 20000, 'piece', p('৩০ × ২২ × ৫ সেমি', '30 × 22 × 5 cm'), 'card300', '4/0', ['diecut', 'paste', 'matt'], 'dummy', [3.2, 4, 0.8]),
      k('leaflet', 'নতুন কালেকশনের লিফলেট', 'New collection leaflets', 60000, 'piece', 'A5', 'art150', '4/4', ['gloss'], 'digital', [0.6, 0.4, 0.1]),
      k('banner', 'শোরুমের ব্যানার', 'Showroom banners', 150, 'piece', p('৮ × ৪ ফুট', '8 × 4 ft'), 'flex', '4/0', ['eyelet'], 'digital', [260, 40, 60]),
    ],
  },
  {
    id: 'duralap', name: p('দূরালাপ টেলিকম', 'Duralap Telecom'), does: p('মোবাইল অপারেটর', 'Mobile operator'), place: 'chattogram', count: 35,
    kinds: [p('ঢাকা', 'Dhaka'), p('চট্টগ্রাম', 'Chattogram'), p('সিলেট', 'Sylhet'), p('রাজশাহী', 'Rajshahi'), p('খুলনা', 'Khulna'), p('বরিশাল', 'Barishal')],
    items: [
      k('leaflet', 'ডেটা প্যাকের লিফলেট', 'Data pack leaflets', 250000, 'piece', 'A5', 'art130', '4/4', [], 'digital', [0.4, 0.05, 0.12]),
      k('carton', 'সিমের প্যাকেট', 'SIM card packs', 200000, 'piece', p('৯ × ৬ × ১ সেমি', '9 × 6 × 1 cm'), 'card300', '4/0', ['diecut', 'paste'], 'print', [0.5, 0.5, 0.06]),
      k('banner', 'রিটেইল দোকানের ব্যানার', 'Retail shop banners', 500, 'piece', p('৬ × ৩ ফুট', '6 × 3 ft'), 'flex', '4/0', ['eyelet'], 'digital', [150, 25, 45]),
      k('stationery', 'রিচার্জের খাতা', 'Recharge pads', 12000, 'pad', p('A5, ১০০ পাতা', 'A5, 100 sheets'), 'offset70', '1/0', ['pad'], 'digital', [6, 5, 1.5], { leaves: 100, same: true }),
      k('calendar', 'ডেস্ক ক্যালেন্ডার', 'Desk calendars', 8000, 'piece', p('৯ × ৬.৫ ইঞ্চি', '9 × 6.5 inch'), 'card250', '4/4', ['wireo', 'matt'], 'print', [19, 18, 3], sampleDesk()),
      k('bag', 'অফারের ব্যাগ', 'Promo bags', 15000, 'piece', p('১০ × ১৪ × ৪ ইঞ্চি', '10 × 14 × 4 inch'), 'kraft170', '2/0', ['paste', 'handle'], 'dummy', [3, 5.5, 0.9]),
    ],
  },
  {
    id: 'sobujpata', name: p('সবুজপাতা চা', 'Sobujpata Tea'), does: p('চায়ের কোম্পানি', 'Tea company'), place: 'sylhet', count: 34,
    kinds: [p('প্রিমিয়াম', 'premium'), p('গ্রিন টি', 'green tea'), p('মসলা চা', 'masala'), p('লেবু চা', 'lemon'), p('ফ্যামিলি প্যাক', 'family pack'), p('টি ব্যাগ', 'tea bags')],
    items: [
      k('carton', 'চায়ের বক্স', 'Tea boxes', 100000, 'piece', p('১২ × ১৬ × ৬ সেমি', '12 × 16 × 6 cm'), 'card300', '4/0', ['diecut', 'paste', 'matt'], 'print', [1.1, 1.3, 0.25]),
      k('label', 'চায়ের ট্যাগ', 'Tea tags', 500000, 'piece', p('৩ × ৩ সেমি', '3 × 3 cm'), 'art150', '2/2', ['diecut'], 'print', [0.06, 0.05, 0.01]),
      k('leaflet', 'চা বানানোর লিফলেট', 'Brewing guide leaflets', 80000, 'piece', 'A6', 'art130', '4/4', [], 'digital', [0.25, 0.04, 0.05]),
      k('bag', 'উপহারের ব্যাগ', 'Gift bags', 12000, 'piece', p('৮ × ১০ × ৩ ইঞ্চি', '8 × 10 × 3 inch'), 'kraft170', '4/0', ['paste', 'handle'], 'dummy', [3, 5, 0.7]),
      k('calendar', 'দেয়াল ক্যালেন্ডার', 'Wall calendars', 10000, 'piece', p('১৪ × ২০ ইঞ্চি', '14 × 20 inch'), 'art150', '4/0', ['wireo'], 'print', [23, 11, 4], sampleWall()),
      k('banner', 'মেলার ব্যানার', 'Fair banners', 200, 'piece', p('৬ × ৩ ফুট', '6 × 3 ft'), 'flex', '4/0', ['eyelet'], 'digital', [150, 25, 40]),
    ],
  },
  {
    id: 'sebaloy', name: p('সেবালয় হাসপাতাল', 'Sebaloy Hospital'), does: p('হাসপাতাল', 'Hospital'), place: 'khulna', count: 32,
    kinds: [p('হৃদরোগ', 'cardiology'), p('শিশু', 'children'), p('চোখ', 'eye'), p('দাঁত', 'dental'), p('হাড়', 'orthopaedic'), p('মেডিসিন', 'medicine')],
    items: [
      k('stationery', 'প্রেসক্রিপশন প্যাড', 'Prescription pads', 3000, 'pad', p('A5, ১০০ পাতা', 'A5, 100 sheets'), 'offset80', '2/0', ['pad'], 'digital', [14, 8, 3], { leaves: 100, same: true }),
      k('stationery', 'রিপোর্টের ফোল্ডার', 'Report folders', 20000, 'piece', p('A3, এক ভাঁজ', 'A3, one fold'), 'card300', '4/0', ['diecut', 'fold', 'gloss'], 'print', [2, 2.4, 0.5]),
      k('book', 'রোগীর বই', 'Patient record books', 15000, 'copy', p('৬ × ৮ ইঞ্চি', '6 × 8 inch'), 'offset70', '2/2', ['fold', 'matt'], 'dummy', [4, 3, 0.8], { leaves: 24, same: true, cover: artCard }),
      k('leaflet', 'স্বাস্থ্য পরামর্শের লিফলেট', 'Health advice leaflets', 40000, 'piece', 'A5', 'art130', '4/4', ['fold'], 'digital', [0.5, 0.15, 0.1]),
      k('bag', 'ওষুধের ব্যাগ', 'Medicine bags', 50000, 'piece', p('৬ × ৮ × ২ ইঞ্চি', '6 × 8 × 2 inch'), 'kraft170', '1/0', ['paste'], 'dummy', [0.8, 1.2, 0.3]),
      k('banner', 'বিভাগের সাইন', 'Department signs', 60, 'piece', p('৪ × ২ ফুট', '4 × 2 ft'), 'flex', '4/0', ['eyelet'], 'digital', [90, 25, 30]),
    ],
  },
  {
    id: 'niramoy', name: p('নিরাময় ফার্মা', 'Niramoy Pharma'), does: p('ওষুধ কোম্পানি', 'Medicine company'), place: 'gazipur', count: 35,
    kinds: [p('ট্যাবলেট', 'tablets'), p('ক্যাপসুল', 'capsules'), p('সিরাপ', 'syrup'), p('ড্রপ', 'drops'), p('মলম', 'ointment'), p('স্যালাইন', 'saline')],
    items: [
      k('carton', 'ওষুধের বক্স', 'Medicine boxes', 200000, 'piece', p('১০ × ৬ × ৩ সেমি', '10 × 6 × 3 cm'), 'card300', '4/0', ['diecut', 'paste'], 'print', [0.6, 0.6, 0.1]),
      k('leaflet', 'ওষুধের নির্দেশিকা', 'Medicine inserts', 300000, 'piece', 'A5', 'offset70', '1/1', ['fold'], 'print', [0.15, 0.08, 0.03]),
      k('label', 'বোতলের লেবেল', 'Bottle labels', 250000, 'piece', p('৯ × ৫ সেমি', '9 × 5 cm'), 'art130', '4/0', ['uv'], 'print', [0.14, 0.08, 0.02]),
      k('stationery', 'ডাক্তারের নোট প্যাড', "Doctors' note pads", 10000, 'pad', p('A5, ৫০ পাতা', 'A5, 50 sheets'), 'offset80', '4/0', ['pad'], 'digital', [9, 5, 1], { leaves: 50, same: true }),
      k('calendar', 'ডেস্ক ক্যালেন্ডার', 'Desk calendars', 6000, 'piece', p('৯ × ৬.৫ ইঞ্চি', '9 × 6.5 inch'), 'card250', '4/4', ['wireo', 'matt'], 'print', [20, 18, 3], sampleDesk()),
      k('bag', 'স্যাম্পলের ব্যাগ', 'Sample bags', 20000, 'piece', p('৮ × ১০ × ৩ ইঞ্চি', '8 × 10 × 3 inch'), 'kraft170', '2/0', ['paste', 'handle'], 'dummy', [2.4, 4.8, 0.6]),
    ],
  },
];
export const companyOf = (id) => COMPANIES.find((c) => c.id === id) ?? COMPANIES[0];

// একই ইনপুটে সব সময় একই সংখ্যা, তাই ডেমো প্রতিবার একই রকম
const wobble = (seed) => {
  let h = 7;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return ((Math.imul(h ^ (h >>> 15), 2246822519) >>> 0) % 1000) / 1000;
};
const round = (v, step) => Math.round(v / step) * step;
const BIDDERS = PRESSES.filter((x) => x.id !== 'tinronga').map((x) => x.id);
const OPEN = 3; // প্রতি কোম্পানির কয়টা কাজ এখনো খোলা

// প্রতিটা কোম্পানির পণ্য আর রকম মিলিয়ে টেন্ডার, সাথে প্রেসের দর
export function history() {
  const tenders = [];
  const bids = [];
  COMPANIES.forEach((c, ci) => {
    for (let i = 0; i < c.count; i++) {
      const pi = i % c.items.length;
      const item = c.items[pi];
      const kind = c.kinds[(Math.floor(i / c.items.length) + pi) % c.kinds.length];
      const id = `PR-${(ci + 2) * 100 + i + 1}`;
      const open = i < OPEN;
      const qty = item.unit === 'piece' && item.qty < 1000 ? round(item.qty * (0.8 + wobble(id) * 0.5), 10) : round(item.qty * (0.7 + wobble(id) * 0.7), 500);
      const t = {
        id, item: `${c.id}-${pi}`, type: item.type, title: { bn: `${item.name.bn}, ${kind.bn}`, en: `${item.name.en}, ${kind.en}` },
        buyer: c.name, buyerId: c.id, place: c.place, qty, unit: item.unit, size: item.size, paper: item.paper, colors: item.colors,
        finishes: item.finishes, proof: item.proof, ...item.extra, verified: c.id !== 'sebaloy', status: open ? 'open' : 'awarded',
        deadline: inDays(open ? 5 + i * 5 + ci : -3 - Math.round((i - OPEN) * 5.3)), note: '',
      };
      const paper = paperCost(t, materialsOf(t));
      // পুরোনো কাজের দর একটু কম, কারণ কাগজের দাম সময়ের সাথে বাড়ে
      const then = 1 - i * 0.003;
      const unit = paper * then + item.cost.reduce((a, b) => a + b, 0);
      t.min = round(unit * qty * 0.93, 10000) || 10000;
      t.max = Math.max(round(unit * qty * 1.12, 10000), t.min + 10000);
      tenders.push(t);

      const able = BIDDERS.filter((x) => pressOf(x).tier >= tierFor(t.max));
      const start = Math.floor(wobble(`${id}s`) * able.length);
      const some = able.map((_, j) => able[(start + j) % able.length]).slice(0, 2 + Math.round(wobble(`${id}c`) * 2));
      const own = some.map((press) => {
        const m = 0.95 + wobble(id + press) * 0.16;
        const cost = (v) => { const x = v * m; return x < 20 ? Math.round(x * 100) / 100 : Math.round(x); };
        return {
          id: `${id}-${press}`, tender: id, press, paper: cost(paper * then), print: cost(item.cost[0]), finish: cost(item.cost[1]), delivery: cost(item.cost[2]),
          days: 8 + Math.round(wobble(press + id) * 18), similar: 3 + Math.round(wobble(`${press}${id}x`) * 25), status: open ? 'sent' : 'lost',
        };
      });
      // বেশিরভাগ সময় সবচেয়ে কম দর কাজ পায়, সব সময় না
      const sorted = [...own].sort((a, b) => a.paper + a.print + a.finish + a.delivery - (b.paper + b.print + b.finish + b.delivery));
      if (!open) sorted[wobble(`${id}w`) > 0.8 && sorted[1] ? 1 : 0].status = 'won';
      bids.push(...own);
    }
  });
  return { tenders, bids };
}
