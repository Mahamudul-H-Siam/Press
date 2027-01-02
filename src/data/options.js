// ফর্ম, ফিল্টার আর মেলানোর তালিকা। টেন্ডারে শুধু id থাকে, তাই ভাষা বদলালেও মিল ঠিক থাকে।
const o = (id, bn, en) => ({ id, bn, en });

// fill: এই ধরনের কাজের স্টিকারের রঙ। subject: কোম্পানির ইনবক্সে টেন্ডারের সাবজেক্ট
export const JOB_TYPES = [
  { ...o('carton', 'প্যাকেট ও কার্টন', 'Boxes and cartons'), fill: 'white', subject: o('', 'প্যাকেট ও কার্টন টেন্ডার', 'Box and carton tender') },
  { ...o('book', 'বই ও খাতা', 'Books and notebooks'), fill: 'ink', subject: o('', 'বই ও খাতার টেন্ডার', 'Book tender') },
  { ...o('calendar', 'ক্যালেন্ডার ও ডায়েরি', 'Calendars and diaries'), fill: 'lime', subject: o('', 'ক্যালেন্ডার টেন্ডার', 'Calendar tender') },
  { ...o('leaflet', 'লিফলেট ও ব্রোশিওর', 'Leaflets and brochures'), fill: 'pink', subject: o('', 'লিফলেট টেন্ডার', 'Leaflet tender') },
  { ...o('cheque', 'চেকবই ও সিকিউরিটি', 'Cheques and security'), fill: 'pink', subject: o('', 'চেকবই টেন্ডার', 'Cheque book tender') },
  { ...o('label', 'লেবেল ও ট্যাগ', 'Labels and tags'), fill: 'lime', subject: o('', 'লেবেল ও ট্যাগ টেন্ডার', 'Label and tag tender') },
  { ...o('stationery', 'প্যাড ও অফিস স্টেশনারি', 'Pads and stationery'), fill: 'white', subject: o('', 'প্যাড ও স্টেশনারি টেন্ডার', 'Pad and stationery tender') },
  { ...o('banner', 'ব্যানার ও সাইনেজ', 'Banners and signs'), fill: 'ink', subject: o('', 'ব্যানার টেন্ডার', 'Banner tender') },
  { ...o('bag', 'শপিং ব্যাগ', 'Shopping bags'), fill: 'lime', subject: o('', 'ব্যাগ টেন্ডার', 'Bag tender') },
];

export const PLACES = [
  o('dhaka', 'ঢাকা', 'Dhaka'), o('gazipur', 'গাজীপুর', 'Gazipur'), o('narayanganj', 'নারায়ণগঞ্জ', 'Narayanganj'),
  o('chattogram', 'চট্টগ্রাম', 'Chattogram'), o('sylhet', 'সিলেট', 'Sylhet'), o('rajshahi', 'রাজশাহী', 'Rajshahi'),
  o('khulna', 'খুলনা', 'Khulna'), o('barishal', 'বরিশাল', 'Barishal'), o('rangpur', 'রংপুর', 'Rangpur'),
  o('mymensingh', 'ময়মনসিংহ', 'Mymensingh'), o('cumilla', 'কুমিল্লা', 'Cumilla'),
];

export const PAPERS = [
  o('offset70', '৭০ GSM অফসেট', '70 GSM offset'), o('offset80', '৮০ GSM অফসেট', '80 GSM offset'),
  o('art130', '১৩০ GSM আর্ট পেপার', '130 GSM art paper'), o('art150', '১৫০ GSM আর্ট পেপার', '150 GSM art paper'),
  o('card250', '২৫০ GSM আর্ট কার্ড', '250 GSM art card'), o('card300', '৩০০ GSM আর্ট কার্ড', '300 GSM art card'),
  o('duplex300', '৩০০ GSM ডুপ্লেক্স বোর্ড', '300 GSM duplex board'), o('kraft170', '১৭০ GSM ক্রাফট', '170 GSM kraft'),
  o('security90', '৯০ GSM সিকিউরিটি পেপার', '90 GSM security paper'), o('flex', 'পিভিসি ফ্লেক্স', 'PVC flex'),
];

// ফ্লেক্সে ক্যালেন্ডারের পাতা হয় না
export const SHEET_PAPERS = PAPERS.filter((x) => x.id !== 'flex');

export const COLORS = [
  o('1/0', '১ রঙ, এক পিঠ', '1 colour, one side'), o('1/1', '১ রঙ, দুই পিঠ', '1 colour, both sides'),
  o('2/0', '২ রঙ, এক পিঠ', '2 colours, one side'), o('2/2', '২ রঙ, দুই পিঠ', '2 colours, both sides'),
  o('4/0', '৪ রঙ, এক পিঠ', '4 colours, one side'), o('4/4', '৪ রঙ, দুই পিঠ', '4 colours, both sides'),
];

