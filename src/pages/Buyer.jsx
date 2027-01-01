import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import BidTable from '../components/BidTable';
import JobArt from '../art/JobArt';
import { Figures, PageHead } from '../components/Bits';
import { BUYER, pressOf, typeOf } from '../data/seed';
import { bidUnit, isOpen, useStore } from '../store/Store';
import { bn, budgetText, lakh, leftText } from '../lib/format';

export default function Buyer() {
  const { tenders, bids, questions, shortlist, award } = useStore();
  const mine = tenders.filter((t) => t.buyerId === BUYER.id);
  const [pick, setPick] = useState(null);
  const t = mine.find((x) => x.id === pick) ?? mine[0];
  const of = (id) => bids.filter((b) => b.tender === id);
  const winner = of(t.id).find((b) => b.status === 'won');
  const ids = mine.map((x) => x.id);
  const waiting = questions.filter((q) => ids.includes(q.tender) && !q.a);

  return (
    <>
      <PageHead title={BUYER.name} bg="bg-sky" side={<Link to="/buyer/post-tender" className="btn">নতুন টেন্ডার দিন</Link>}>আপনার দেওয়া কাজ আর আসা দর।</PageHead>
      <div className="wrap space-y-12 py-10">
        <Figures items={[
          ['খোলা টেন্ডার', bn(mine.filter(isOpen).length)],
          ['মোট দর এসেছে', bn(mine.reduce((n, x) => n + of(x.id).length, 0))],
          ['কাজ দেওয়া হয়েছে', bn(mine.filter((x) => x.status === 'awarded').length)],
          ['উত্তর বাকি', bn(waiting.length)],
        ]} />
        {waiting.length > 0 && (
          <p className="bg-yellow p-4">{waiting[0].by} প্রশ্ন করেছে: “{waiting[0].q}” <Link className="font-semibold underline underline-offset-4" to={`/tenders/${waiting[0].tender}`}>উত্তর দিন</Link></p>
        )}
        <section>
          <h2 className="text-[30px]">আমার টেন্ডার</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {mine.map((x) => (
              <button key={x.id} aria-pressed={x.id === t.id} onClick={() => setPick(x.id)} className={`flex items-center gap-4 rounded-sheet border-2 bg-white p-3 text-left ${x.id === t.id ? 'border-ink' : 'border-line hover:border-ink'}`}>
                <span className={`${typeOf(x.type).bg} flex-none`}><JobArt type={x.type} className="h-[72px] w-[96px]" /></span>
                <span>
                  <span className="block font-display text-[19px] leading-tight font-bold">{x.title}</span>
                  <span className="text-[15px] text-soft">{bn(of(x.id).length)}টা দর, {x.status === 'awarded' ? 'কাজ দেওয়া হয়েছে' : leftText(x.deadline)}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
        <section>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div><h2 className="text-[30px]">{t.title}</h2><p className="mt-2">বাজেট {budgetText(t)}</p></div>
            <Link to={`/tenders/${t.id}`} className="font-semibold text-blue underline underline-offset-4">কাজের পাতা দেখুন</Link>
          </div>
          {winner && <p className="mb-4 bg-blue p-5 text-[20px] text-white">কাজ পেয়েছে <strong>{pressOf(winner.press).name}</strong>, {lakh(bidUnit(winner) * t.qty)} টাকায়। পুরো টাকা যাবে সরাসরি প্রেসে।</p>}
          <BidTable tender={t} bids={of(t.id)} onShortlist={(b) => shortlist(b.id)} onAward={(b) => { award(t.id, b.id); toast(`কাজ পেয়েছে ${pressOf(b.press).name}`); }} />
        </section>
      </div>
    </>
  );
}
