import { useState } from 'react';
import { Link } from 'react-router-dom';
import StickerPile from '../components/StickerPile';
import TenderCard from '../components/TenderCard';
import CommissionCut from '../components/CommissionCut';
import { CompanyTabs, SubjectRows } from '../components/CompanyBoard';
import TierStairs from '../components/TierStairs';
import Steps from '../components/Steps';
import { JOB_TYPES } from '../data/options';
import { useLang } from '../i18n/Lang';
import { isOpen, useLoad, useStore } from '../store/Store';

// হিরোতে প্রতি ধরনের সবচেয়ে বড় কাজটা
const biggest = (open) => {
  const seen = new Set();
  return [...open].sort((a, b) => (b.max ?? 0) - (a.max ?? 0) || (b.tier ?? 0) - (a.tier ?? 0) || b.qty - a.qty).filter((t) => !seen.has(t.type) && seen.add(t.type));
};

const DOORS = [
  ['pink', 'আপনার প্রেস আছে?', 'Do you run a press?', 'মেশিন আর আগের কাজের তথ্য দিন। যাচাই হলেই দর দেওয়া শুরু।', 'Tell us your machines and past work. Once checked, you can bid.', '/register?role=press', 'প্রেস নিবন্ধন করুন', 'Register your press', -1.5],
  ['white', 'ছাপার কাজ আছে?', 'Need something printed?', 'মাপ, কাগজ আর পরিমাণ লিখে দিন। দর আসবে সরাসরি প্রেস থেকে।', 'Give the size, paper and quantity. Bids come straight from presses.', '/register?role=buyer', 'কোম্পানি নিবন্ধন করুন', 'Register your company', 1.2],
];

export default function Home() {
  const { tenders, companies, companyOf } = useStore();
  const { tx, L, n } = useLang();
  const [type, setType] = useState('all');
  const open = tenders.filter(isOpen).sort((a, b) => a.deadline.localeCompare(b.deadline));
  const shown = (type === 'all' ? open : open.filter((t) => t.type === type)).slice(0, 5);
  const [company, setCompany] = useState(companies[0]?.id ?? '');
  const ready = useLoad('open') === 'ready';
  useLoad('company', company);
  const own = tenders.filter((t) => t.buyerId === company).sort((a, b) => isOpen(b) - isOpen(a));

  return (
    <>
      <section className="wrap grid items-center gap-10 py-12 sm:py-16 lg:min-h-[calc(100svh-76px)] lg:grid-cols-[minmax(0,6fr)_minmax(0,7fr)] lg:gap-16 lg:py-10">
        <div>
          <h1>{tx('দালাল বাদ।', 'No middleman.')}<br />{tx('কাজ সরাসরি প্রেসে।', 'Tenders, direct.')}</h1>
          <p className="lead mt-6">{tx('কোম্পানি ছাপার টেন্ডার দেয়, আপনার প্রেস নিজে দর দিয়ে কাজ ধরে।', 'Companies post their print tenders here, and your press bids on them itself.')}</p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link to="/tenders" className="btn btn-main">{tx('টেন্ডার দেখুন', 'See tenders')}</Link>
            <Link to="/buyer/post-tender" className="btn">{tx('টেন্ডার দিন', 'Post a tender')}</Link>
          </div>
        </div>
        {open.length > 0 && <StickerPile tenders={biggest(open)} />}
      </section>

      <section className="wrap pt-8 pb-[var(--section-gap-s)]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2>{tx('এখন দর চলছে', 'Open for bids now')}</h2>
          <Link to="/tenders" className="link">{tx('সব টেন্ডার দেখুন', 'See all tenders')}</Link>
        </div>
        <div className="mt-8 flex flex-wrap gap-2 max-sm:-mx-4 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:px-4 max-sm:pb-2">
          <button type="button" className="chip flex-none" aria-pressed={type === 'all'} onClick={() => setType('all')}>{tx('সব', 'All')}</button>
          {JOB_TYPES.map((j) => (
            <button key={j.id} type="button" className="chip flex-none" aria-pressed={type === j.id} onClick={() => setType(j.id)}>{L(j)}</button>
          ))}
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {shown.map((t, i) => <TenderCard key={t.id} t={t} i={i} lead={i === 0} className={i === 0 ? 'sm:col-span-2 xl:row-span-2' : ''} />)}
        </div>
        {ready && !shown.length && <p className="rounded-card bg-paper-2 p-8">{tx('এই ক্যাটাগরিতে খোলা টেন্ডার এখন নেই।', 'No open tenders in this category right now.')}</p>}
      </section>

      <CommissionCut />
      <Steps />

      {companyOf(company) && <section className="bg-ink text-paper">
        <div className="wrap gap-section-s">
          <h2>{tx('কোন কোম্পানির কী কী লাগে', 'What each company needs')}</h2>
          <p className="lead mt-4">{tx('কোম্পানির নামে চাপ দিন। তার টেন্ডারগুলো দেখা যাবে, আর টেন্ডারে চাপ দিলে ম্যাটেরিয়ালসহ সব বিস্তারিত।', 'Pick a company to see its tenders, then open one for its materials and details.')}</p>
          <CompanyTabs value={company} onChange={setCompany} className="mt-8" />
          <div className="mt-8 rounded-card bg-paper p-4 text-ink sm:p-8">
            <h3>{L(companyOf(company).name)}</h3>
            <div className="mt-5"><SubjectRows tenders={own.slice(0, 4)} /></div>
            <Link to={`/companies?c=${company}`} className="btn btn-solid mt-6">{tx(`${n(own.length)}টা টেন্ডারই দেখুন`, `See all ${own.length} tenders`)}</Link>
          </div>
        </div>
      </section>}

      <TierStairs />

      <section className="wrap grid gap-8 pb-[var(--section-gap)] lg:grid-cols-[7fr_5fr]">
        {DOORS.map(([fill, hb, he, pb, pe, to, cb, ce, tilt]) => (
          <div key={to} className={`fill fill-${fill} tilt flex min-h-[340px] flex-col p-6 sm:p-10`} style={{ '--tilt': `${tilt}deg` }}>
            <h2>{tx(hb, he)}</h2>
            <p className="lead mt-3 mb-8">{tx(pb, pe)}</p>
            <div className="mt-auto"><Link to={to} className={`btn ${fill === 'pink' ? 'btn-light' : 'btn-solid'}`}>{tx(cb, ce)}</Link></div>
          </div>
        ))}
      </section>
    </>
  );
}
