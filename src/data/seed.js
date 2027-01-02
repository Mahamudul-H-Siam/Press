// ডেমোর নমুনা ডেটা। সব কোম্পানি আর প্রেসের নাম কাল্পনিক।
import { inDays } from '../lib/format.js';
import { companyOf, history, sampleDesk } from './companies.js';
import { calendarTenders, closedBids, closedTender, onlineBids, onlineTenders, samplePapers, sampleProofs } from './online.js';
import { pressOf } from './presses.js';

const p = (bn, en) => ({ bn, en });

const t = (id, type, title, buyerId, place, qty, unit, size, paper, colors, finishes, proof, min, max, days, note, extra = {}) => ({
  id, type, title, buyerId, buyer: companyOf(buyerId).name, place, qty, unit, size, paper, colors, finishes, proof, min, max, deadline: inDays(days), note, verified: true, status: 'open', ...extra,
});

const tenders = [
  t('PR-101', 'carton', p('বিস্কুটের প্যাকেট', 'Biscuit boxes'), 'meghmala', 'gazipur', 200000, 'piece', p('১৮ × ১২ × ৫ সেমি', '18 × 12 × 5 cm'), 'duplex300', '4/0', ['diecut', 'paste', 'gloss'], 'print', 1100000, 1400000, 6,
    p('খাবারের প্যাকেট, তাই কালি ফুড-সেফ হতে হবে। চার ধাপে ডেলিভারি, প্রতি ধাপে ৫০ হাজার।', 'This is food packaging, so the ink must be food-safe. Deliver in four lots of 50,000.')),
  t('PR-102', 'book', p('পাঠ্যবই, ২৮০ পাতা', 'Textbook, 280 pages'), 'alokdhara', 'dhaka', 150000, 'copy', p('৭.২৫ × ৯.৫ ইঞ্চি', '7.25 × 9.5 inch'), 'offset70', '2/2', ['sewn', 'gloss'], 'dummy', 8000000, 9000000, 14,
    p('কভার ২৩০ GSM আর্ট কার্ড, চার রঙ। দিনে অন্তত ২০ হাজার বই ছাপার ক্ষমতা থাকতে হবে। প্রথম চালানে কাগজের GSM মাপা হবে।', 'Cover on 230 GSM art card, four colours. You need capacity for at least 20,000 books a day. Paper GSM is measured on the first delivery.'), { leaves: 140, cover: { gsm: 230, name: p('২৩০ GSM আর্ট কার্ড', '230 GSM art card') } }),
  t('PR-103', 'cheque', p('MICR চেকবই', 'MICR cheque books'), 'nodipoth', 'dhaka', 300000, 'book', p('৮.৫ × ৩.৫ ইঞ্চি', '8.5 × 3.5 inch'), 'security90', '4/4', ['pad'], 'print', 10000000, 11500000, 18,
    p('জলছাপ কাগজ, ইউভি কালি আর ক্রমিক নম্বর লাগবে। সিকিউরিটি প্রিন্টিংয়ের অনুমোদন আর সিসিটিভি থাকা গুদাম বাধ্যতামূলক।', 'Needs watermarked paper, UV ink and serial numbers. A security printing licence and a store with CCTV are required.'), { leaves: 25, same: true }),
  t('PR-104', 'book', p('হার্ডকভার খাতা', 'Hardcover notebooks'), 'bunonghor', 'dhaka', 80000, 'piece', p('৭ × ৯.৫ ইঞ্চি', '7 × 9.5 inch'), 'offset80', '1/1', ['hardcover', 'matt', 'uv'], 'dummy', 2000000, 2400000, 11,
    p('ভেতরে ২০০ দাগটানা পাতা। কভার ২ মিমি বোর্ডের উপর ১২০ GSM আর্ট পেপার, চার রঙ।', '200 ruled pages inside. Cover is 120 GSM art paper over 2 mm board, four colours.'), { leaves: 100, same: true, cover: { gsm: 120, name: p('১২০ GSM আর্ট পেপার', '120 GSM art paper') } }),
  t('PR-105', 'label', p('পোশাকের হ্যাং ট্যাগ', 'Garment hang tags'), 'sutoghor', 'narayanganj', 500000, 'piece', p('৫ × ৯ সেমি', '5 × 9 cm'), 'card300', '4/4', ['diecut', 'uv'], 'print', 700000, 900000, 4,
    p('আটটা ডিজাইন, প্রতিটার পরিমাণ আলাদা। বারকোড স্ক্যান হয় কি না যাচাই করে দিতে হবে।', 'Eight designs, each in a different quantity. Check that every barcode scans before delivery.')),
  t('PR-106', 'leaflet', p('নতুন প্যাকেজের লিফলেট', 'New package leaflets'), 'duralap', 'chattogram', 400000, 'piece', 'A5', 'art150', '4/4', ['gloss'], 'digital', 1200000, 1500000, 3,
    p('৫০০ পিসের বান্ডিল করে সারা দেশের ডিপোতে পাঠাতে হবে।', 'Bundle in 500s and send to depots across the country.')),
  t('PR-107', 'calendar', p('ডেস্ক ক্যালেন্ডার', 'Desk calendars'), 'sobujpata', 'sylhet', 25000, 'piece', p('৯ × ৬.৫ ইঞ্চি', '9 × 6.5 inch'), 'card250', '4/4', ['wireo', 'matt'], 'print', 1800000, 2200000, 9,
    p('নিচে ২ মিমি বোর্ডের স্ট্যান্ড। পাঁচটা শহরে আলাদা করে পাঠাতে হবে।', 'Stand made of 2 mm board. Ship separately to five cities.'), sampleDesk()),
  t('PR-108', 'stationery', p('প্রেসক্রিপশন প্যাড', 'Prescription pads'), 'sebaloy', 'khulna', 4000, 'pad', p('A5, ১০০ পাতা', 'A5, 100 sheets'), 'offset80', '2/0', ['pad'], 'digital', 300000, 400000, 12,
    p('তিরিশজন ডাক্তারের আলাদা নাম। প্রতি তিন মাসে আবার একই কাজ আসবে।', 'Thirty doctors, each with their own name. The same order repeats every three months.'), { verified: false, leaves: 100, same: true }),
  t('PR-109', 'bag', p('মেলার শপিং ব্যাগ', 'Fair shopping bags'), 'meghmala', 'dhaka', 30000, 'piece', p('১২ × ১৬ × ৪ ইঞ্চি', '12 × 16 × 4 inch'), 'kraft170', '2/0', ['paste', 'handle'], 'dummy', 650000, 800000, 16,
    p('সুতার হাতল। ব্যাগে অন্তত তিন কেজি ওজন নিতে হবে।', 'Cotton rope handles. Each bag must carry at least three kilos.')),
  t('PR-110', 'banner', p('শোরুমের ব্যানার', 'Showroom banners'), 'duralap', 'cumilla', 600, 'piece', p('৮ × ৪ ফুট', '8 × 4 ft'), 'flex', '4/0', ['eyelet'], 'digital', 450000, 600000, 7,
    p('৬০টা শোরুমে যাবে। রোদে রঙ টিকতে হবে কমপক্ষে ছয় মাস।', 'Going to 60 showrooms. Colours must hold in the sun for at least six months.')),
  t('PR-111', 'carton', p('সিরাপের বক্স', 'Syrup boxes'), 'niramoy', 'gazipur', 60000, 'piece', p('৪ × ৪ × ৮ ইঞ্চি', '4 × 4 × 8 inch'), 'duplex300', '4/0', ['diecut', 'paste'], 'dummy', 700000, 800000, 8,
    p('ভেতরে ই-ফ্লুট লাইনার বসবে। জলভিত্তিক ভার্নিশ দিতে হবে।', 'Takes an E-flute liner inside. Use water-based varnish.')),
];

