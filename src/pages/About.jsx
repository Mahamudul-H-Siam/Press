import { Link } from 'react-router-dom';
import Steps from '../components/Steps';
import CommissionCut from '../components/CommissionCut';
import { PageHead } from '../components/Bits';

const ROWS = [
  ['কাজের খবর', 'চেনাজানা লোকের মাধ্যমে', 'সব কাজ খোলা তালিকায়'],
  ['দর কে দেয়', 'দালাল, প্রেসের নাম লুকিয়ে', 'প্রেস নিজে'],
  ['খরচের হিসাব', 'এক থোক টাকা', 'কাগজ, ছাপা, ফিনিশিং আলাদা'],
  ['কাগজের মান', 'ডেলিভারির পর জানা যায়', 'শুরুতেই GSM আর স্যাম্পল মেলানো'],
];
const AUDIT = [
  ['মেশিন', 'কত রঙের অফসেট, কোন সাইজের শিট, বাঁধাইয়ের লাইন আছে কি না।'],
  ['কাগজ', 'প্রথম চালানে GSM মেপে টেন্ডারের সাথে মেলানো।'],
  ['আগের কাজ', 'একই আকারের কাজ আগে শেষ করার প্রমাণ।'],
  ['নিরাপত্তা', 'চেকবই আর পরীক্ষার কাগজের জন্য অনুমোদন আর নিরাপদ গুদাম।'],
];

export default function About() {
  return (
    <>
      <PageHead title="প্রেস আর কোম্পানি এক টেবিলে">
        বাংলাদেশে বড় কোম্পানির ছাপার কাজ প্রেসে আসে দালালের হাত ঘুরে। কোম্পানি বেশি দেয়, প্রেস কম পায়। এখানে দুজন সরাসরি কথা বলে।
      </PageHead>
      <section className="wrap pt-14 sm:pt-20">
        <table className="stack sheet w-full text-left text-[18px]">
          <thead><tr className="border-b-2 border-ink"><th className="p-4"><span className="sr-only">বিষয়</span></th><th className="p-4 font-display text-[20px]">দালাল থাকলে</th><th className="bg-yellow p-4 font-display text-[20px]">Press এ</th></tr></thead>
          <tbody>
            {ROWS.map(([a, b, c]) => <tr key={a} className="border-b border-line last:border-0"><td className="p-4 font-semibold">{a}</td><td data-l="দালাল থাকলে" className="p-4">{b}</td><td data-l="Press এ" className="p-4 font-semibold md:bg-[#fff6d3]">{c}</td></tr>)}
          </tbody>
        </table>
      </section>
      <Steps />
      <CommissionCut />
      <section className="wrap py-14 sm:py-20">
        <h2 className="h-sec">প্রেস যাচাইয়ে যা দেখা হয়</h2>
        <dl className="mt-6 grid gap-x-10 sm:grid-cols-2">
          {AUDIT.map(([h, p]) => <div key={h} className="border-t-2 border-ink py-5"><dt className="font-display text-[24px] font-extrabold">{h}</dt><dd className="text-[18px]">{p}</dd></div>)}
        </dl>
        <Link to="/tenders" className="btn mt-6">ছাপার কাজ দেখুন</Link>
      </section>
    </>
  );
}
