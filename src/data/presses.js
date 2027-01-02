// নমুনা প্রেস আর প্রেসের তিন ধাপ। সব নাম কাল্পনিক।
const p = (bn, en) => ({ bn, en });

// কাজের বাজেট অনুযায়ী প্রেসের তিন ধাপ। বড় ধাপের প্রেস ছোট ধাপের কাজেও দর দিতে পারে।
export const TIERS = [
  {
    level: 1, fill: 'white', fee: 0, name: p('সাধারণ প্রেস', 'General press'), range: p('১০ লাখ টাকা পর্যন্ত', 'Up to ৳10 lakh'), cap: p('১০ লাখ', '10 lakh'),
    jobs: p('লিফলেট, ব্যানার, ফেস্টুন, প্যাড, ট্যাগ, ছোট প্যাকেট', 'Leaflets, banners, festoons, pads, tags, small boxes'),
    who: p('নিবন্ধিত সব প্রেসের জন্য খোলা', 'Open to every registered press'),
    gets: [p('১০ লাখ পর্যন্ত সব কাজে দর দেওয়া', 'Bid on every job up to ৳10 lakh'), p('প্রেসের নিজের প্রোফাইল', 'Your own press profile'), p('নতুন কাজের ইমেইল খবর', 'Email when new jobs arrive')],
  },
  {
    level: 2, fill: 'lime', fee: 4999, name: p('মাঝারি অফসেট প্রেস', 'Mid-size offset press'), range: p('১০ থেকে ৫০ লাখ টাকা', '৳10 to 50 lakh'), cap: p('৫০ লাখ', '50 lakh'),
    jobs: p('খাতা, ক্যালেন্ডার, ডায়েরি, বার্ষিক প্রতিবেদন, বড় প্যাকেজিং', 'Notebooks, calendars, diaries, annual reports, large packaging'),
    who: p('অফসেট আর বাঁধাইয়ের মেশিন যাচাইয়ের পর', 'After your offset and binding machines are checked'),
    gets: [p('৫০ লাখ পর্যন্ত সব কাজে দর দেওয়া', 'Bid on every job up to ৳50 lakh'), p('যাচাই করা অফসেট প্রেসের ব্যাজ', 'Verified offset press badge'), p('কাজের সাথে মেশিন মেলানোর সুবিধা', 'Jobs matched to your machines'), p('নতুন কাজের খবর আগে পাওয়া', 'Hear about new jobs first')],
  },
  {
    level: 3, fill: 'pink', fee: 14999, name: p('প্রিমিয়াম প্রেস', 'Premium press'), range: p('৫০ লাখ টাকার উপরে', 'Over ৳50 lakh'), cap: p('কোটি টাকা', '1 crore up'),
    jobs: p('ব্যাংকের চেকবই, পরীক্ষার উত্তরপত্র, পাঠ্যবই', 'Bank cheque books, exam answer sheets, textbooks'),
    who: p('মেশিন, আগের বড় কাজ আর নিরাপত্তা যাচাইয়ের পর', 'After your machines, past large jobs and security are checked'),
    gets: [p('কোটি টাকার কাজসহ সব টেন্ডারে দর দেওয়া', 'Bid on every tender, crore-size jobs included'), p('প্রিমিয়াম প্রেসের ব্যাজ', 'Premium press badge'), p('কারখানা আর মেশিন পরিদর্শনের সনদ', 'Factory and machine inspection certificate'), p('কাজ সামলাতে আলাদা একজন সহকারী', 'One person assigned to help you')],
  },
];
export const tierFor = (max) => (max > 5000000 ? 3 : max > 1000000 ? 2 : 1);

export const MY_PRESS = 'tinronga';

export const PRESSES = [
  {
    id: 'tinronga', name: p('তিনরঙা অফসেট', 'Tinronga Offset'), place: p('ফকিরাপুল, ঢাকা', 'Fakirapool, Dhaka'), tier: 2, jobs: 46, since: 2009,
    machine: p('৪ রঙের শিটফেড অফসেট', '4-colour sheetfed offset'),
    machines: [p('৪ রঙের শিটফেড অফসেট, ২৮ × ৪০ ইঞ্চি', '4-colour sheetfed offset, 28 × 40 inch'), p('অটোমেটিক ডাই কাটিং', 'Automatic die cutter'), p('ল্যামিনেশন ও স্পট ইউভি', 'Lamination and spot UV'), p('ভাঁজ ও ওয়্যার-ও বাইন্ডিং', 'Folding and Wire-O binding')],
    types: ['carton', 'leaflet', 'label', 'calendar', 'bag'],
    finishes: ['diecut', 'paste', 'matt', 'gloss', 'uv', 'fold', 'wireo', 'handle'],
  },
  { id: 'purbali', name: p('পূবালি হাওয়া প্রিন্টার্স', 'Purbali Hawa Printers'), place: p('আরামবাগ, ঢাকা', 'Arambagh, Dhaka'), tier: 2, jobs: 38, machine: p('৪ রঙের অফসেট, কেস বাইন্ডার', '4-colour offset, case binder') },
  { id: 'dhansiri', name: p('ধানসিড়ি প্যাকেজিং', 'Dhansiri Packaging'), place: p('টঙ্গী, গাজীপুর', 'Tongi, Gazipur'), tier: 3, jobs: 71, machine: p('৫ রঙের অফসেট, ফোল্ডার-গ্লুয়ার', '5-colour offset, folder-gluer') },
  { id: 'shital', name: p('শীতল প্রিন্ট অ্যান্ড প্যাক', 'Shital Print and Pack'), place: p('সদর, নারায়ণগঞ্জ', 'Sadar, Narayanganj'), tier: 2, jobs: 17, machine: p('২ রঙের অফসেট, ডাই কাটার', '2-colour offset, die cutter') },
  { id: 'nobanno', name: p('নবান্ন মুদ্রণ', 'Nobanno Mudron'), place: p('বাংলাবাজার, ঢাকা', 'Banglabazar, Dhaka'), tier: 1, jobs: 9, machine: p('১ রঙের অফসেট', '1-colour offset') },
  { id: 'harf', name: p('হরফ অ্যান্ড কালার', 'Horof and Colour'), place: p('আন্দরকিল্লা, চট্টগ্রাম', 'Anderkilla, Chattogram'), tier: 3, jobs: 104, machine: p('ওয়েব অফসেট, সুতা সেলাই লাইন', 'Web offset, thread sewing line') },
];
export const pressOf = (id) => PRESSES.find((x) => x.id === id);