// প্রতি পিসের খরচ: কাগজ, ছাপা, ফিনিশিং, ডেলিভারি, তারপর কত দিন আর একই রকম কাজের সংখ্যা
const b = (tender, press, paper, print, finish, delivery, days, similar, status = 'sent') => ({
  id: `${tender}-${press}`, tender, press, paper, print, finish, delivery, days, similar, status,
});
const bids = [
  b('PR-101', 'dhansiri', 3.1, 1.2, 1.2, 0.3, 14, 22),
  b('PR-101', 'purbali', 2.9, 1.3, 1.1, 0.3, 18, 14),
  b('PR-101', 'shital', 2.7, 1.4, 1.05, 0.35, 25, 5),
  b('PR-101', 'harf', 3.2, 1.5, 1.3, 0.25, 12, 31),
  b('PR-102', 'harf', 24, 16, 13, 2, 28, 19),
  b('PR-102', 'dhansiri', 25, 16, 14, 2, 32, 6),
  b('PR-103', 'harf', 17, 11, 6, 1.5, 35, 8),
  b('PR-104', 'purbali', 12, 6, 8, 1, 24, 12),
  b('PR-105', 'dhansiri', 0.74, 0.42, 0.36, 0.05, 10, 16),
  b('PR-105', 'nobanno', 0.72, 0.5, 0.4, 0.05, 15, 3),
  b('PR-106', 'tinronga', 1.9, 0.85, 0.2, 0.2, 9, 19),
  b('PR-106', 'purbali', 2, 0.8, 0.2, 0.25, 11, 7),
  b('PR-107', 'tinronga', 38, 20, 17, 4, 15, 11),
  b('PR-107', 'harf', 41, 19, 18, 4, 14, 27),
  b('PR-108', 'nobanno', 52, 18, 9, 4, 14, 6),
  b('PR-109', 'dhansiri', 11.5, 4.2, 6.5, 0.8, 20, 10),
  b('PR-109', 'purbali', 12, 4, 6.8, 0.9, 18, 4),
  b('PR-110', 'harf', 520, 260, 40, 60, 9, 13),
  b('PR-111', 'dhansiri', 5.2, 3.6, 3.2, 0.5, 12, 24),
  b('PR-111', 'nobanno', 5, 3.9, 3.3, 0.6, 20, 2),
];

