import { Link } from 'react-router-dom';
import Steps from '../components/Steps';
import CommissionCut from '../components/CommissionCut';
import { useLang } from '../i18n/Lang';

const ROWS = [
  [['টেন্ডারের খবর', 'Finding the tender'], ['চেনাজানা লোকের মাধ্যমে', 'Through people you know'], ['সব টেন্ডার খোলা তালিকায়', 'Every tender on an open list']],
  [['দর কে দেয়', 'Who bids'], ['দালাল, প্রেসের নাম লুকিয়ে', 'The middleman, hiding the press'], ['প্রেস নিজে', 'The press itself']],
  [['দর দিতে যাওয়া', 'Going to bid'], ['সব প্রেসকে অফিসে হাজির হতে হয়', 'Every press has to be at the office'], ['নিজের প্রেসে বসে অনলাইনে', 'Online, from your own press']],
  [['টেন্ডার ফি', 'Tender fee'], ['প্রতিবার ফি দিয়ে দর দিতে হয়', 'A fee each time you bid'], ['লাগে না', 'None']],
  [['দরের গোপনতা', 'Keeping bids secret'], ['টেন্ডার বাক্স থেকে কাগজ হারায়, দর ফাঁস হয়', 'Papers go missing from the box and rates leak'], ['শেষ দিন পর্যন্ত কেউ দেখে না, প্রতিটা দরের রসিদ থাকে', 'Nobody sees a bid until the last day, and each one has a receipt']],
  [['জোট বেঁধে দর', 'Presses agreeing on a rate'], ['অফিসে দেখা হয়, সবাই মিলে দাম বাড়ায়', 'They meet at the office and all quote high'], ['কে দর দিচ্ছে কেউ জানে না, তাই যে যার মতো দর দেয়', 'No press knows who else is bidding, so each quotes its own price']],
  [['অভিজ্ঞতার কাগজ', 'Experience papers'], ['প্রতি টেন্ডারে নতুন করে বানাতে হয়, নকলও চলে', 'Made again for every tender, and some are fake'], ['একবার দিলেই হয়, যাচাইয়ের পর সব কোম্পানি প্রোফাইলে দেখে', 'Given once, checked, and shown to companies on the press’s profile']],
  [['খরচের হিসাব', 'The price'], ['এক থোক টাকা', 'One lump sum'], ['কাগজ, ছাপা, ফিনিশিং আলাদা', 'Paper, printing and finishing apart']],
  [['কাগজের মান', 'Paper quality'], ['ডেলিভারির পর জানা যায়', 'You find out after delivery'], ['শুরুতেই GSM আর স্যাম্পল মেলানো', 'GSM and sample matched first']],
];
const AUDIT = [
  [['মেশিন', 'Machines'], ['কত রঙের অফসেট, কোন সাইজের শিট, বাঁধাইয়ের লাইন আছে কি না।', 'How many colours, what sheet size, and whether there is a binding line.']],
  [['কাগজ', 'Paper'], ['প্রথম চালানে GSM মেপে টেন্ডারের সাথে মেলানো।', 'GSM on the first delivery is measured against the tender.']],
  [['আগের কাজ', 'Past work'], ['একই আকারের কাজ আগে শেষ করার প্রমাণ।', 'Proof of finishing work of the same size before.']],
  [['নিরাপত্তা', 'Security'], ['চেকবই আর পরীক্ষার কাগজের জন্য অনুমোদন আর নিরাপদ গুদাম।', 'A licence and a secure store for cheque books and exam papers.']],
];

export default function About() {
  const { tx } = useLang();
  const press = tx('Press এ', 'On Press');
  const old = tx('দালাল থাকলে', 'With a middleman');
  return (
    <>
      <section className="wrap grid items-end gap-8 pt-16 sm:pt-24 lg:grid-cols-[7fr_5fr] lg:gap-16">
        <h1>{tx('প্রেস আর কোম্পানি এক টেবিলে', 'Press and company at one table')}</h1>
        <p className="lead">{tx('বড় কোম্পানির ছাপার কাজ এখন প্রেসে আসে দালালের হাত ঘুরে। কোম্পানি বেশি দেয়, প্রেস কম পায়।', 'Today big print orders reach a press through a middleman. The company pays more and the press earns less.')}</p>
      </section>
      <section className="wrap gap-section-s">
        <table className="stack w-full text-left text-lg">
          <thead><tr className="align-bottom"><th className="p-4"><span className="sr-only">{tx('বিষয়', 'Topic')}</span></th><th className="p-4 font-bold whitespace-nowrap">{old}</th><th className="p-4"><span className="fill fill-pink tilt inline-block px-5 py-2 font-bold whitespace-nowrap" style={{ '--tilt': '-3deg' }}>{press}</span></th></tr></thead>
          <tbody>
            {ROWS.map(([a, b, c]) => <tr key={a[1]} className="border-t-2 border-ink"><td className="display p-4 text-xl sm:py-6">{tx(...a)}</td><td data-l={old} className="p-4 sm:py-6">{tx(...b)}</td><td data-l={press} className="p-4 font-bold sm:py-6">{tx(...c)}</td></tr>)}
          </tbody>
        </table>
      </section>
      <CommissionCut />
      <Steps />
      <section className="bg-ink text-paper">
        <div className="wrap gap-section-s grid gap-10 lg:grid-cols-[4fr_8fr] lg:gap-16">
          <div>
            <h2>{tx('প্রেস যাচাইয়ে যা দেখা হয়', 'What we check at a press')}</h2>
            <Link to="/tenders" className="btn btn-light mt-8">{tx('টেন্ডার দেখুন', 'See tenders')}</Link>
          </div>
          <dl>
            {AUDIT.map(([h, p]) => <div key={h[1]} className="grid gap-2 border-t-2 border-ink-2 py-6 first:border-0 first:pt-0 sm:grid-cols-[3fr_5fr] sm:items-baseline"><dt className="display text-title text-accent-2">{tx(...h)}</dt><dd className="text-lg">{tx(...p)}</dd></div>)}
          </dl>
        </div>
      </section>
    </>
  );
}
