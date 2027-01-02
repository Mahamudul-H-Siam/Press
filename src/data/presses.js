// নমুনা প্রেস। সব নাম কাল্পনিক। শুধু ডেমো আর নমুনা ডাটাবেজে লাগে।
const p = (bn, en) => ({ bn, en });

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

// অনেক প্রেস একসাথে দর দিলে কেমন দেখায় সেটা দেখানোর জন্য আরও নমুনা প্রেস
const NAMES = [
  ['অরুণিমা', 'Arunima'], ['বলাকা', 'Balaka'], ['চন্দ্রবিন্দু', 'Chandrabindu'], ['দোয়েল', 'Doyel'], ['ফাল্গুনী', 'Falguni'], ['গোধূলি', 'Godhuli'], ['হেমন্ত', 'Hemanta'],
  ['ইছামতি', 'Ichamoti'], ['জোনাকি', 'Jonaki'], ['কলমিলতা', 'Kolmilota'], ['লালকালি', 'Lalkali'], ['মধুমতি', 'Modhumoti'], ['নীলকণ্ঠ', 'Nilkontho'], ['অপরাজিতা', 'Oporajita'],
  ['পলাশ', 'Polash'], ['রংধনু', 'Rongdhonu'], ['সোনালি রেখা', 'Sonali Rekha'], ['তিতাস', 'Titas'], ['উত্তরায়ণ', 'Uttorayon'], ['বৈশাখী', 'Boishakhi'], ['কাশফুল', 'Kashful'],
  ['মেঘদূত', 'Meghdoot'], ['শিউলি', 'Shiuli'], ['ময়ূরপঙ্খী', 'Moyurponkhi'], ['আলপনা', 'Alpona'], ['ছায়ানীড়', 'Chhayaneer'],
];
const KINDS = [['অফসেট', 'Offset'], ['প্রিন্টার্স', 'Printers'], ['মুদ্রণ', 'Mudron'], ['প্রিন্ট অ্যান্ড প্যাক', 'Print and Pack']];
const AREAS = [['ফকিরাপুল, ঢাকা', 'Fakirapool, Dhaka', 'dhaka'], ['আরামবাগ, ঢাকা', 'Arambagh, Dhaka', 'dhaka'], ['টঙ্গী, গাজীপুর', 'Tongi, Gazipur', 'gazipur'], ['আন্দরকিল্লা, চট্টগ্রাম', 'Anderkilla, Chattogram', 'chattogram'], ['সদর, কুমিল্লা', 'Sadar, Cumilla', 'cumilla']];
const MACHINES = [['৪ রঙের অফসেট', '4-colour offset'], ['৫ রঙের অফসেট', '5-colour offset'], ['২ রঙের অফসেট, বাঁধাই লাইন', '2-colour offset, binding line']];
export const CROWD = NAMES.map(([bn, en], i) => {
  const [kind, area, machine] = [KINDS[i % 4], AREAS[(i * 3) % 5], MACHINES[i % 3]];
  return { id: `crowd-${i + 1}`, name: p(`${bn} ${kind[0]}`, `${en} ${kind[1]}`), place: p(area[0], area[1]), district: area[2], tier: i % 5 === 0 ? 3 : 2, jobs: 8 + ((i * 17) % 60), machine: p(...machine) };
});
export const pressOf = (id) => PRESSES.find((x) => x.id === id) ?? CROWD.find((x) => x.id === id);
