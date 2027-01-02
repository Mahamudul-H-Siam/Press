// প্রেসের তিন ধাপ। কোন ধাপ কত টাকার কাজে দর দিতে পারে।
const p = (bn, en) => ({ bn, en });

// কাজের বাজেট অনুযায়ী প্রেসের তিন ধাপ। বড় ধাপের প্রেস ছোট ধাপের কাজেও দর দিতে পারে।
export const TIERS = [
  {
    level: 1, fill: 'white', fee: 0, name: p('সাধারণ প্রেস', 'General press'), range: p('১০ লাখ টাকা পর্যন্ত', 'Up to ৳10 lakh'), cap: p('১০ লাখ', '10 lakh'),
    jobs: p('লিফলেট, ব্যানার, ফেস্টুন, প্যাড, ট্যাগ, ছোট প্যাকেট', 'Leaflets, banners, festoons, pads, tags, small boxes'),
    who: p('নিবন্ধিত সব প্রেসের জন্য খোলা', 'Open to every registered press'),
    gets: [p('১০ লাখ পর্যন্ত সব টেন্ডারে দর দেওয়া', 'Bid on every tender up to ৳10 lakh'), p('প্রেসের নিজের প্রোফাইল', 'Your own press profile'), p('নতুন টেন্ডারের ইমেইল খবর', 'Email when new tenders arrive')],
  },
  {
    level: 2, fill: 'lime', fee: 4999, name: p('মাঝারি অফসেট প্রেস', 'Mid-size offset press'), range: p('১০ থেকে ৫০ লাখ টাকা', '৳10 to 50 lakh'), cap: p('৫০ লাখ', '50 lakh'),
    jobs: p('খাতা, ক্যালেন্ডার, ডায়েরি, বার্ষিক প্রতিবেদন, বড় প্যাকেজিং', 'Notebooks, calendars, diaries, annual reports, large packaging'),
    who: p('অফসেট আর বাঁধাইয়ের মেশিন যাচাইয়ের পর', 'After your offset and binding machines are checked'),
    gets: [p('৫০ লাখ পর্যন্ত সব টেন্ডারে দর দেওয়া', 'Bid on every tender up to ৳50 lakh'), p('যাচাই করা অফসেট প্রেসের ব্যাজ', 'Verified offset press badge'), p('টেন্ডারের সাথে মেশিন মেলানোর সুবিধা', 'Tenders matched to your machines'), p('নতুন টেন্ডারের খবর আগে পাওয়া', 'Hear about new tenders first')],
  },
  {
    level: 3, fill: 'pink', fee: 14999, name: p('প্রিমিয়াম প্রেস', 'Premium press'), range: p('৫০ লাখ টাকার উপরে', 'Over ৳50 lakh'), cap: p('কোটি টাকা', '1 crore up'),
    jobs: p('ব্যাংকের চেকবই, পরীক্ষার উত্তরপত্র, পাঠ্যবই', 'Bank cheque books, exam answer sheets, textbooks'),
    who: p('মেশিন, আগের বড় কাজ আর নিরাপত্তা যাচাইয়ের পর', 'After your machines, past large orders and security are checked'),
    gets: [p('কোটি টাকারগুলোসহ সব টেন্ডারে দর দেওয়া', 'Bid on every tender, crore-size ones included'), p('প্রিমিয়াম প্রেসের ব্যাজ', 'Premium press badge'), p('কারখানা আর মেশিন পরিদর্শনের সনদ', 'Factory and machine inspection certificate'), p('কাজ সামলাতে আলাদা একজন সহকারী', 'One person assigned to help you')],
  },
];
export const tierFor = (max) => (max > 5000000 ? 3 : max > 1000000 ? 2 : 1);
