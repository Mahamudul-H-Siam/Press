// নমুনা: যেসব কোম্পানি টেন্ডার নিজের ওয়েবসাইটে দেয়। সব নাম কাল্পনিক, তাই লিংকও example.com-এ যায়।
import { inDays } from '../lib/format.js';

const p = (bn, en) => ({ bn, en });
const l = (site, company, type, title, detail, place, days) => ({ company, type, title, detail, place, days, url: `https://example.com/#${site}` });

const LISTINGS = [
  l('shaplakanon', p('শাপলাকানন গ্রুপ', 'Shaplakanon Group'), 'calendar', p('২০২৮ সালের ক্যালেন্ডার ও ডায়েরি', 'Calendars and diaries for 2028'), p('৩০,০০০ দেয়াল ক্যালেন্ডার আর ৮,০০০ ডায়েরি।', '30,000 wall calendars and 8,000 diaries.'), 'dhaka', 12),
  l('shaplakanon', p('শাপলাকানন গ্রুপ', 'Shaplakanon Group'), 'stationery', p('সব অফিসের প্যাড ও খাম', 'Pads and envelopes for every office'), p('এক বছরের চুক্তি, প্রতি মাসে ডেলিভারি।', 'One-year contract, delivered monthly.'), 'dhaka', 5),
  l('dhrubotara', p('ধ্রুবতারা সিমেন্ট', 'Dhrubotara Cement'), 'banner', p('ডিলারের দোকানের সাইনবোর্ড', 'Signboards for dealer shops'), p('সারা দেশের ৪০০ দোকানে বসাতে হবে।', 'To be put up at 400 shops across the country.'), 'chattogram', 9),
  l('jhornadhara', p('ঝর্ণাধারা ওয়াটার', 'Jhornadhara Water'), 'label', p('পানির বোতলের লেবেল', 'Water bottle labels'), p('৫০০ মিলি আর ১ লিটার, মোট ২০ লাখ লেবেল।', '500 ml and 1 litre, 20 lakh labels in total.'), 'gazipur', 16),
  l('kuasha', p('কুয়াশা সিরামিকস', 'Kuasha Ceramics'), 'carton', p('কাপ সেটের বক্স', 'Cup set boxes'), p('ভেতরে খোপসহ ঢেউটানা কার্টন, ৫০,০০০ পিস।', 'Corrugated cartons with dividers, 50,000 pieces.'), 'mymensingh', 21),
];
export const sampleListings = () => LISTINGS.map(({ days, ...x }, i) => ({ ...x, id: i + 1, deadline: inDays(days) }));