export const FINISHES = [
  o('diecut', 'ডাই কাট', 'Die cutting'), o('paste', 'পেস্টিং', 'Pasting'), o('matt', 'ম্যাট ল্যামিনেশন', 'Matt lamination'),
  o('gloss', 'গ্লস ল্যামিনেশন', 'Gloss lamination'), o('uv', 'স্পট ইউভি', 'Spot UV'), o('foil', 'ফয়েল', 'Foil'),
  o('perfect', 'পারফেক্ট বাইন্ডিং', 'Perfect binding'), o('wireo', 'ওয়্যার-ও বাইন্ডিং', 'Wire-O binding'), o('fold', 'ভাঁজ', 'Folding'),
  o('sewn', 'সুতা সেলাই', 'Thread sewing'), o('hardcover', 'হার্ডকভার বাঁধাই', 'Hardcover binding'), o('pad', 'প্যাড বাঁধাই', 'Pad binding'),
  o('eyelet', 'আইলেট', 'Eyelets'), o('handle', 'হাতল লাগানো', 'Handles'),
];

export const PROOFS = [
  o('print', 'ছাপা স্যাম্পল', 'Printed sample'), o('dummy', 'হাতে বানানো ডামি', 'Handmade dummy'), o('digital', 'ডিজিটাল কালার প্রুফ', 'Digital colour proof'),
];

// ক্যালেন্ডারের ধরন। ডায়েরি বইয়ের মতো, তাই সেখানে টপ শিট বা বোর্ড নেই।
export const CALENDAR_KINDS = [
  o('wall', 'দেয়াল ক্যালেন্ডার', 'Wall calendar'), o('desk', 'ডেস্ক ক্যালেন্ডার', 'Desk calendar'), o('diary', 'ডায়েরি', 'Diary'),
];
export const CALENDAR_PARTS = { top: o('top', 'টপ শিট', 'Top sheet'), page: o('page', 'তারিখের পাতা', 'Date sheets') };
// বোর্ড কত মিলিমিটার মোটা, ০ মানে লাগবে না
export const BOARDS = [
  o('0', 'বোর্ড লাগবে না', 'No board'), o('1', '১ মিমি', '1 mm'), o('1.5', '১.৫ মিমি', '1.5 mm'), o('2', '২ মিমি', '2 mm'), o('3', '৩ মিমি', '3 mm'),
];

// প্রেসের কাগজ। hint: detail ঘরে কী লিখতে হবে। until: মেয়াদ 'must' মানে লিখতেই হবে, 'may' মানে থাকলে।
export const DOCS = [
  { ...o('trade', 'ট্রেড লাইসেন্স', 'Trade licence'), hint: o('', 'লাইসেন্স নম্বর', 'Licence number'), until: 'must' },
  { ...o('tin', 'টিআইএন সনদ', 'TIN certificate'), hint: o('', 'টিআইএন নম্বর, ১২ সংখ্যা', 'TIN number, 12 digits') },
  { ...o('bin', 'ভ্যাট নিবন্ধন (বিআইএন)', 'VAT registration (BIN)'), hint: o('', 'বিআইএন নম্বর, ১৩ সংখ্যা', 'BIN number, 13 digits') },
  { ...o('vat', 'ভ্যাট চালান', 'VAT challan'), hint: o('', 'চালান নম্বর আর মাস', 'Challan number and month') },
  { ...o('tax', 'আয়কর রিটার্নের প্রমাণ', 'Income tax return proof'), hint: o('', 'কোন করবর্ষ', 'Which tax year') },
  { ...o('bgpress', 'বিজি প্রেসের সার্কুলার', 'BG Press circular'), hint: o('', 'স্মারক নম্বর আর তারিখ', 'Memo number and date'), until: 'may' },
  { ...o('fire', 'ফায়ার সার্ভিসের লাইসেন্স', 'Fire service licence'), hint: o('', 'লাইসেন্স নম্বর', 'Licence number'), until: 'must' },
  { ...o('environment', 'পরিবেশ ছাড়পত্র', 'Environment clearance'), hint: o('', 'ছাড়পত্র নম্বর', 'Clearance number'), until: 'may' },
  { ...o('bank', 'ব্যাংক অ্যাকাউন্ট', 'Bank account'), hint: o('', 'ব্যাংক আর শাখা', 'Bank and branch') },
  { ...o('solvency', 'ব্যাংক সচ্ছলতার সনদ', 'Bank solvency certificate'), hint: o('', 'কোন ব্যাংক', 'Which bank'), until: 'may' },
  { ...o('work', 'আগের কাজের ওয়ার্ক অর্ডার', 'Work order of a past job'), hint: o('', 'কী কাজ, কত পিস', 'What work, how many') },
];

// per: "এক পিস" বা "one piece"
export const UNITS = {
  piece: { bn: 'পিস', en: 'pieces', per: { bn: 'পিস', en: 'piece' } },
  copy: { bn: 'কপি', en: 'copies', per: { bn: 'কপি', en: 'copy' } },
  book: { bn: 'বই', en: 'books', per: { bn: 'বই', en: 'book' } },
  pad: { bn: 'প্যাড', en: 'pads', per: { bn: 'প্যাড', en: 'pad' } },
};

const find = (list) => (id) => list.find((x) => x.id === id) ?? list[0];
export const typeOf = find(JOB_TYPES);
export const placeOf = find(PLACES);
export const paperOf = find(PAPERS);
export const colorOf = find(COLORS);
export const finishOf = find(FINISHES);
export const proofOf = find(PROOFS);
export const docOf = find(DOCS);
export const kindOf = find(CALENDAR_KINDS);
