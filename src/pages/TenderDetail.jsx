import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import JobArt from '../art/JobArt';
import BidTable from '../components/BidTable';
import FitCheck from '../components/FitCheck';
import { BidStatus, TierTag, Verified } from '../components/Bits';
import { BUYER, MY_PRESS, TIERS, pressOf, tierFor, typeOf } from '../data/seed';
import { bidUnit, isOpen, useStore } from '../store/Store';
import { bn, budgetText, dateText, lakh, leftText, num, unitTaka } from '../lib/format';

const COSTS = [['paper', 'কাগজ'], ['print', 'প্লেট ও ছাপা'], ['finish', 'ফিনিশিং'], ['delivery', 'ডেলিভারি']];

function BidForm({ t, mine }) {
  const { addBid } = useStore();
  const [f, setF] = useState({ paper: '', print: '', finish: '', delivery: '', days: '', note: '' });
  const v = Object.fromEntries(COSTS.map(([k]) => [k, num(f[k])]));
  const unit = bidUnit(v);
  const total = unit * t.qty;
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const where = total > t.max ? 'বাজেটের উপরে' : total < t.min ? 'বাজেটের নিচে' : 'বাজেটের ভেতরে';

  const submit = (e) => {
    e.preventDefault();
    if (!v.paper || !v.print) return toast('কাগজ আর ছাপার দর লিখুন');
    if (!num(f.days)) return toast('কত দিনে দেবেন লিখুন');
    addBid({ tender: t.id, ...v, days: num(f.days), similar: 8, note: f.note });
    setF({ paper: '', print: '', finish: '', delivery: '', days: '', note: '' });
    toast('আপনার দর পৌঁছে গেছে');
  };

  return (
    <form onSubmit={submit} className="sheet p-5 sm:p-7">
      <h2 className="text-[28px]">{mine ? 'দর বদলান' : 'আপনার দর দিন'}</h2>
      <p className="mt-1">এক {t.unit} ছাপতে কত টাকা লাগবে, ভেঙে লিখুন। অন্য প্রেস এটা দেখবে না।</p>
      <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-5">
        {COSTS.map(([k, label]) => (
          <div key={k}><label className="label" htmlFor={`b-${k}`}>{label} (৳)</label><input id={`b-${k}`} className="field" inputMode="decimal" value={f[k]} onChange={on(k)} placeholder="০" /></div>
        ))}
        <div><label className="label" htmlFor="b-days">কত দিনে</label><input id="b-days" className="field" inputMode="numeric" value={f.days} onChange={on('days')} placeholder="দিন" /></div>
      </div>
      <label className="label mt-4" htmlFor="b-note">কোম্পানিকে কিছু বলবেন?</label>
      <textarea id="b-note" className="field" rows="2" value={f.note} onChange={on('note')} placeholder="যেমন: স্যাম্পল তিন দিনে দিতে পারব" />
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t-2 border-ink pt-4">
        <div aria-live="polite">
          <p>প্রতি {t.unit} {unitTaka(unit)} × {bn(t.qty)}</p>
          <p className="font-display text-[36px] leading-tight font-extrabold">{lakh(total)}</p>
          {unit > 0 && <p className={total > t.max ? 'font-semibold text-hot-dark' : 'font-semibold text-blue'}>{where}</p>}
        </div>
        <button className="btn btn-hot">দর পাঠান</button>
      </div>
    </form>
  );
}

function PressSide({ t, tier, bids }) {
  const { myTier } = useStore();
  const mine = bids.find((b) => b.press === MY_PRESS);
  return (
    <div className="space-y-6">
      <FitCheck t={t} />
      {mine && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-yellow p-5">
          <p className="text-[18px]">আপনার দর <strong>{unitTaka(bidUnit(mine))}</strong> করে, মোট <strong>{lakh(bidUnit(mine) * t.qty)}</strong>, {bn(mine.days)} দিনে।</p>
          <BidStatus status={mine.status} />
        </div>
      )}
      {!isOpen(t) ? null : tier > myTier ? (
        <div className="bg-ink p-6 text-white sm:p-7">
          <h2 className="flex items-center gap-3 text-[26px]"><Lock className="size-6 flex-none" aria-hidden="true" />এই কাজ {TIERS[tier - 1].name} ধাপের জন্য</h2>
          <p className="mt-2 max-w-[56ch]">আপনার প্রেস এখন {TIERS[myTier - 1].name} ধাপে। মেশিন আর আগের বড় কাজের কাগজ দিয়ে ধাপ বাড়ানোর আবেদন করতে পারেন।</p>
          <Link to="/supplier?tab=profile" className="btn btn-white mt-4">ধাপ বাড়ানোর আবেদন</Link>
        </div>
      ) : (
        <BidForm t={t} mine={mine} />
      )}
    </div>
  );
}

