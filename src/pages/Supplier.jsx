import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import TenderCard from '../components/TenderCard';
import { BidStatus, Figures, PageHead, Tabs, TierTag } from '../components/Bits';
import { MY_PRESS, TIERS, pressOf, tierFor } from '../data/seed';
import { bidUnit, isOpen, useStore } from '../store/Store';
import { bn, lakh, unitTaka } from '../lib/format';

function Profile({ me }) {
  const { myTier, queue, requestUpgrade } = useStore();
  const req = queue.find((q) => q.id === 'upgrade');
  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <div>
        <h2 className="text-[28px]">মেশিন ও ফিনিশিং</h2>
        <ul className="mt-3 divide-y divide-line border-y border-line">{me.machines.map((m) => <li key={m} className="py-3">{m}</li>)}</ul>
        <p className="mt-4">{me.place}। {bn(new Date().getFullYear() - me.since)} বছর ধরে চলছে, {bn(me.jobs)}টা কাজ শেষ।</p>
      </div>
      <div className="self-start bg-ink p-6 text-white sm:p-8">
        <h2 className="text-[28px]">{myTier === 3 ? 'আপনি প্রিমিয়াম ধাপে আছেন' : 'প্রিমিয়াম ধাপে যেতে চান?'}</h2>
        {myTier === 3 ? <p className="mt-2">এখন ৫০ লাখের উপরের কাজেও দর দিতে পারবেন।</p> : (
          <>
            <p className="mt-2">{TIERS[2].jobs}। {TIERS[2].who} এই ধাপ খোলে।</p>
            {req?.status === 'wait' ? <p className="mt-4 font-semibold text-yellow">আবেদন যাচাই দলের কাছে আছে। ডেমোতে অ্যাডমিন হয়ে অনুমোদন দিয়ে দেখুন।</p>
              : <button className="btn btn-hot mt-5" onClick={() => { requestUpgrade(); toast('আবেদন পাঠানো হয়েছে'); }}>{req?.status === 'no' ? 'আবার আবেদন করুন' : 'আবেদন করুন'}</button>}
          </>
        )}
      </div>
    </div>
  );
}

export default function Supplier() {
  const { tenders, bids, myTier } = useStore();
  const [params] = useSearchParams();
  const [tab, setTab] = useState(params.get('tab') ?? 'match');
  const me = pressOf(MY_PRESS);
  const mine = bids.filter((b) => b.press === MY_PRESS);
  const done = new Set(mine.map((b) => b.tender));
  const match = tenders.filter((t) => isOpen(t) && !done.has(t.id) && me.types.includes(t.type) && tierFor(t.max) <= myTier);

  return (
    <>
      <PageHead title={me.name} side={<Link to="/tenders" className="btn">সব কাজ দেখুন</Link>}>
        <span className="flex flex-wrap items-center gap-3">{me.place} <TierTag level={myTier} /></span>
      </PageHead>
      <div className="wrap space-y-10 py-10">
        <Figures items={[
          ['আপনার মেশিনে মেলে', bn(match.length)],
          ['দর দিয়েছেন', bn(mine.length)],
          ['বাছাই তালিকায়', bn(mine.filter((b) => b.status === 'short').length)],
          ['কাজ পেয়েছেন', bn(mine.filter((b) => b.status === 'won').length)],
        ]} />
        <Tabs value={tab} onChange={setTab} items={[['match', 'আপনার জন্য কাজ'], ['bids', 'আমার দর'], ['profile', 'প্রেসের প্রোফাইল']]} />
        {tab === 'match' && (match.length
          ? <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{match.map((t) => <TenderCard key={t.id} t={t} />)}</div>
          : <p className="sheet p-8 text-center">মেলে এমন সব কাজে দর দেওয়া হয়ে গেছে। নতুন কাজ এলে এখানে দেখা যাবে।</p>)}
        {tab === 'bids' && (
          <ul className="sheet divide-y divide-line">
            {mine.map((b) => {
              const t = tenders.find((x) => x.id === b.tender);
              return t && (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 p-5">
                  <div><Link to={`/tenders/${t.id}`} className="font-display text-[21px] font-bold underline-offset-4 hover:underline">{t.title}</Link><p className="text-soft">{t.buyer}, {unitTaka(bidUnit(b))} করে, {bn(b.days)} দিনে</p></div>
                  <div className="flex items-center gap-4"><span className="font-display text-[24px] font-extrabold">{lakh(bidUnit(b) * t.qty)}</span><BidStatus status={b.status} /></div>
                </li>
              );
            })}
          </ul>
        )}
        {tab === 'profile' && <Profile me={me} />}
      </div>
    </>
  );
}