const questions = [
  { id: 1, tender: 'PR-101', by: pressOf('harf').name, q: p('ডাইটা কি আপনারা দেবেন, নাকি প্রেসকে বানাতে হবে?', 'Will you supply the die, or does the press make it?'), a: p('প্রেস বানাবে। ডাইয়ের খরচ ফিনিশিংয়ের দরে ধরে দিন।', 'The press makes it. Include the die in your finishing price.') },
  { id: 2, tender: 'PR-101', by: pressOf('purbali').name, q: p('চার ধাপের ডেলিভারির মাঝে কত দিন সময় থাকবে?', 'How many days between the four deliveries?'), a: p('প্রতি ধাপের মাঝে সাত দিন।', 'Seven days between each lot.') },
  { id: 3, tender: 'PR-106', by: pressOf('tinronga').name, q: p('ফাইল কি প্রেস-রেডি অবস্থায় পাব?', 'Will the files be press-ready?'), a: p('হ্যাঁ, ব্লিডসহ PDF দেওয়া হবে।', 'Yes, you get a PDF with bleed.') },
];

const queue = [
  { id: 1, name: p('কাগজফুল প্রিন্টিং', 'Kagojful Printing'), kind: p('সাধারণ প্রেস', 'General press'), license: p('নমুনা-৪৪১', 'SAMPLE-441'), doc: p('ট্রেড লাইসেন্স', 'Trade licence'), place: p('নীলক্ষেত, ঢাকা', 'Nilkhet, Dhaka'), status: 'wait' },
  { id: 2, name: p('রঙপেন্সিল ডিজিটাল', 'Rongpencil Digital'), kind: p('সাধারণ প্রেস', 'General press'), license: p('নমুনা-৯০১', 'SAMPLE-901'), doc: p('ট্রেড লাইসেন্স', 'Trade licence'), place: p('মতিঝিল, ঢাকা', 'Motijheel, Dhaka'), status: 'wait' },
  { id: 3, name: p('সেবালয় হাসপাতাল', 'Sebaloy Hospital'), kind: p('কোম্পানি', 'Company'), license: p('নমুনা-১১২', 'SAMPLE-112'), doc: p('কোম্পানি নিবন্ধন', 'Company registration'), place: p('খুলনা', 'Khulna'), status: 'wait' },
];

// online: পরে যোগ হওয়া নমুনা। ডাটাবেজে এগুলো আলাদা করে বসে (server/db/sample.js)।
export const seed = ({ online = true } = {}) => {
  const past = history();
  const all = [...bids, ...(online ? [...onlineBids(), ...closedBids()] : []), ...past.bids];
  return { role: null, company: 'meghmala', myTier: 2, tenders: [...tenders, ...(online ? [closedTender(), ...onlineTenders(), ...calendarTenders()] : []), ...past.tenders], bids: all.map((x, i) => ({ ...x, receipt: (((i + 1) * 2654435761) >>> 0).toString(16).toUpperCase().padStart(8, '0') })), questions, queue, added: [], papers: [...sampleProofs(), ...samplePapers()] };
};