function Questions({ t }) {
  const { questions, ask, answer, role } = useStore();
  const [text, setText] = useState('');
  const [replies, setReplies] = useState({});
  const list = questions.filter((q) => q.tender === t.id);
  const owner = role === 'buyer' && t.buyerId === BUYER.id;
  return (
    <section>
      <h2 className="text-[28px]">প্রশ্ন ও উত্তর</h2>
      <p className="mt-1 text-soft">সব প্রেস একই উত্তর দেখে, তাই কেউ বাড়তি সুবিধা পায় না।</p>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {list.map((q) => (
          <li key={q.id} className="py-4">
            <p className="font-semibold">{q.q}</p>
            <p className="text-[15px] text-soft">{q.by}</p>
            {q.a ? <p className="mt-2 border-l-0 bg-sky px-4 py-2">{q.a}</p> : owner ? (
              <form className="mt-2 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (replies[q.id]?.trim()) answer(q.id, replies[q.id].trim()); }}>
                <input id={`a-${q.id}`} className="field flex-1" aria-label="উত্তর লিখুন" placeholder="উত্তর লিখুন" value={replies[q.id] ?? ''} onChange={(e) => setReplies({ ...replies, [q.id]: e.target.value })} />
                <button className="btn">উত্তর দিন</button>
              </form>
            ) : <p className="mt-1 text-[15px]">কোম্পানির উত্তর এখনো আসেনি।</p>}
          </li>
        ))}
        {!list.length && <li className="py-4">এখনো কেউ প্রশ্ন করেনি।</li>}
      </ul>
      {role === 'press' && (
        <form className="mt-4 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; ask(t.id, pressOf(MY_PRESS).name, text.trim()); setText(''); toast('প্রশ্ন পাঠানো হয়েছে'); }}>
          <input id="ask" className="field min-w-[220px] flex-1" aria-label="প্রশ্ন লিখুন" placeholder="কাগজ, রঙ বা ডেলিভারি নিয়ে প্রশ্ন" value={text} onChange={(e) => setText(e.target.value)} />
          <button className="btn">প্রশ্ন করুন</button>
        </form>
      )}
    </section>
  );
}

export default function TenderDetail() {
  const { id } = useParams();
  const { tenders, bids: all, role, setRole, shortlist, award } = useStore();
  const t = tenders.find((x) => x.id === id);
  if (!t) return <div className="wrap py-20 text-center"><h1 className="h-page">এই কাজটা পাওয়া যায়নি</h1><Link to="/tenders" className="btn mt-6">সব কাজ দেখুন</Link></div>;

  const bids = all.filter((b) => b.tender === t.id);
  const type = typeOf(t.type);
  const tier = tierFor(t.max);
  const owner = role === 'buyer' && t.buyerId === BUYER.id;
  const specs = [
    ['পরিমাণ', `${bn(t.qty)} ${t.unit}`], ['মাপ', t.size], ['কাগজ', t.paper], ['রঙ', t.colors],
    ['ফিনিশিং', t.finishes.join(', ') || 'লাগবে না'], ['আগে দেখাতে হবে', t.proof], ['ডেলিভারি', t.place],
  ];

  return (
    <>
      <div className={type.bg}>
        <div className="wrap grid items-center gap-6 pt-5 pb-10 md:grid-cols-[7fr_5fr]">
          <div>
            <Link to="/tenders" className="inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline"><ArrowLeft className="size-5" aria-hidden="true" />সব কাজ</Link>
            <h1 className="h-page mt-3">{t.title}</h1>
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[18px]">{t.buyer} {t.verified && <Verified text="যাচাই করা কোম্পানি" />}</p>
            <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-4">
              {[['বাজেট', budgetText(t)], [dateText(t.deadline), t.status === 'awarded' ? 'কাজ দেওয়া হয়েছে' : leftText(t.deadline)], ['দর এসেছে', `${bn(bids.length)}টা`]].map(([l, v]) => (
                <div key={l}><dt className="text-[15px]">{l}</dt><dd className="font-display text-[26px] leading-tight font-extrabold">{v}</dd></div>
              ))}
            </dl>
          </div>
          <JobArt type={t.art ?? t.type} className="mx-auto w-full max-w-[420px]" />
        </div>
      </div>

      <div className="wrap grid gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="order-2 space-y-12 lg:order-1">
          {role === 'press' && <PressSide t={t} tier={tier} bids={bids} />}
          {owner && (
            <section>
              <h2 className="mb-4 text-[28px]">আসা দর</h2>
              <BidTable tender={t} bids={bids} onShortlist={(b) => shortlist(b.id)} onAward={(b) => { award(t.id, b.id); toast(`কাজ পেয়েছে ${pressOf(b.press).name}`); }} />
            </section>
          )}
          {!role && isOpen(t) && (
            <div className="bg-ink p-6 text-white sm:p-8">
              <h2 className="text-[28px]">এই কাজ ধরতে চান?</h2>
              <p className="mt-2 max-w-[52ch]">নমুনা প্রেস হয়ে ঢুকে দেখুন কাজটা মেশিনে মেলে কি না, তারপর দর পাঠান।</p>
              <button className="btn btn-hot mt-4" onClick={() => setRole('press')}>প্রেস হয়ে দর দিন</button>
            </div>
          )}
          <Questions t={t} />
        </div>

        <aside className="order-1 lg:order-2">
          <div className="sheet crop m-[18px] p-6">
            <div className="flex items-center justify-between gap-3"><h2 className="text-[24px]">জব টিকেট</h2><TierTag level={tier} /></div>
            <dl className="mt-4">
              {specs.map(([l, v]) => <div key={l} className="border-t border-line py-2.5"><dt className="text-[14px] text-soft">{l}</dt><dd className="font-semibold">{v}</dd></div>)}
            </dl>
            <p className="border-t border-line pt-3">{t.note}</p>
            <p className="mt-3 text-[14px] text-soft">{t.id}</p>
          </div>
        </aside>
      </div>
    </>
  );
}
