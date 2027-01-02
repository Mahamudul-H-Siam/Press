import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import TenderCard from '../components/TenderCard';
import { BidStatus, Figures, PageHead, Tabs, TierTag } from '../components/Bits';
import { MY_PRESS, TIERS, pressOf, tierFor } from '../data/presses';
import { useLang } from '../i18n/Lang';
import { bidUnit, isOpen, useStore } from '../store/Store';

function Profile({ me }) {
  const { myTier, queue, requestUpgrade } = useStore();
  const { tx, L, n } = useLang();
  const req = queue.find((q) => q.id === 'upgrade');
  const years = new Date().getFullYear() - me.since;
  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <div>
        <h2>{tx('মেশিন ও ফিনিশিং', 'Machines and finishing')}</h2>
        <ul className="mt-3 divide-y divide-rule border-y border-rule">{me.machines.map((m) => <li key={m.en} className="py-3">{L(m)}</li>)}</ul>
        <p className="mt-4">{tx(`${L(me.place)}। ${n(years)} বছর ধরে চলছে, ${n(me.jobs)}টা কাজ শেষ।`, `${L(me.place)}. Running for ${years} years, ${me.jobs} jobs finished.`)}</p>
      </div>
      <div className="fill fill-ink self-start p-6 sm:p-8">
        <h2>{myTier === 3 ? tx('আপনি প্রিমিয়াম ধাপে আছেন', 'You are at Premium level') : tx('প্রিমিয়াম ধাপে যেতে চান?', 'Want to move up to Premium?')}</h2>
        {myTier === 3 ? <p className="mt-2">{tx('এখন ৫০ লাখের উপরের কাজেও দর দিতে পারবেন।', 'You can now bid on jobs over ৳50 lakh.')}</p> : (
          <>
            <p className="mt-2">{L(TIERS[2].jobs)}{tx('।', '.')}</p>
            <p>{tx(`${L(TIERS[2].who)} এই ধাপ খোলে।`, `It opens ${L(TIERS[2].who).replace('After', 'after')}.`)}</p>
            {req?.status === 'wait' ? <p className="mt-4 font-bold text-accent-2">{tx('আবেদন যাচাই দলের কাছে আছে। ডেমোতে অ্যাডমিন হয়ে অনুমোদন দিয়ে দেখুন।', 'Your request is with the checking team. Switch the demo to Admin to approve it.')}</p>
              : <button type="button" className="btn btn-light mt-5" onClick={() => { requestUpgrade(); toast(tx('আবেদন পাঠানো হয়েছে', 'Request sent')); }}>{req?.status === 'no' ? tx('আবার আবেদন করুন', 'Apply again') : tx('আবেদন করুন', 'Apply')}</button>}
          </>
        )}
      </div>
    </div>
  );
}

export default function Supplier() {
  const { tenders, bids, myTier } = useStore();
  const { tx, L, n, lakh, rate, days } = useLang();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'match';
  const me = pressOf(MY_PRESS);
  const mine = bids.filter((b) => b.press === MY_PRESS);
  const done = new Set(mine.map((b) => b.tender));
  const match = tenders.filter((t) => isOpen(t) && !done.has(t.id) && me.types.includes(t.type) && tierFor(t.max) <= myTier);

  return (
    <div className="app">
      <PageHead title={L(me.name)} side={<Link to="/tenders" className="btn btn-solid">{tx('সব কাজ দেখুন', 'See every job')}</Link>}>
        <span className="flex flex-wrap items-center gap-3">{L(me.place)} <TierTag level={myTier} /></span>
      </PageHead>
      <div className="wrap space-y-10 py-10">
        <Figures items={[
          [tx('আপনার মেশিনে মেলে', 'Jobs that fit your machines'), n(match.length)],
          [tx('দর দিয়েছেন', 'Bids sent'), n(mine.length)],
          [tx('বাছাই তালিকায়', 'Shortlisted'), n(mine.filter((b) => b.status === 'short').length)],
          [tx('কাজ পেয়েছেন', 'Jobs won'), n(mine.filter((b) => b.status === 'won').length)],
        ]} />
        <Tabs value={tab} onChange={(k) => setParams({ tab: k }, { replace: true })} items={[['match', tx('আপনার জন্য কাজ', 'Jobs for you')], ['bids', tx('আমার দর', 'My bids')], ['profile', tx('প্রেসের প্রোফাইল', 'Press profile')]]} />
        {tab === 'match' && (match.length
          ? <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{match.map((t, i) => <TenderCard key={t.id} t={t} i={i} />)}</div>
          : <p className="rounded-card bg-paper-2 p-8">{tx('মেলে এমন সব কাজে দর দেওয়া হয়ে গেছে। নতুন কাজ এলে এখানে দেখা যাবে।', 'You have bid on every job that fits. New ones will appear here.')}</p>)}
        {tab === 'bids' && (
          <ul className="border-t border-rule">
            {mine.map((b) => {
              const t = tenders.find((x) => x.id === b.tender);
              return t && (
                <li key={b.id} className="grid items-center gap-3 border-b border-rule py-5 sm:grid-cols-[5fr_3fr_auto]">
                  <div><Link to={`/tenders/${t.id}`} className="link text-lg">{L(t.title)}</Link><p className="text-muted">{L(t.buyer)}</p></div>
                  <div><p className="display text-xl">{lakh(bidUnit(b) * t.qty)}</p><p className="text-sm">{tx(`${rate(bidUnit(b))} করে, ${n(b.days)} দিনে`, `${rate(bidUnit(b))} each, in ${days(b.days)}`)}</p></div>
                  <div><BidStatus status={b.status} /></div>
                </li>
              );
            })}
          </ul>
        )}
        {tab === 'profile' && <Profile me={me} />}
      </div>
    </div>
  );
}
