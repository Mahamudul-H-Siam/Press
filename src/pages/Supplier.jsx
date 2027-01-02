import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import Papers from '../components/Papers';
import FinalCall from '../components/FinalCall';
import TenderCard from '../components/TenderCard';
import { BidStatus, Figures, PageHead, Receipt, Tabs, TierTag, Wait } from '../components/Bits';
import { FINISHES, JOB_TYPES } from '../data/options';
import { TIERS, tierFor } from '../data/tiers';
import { useLang } from '../i18n/Lang';
import { bidUnit, isOpen, useLoad, useStore } from '../store/Store';

// প্রেস কী কী পারে তা নিজে বদলাতে পারে। 'আপনার জন্য কাজ' এটা ধরেই মেলে।
function Skills({ me }) {
  const { saveSkills } = useStore();
  const { tx, L } = useLang();
  const [types, setTypes] = useState(me.types);
  const [finishes, setFinishes] = useState(me.finishes);
  const [machines, setMachines] = useState(me.machines.map(L).join('\n'));
  const pick = (list, set, id) => set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const submit = async (e) => {
    e.preventDefault();
    // মেশিনের লেখা না বদলালে পাঠানো হয় না, নাহলে দুই ভাষার নাম এক ভাষার হয়ে যেত
    const same = machines === me.machines.map(L).join('\n');
    if (await saveSkills({ types, finishes, ...(same ? {} : { machines: machines.split('\n').map((x) => x.trim()).filter(Boolean) }) })) toast(tx('সেভ হয়েছে', 'Saved'));
  };
  const chips = (label, all, list, set) => (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-2">{all.map((x) => <button key={x.id} type="button" className="chip" aria-pressed={list.includes(x.id)} onClick={() => pick(list, set, x.id)}>{L(x)}</button>)}</div>
    </fieldset>
  );
  return (
    <form onSubmit={submit} className="space-y-6 rounded-card bg-paper-2 p-5 sm:p-8 lg:col-span-2">
      <h2>{tx('প্রোফাইল বদলান', 'Edit your profile')}</h2>
      {chips(tx('কী কী ছাপেন', 'What you print'), JOB_TYPES, types, setTypes)}
      {chips(tx('কী কী ফিনিশিং পারেন', 'Finishing you can do'), FINISHES, finishes, setFinishes)}
      <div><label className="label" htmlFor="s-machines">{tx('মেশিন, প্রতি লাইনে একটা', 'Machines, one per line')}</label><textarea id="s-machines" className="field" rows="4" value={machines} onChange={(e) => setMachines(e.target.value)} /></div>
      <button type="submit" className="btn btn-solid">{tx('সেভ করুন', 'Save')}</button>
    </form>
  );
}

function Profile({ me }) {
  const { myTier, requestUpgrade } = useStore();
  const { tx, L, n } = useLang();
  const years = me.since && new Date().getFullYear() - me.since;
  const next = TIERS[Math.min(myTier, 2)];
  const ok = me.status === 'approved';
  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <div>
        <h2>{tx('মেশিন ও ফিনিশিং', 'Machines and finishing')}</h2>
        <ul className="mt-3 divide-y divide-rule border-y border-rule">{me.machines.map((m) => <li key={m.en} className="py-3">{L(m)}</li>)}</ul>
        <p className="mt-4">{years ? tx(`${L(me.place)}। ${n(years)} বছর ধরে চলছে, ${n(me.jobs)}টা কাজ শেষ।`, `${L(me.place)}. Running for ${years} years, ${me.jobs} orders finished.`) : L(me.place)}</p>
      </div>
      <div className="fill fill-ink self-start p-6 sm:p-8">
        <h2>{!ok ? tx('নিবন্ধনের যাচাই', 'Registration check') : myTier === 3 ? tx('আপনি প্রিমিয়াম ধাপে আছেন', 'You are at Premium level') : tx(`${L(next.name)} হতে চান?`, `Want to become a ${L(next.name)}?`)}</h2>
        {myTier === 3 && ok ? <p className="mt-2">{tx('এখন ৫০ লাখের উপরের টেন্ডারেও দর দিতে পারবেন।', 'You can now bid on tenders over ৳50 lakh.')}</p> : (
          <>
            {ok && <p className="mt-2">{L(next.jobs)}{tx('।', '.')}</p>}
            {ok && <p>{tx(`${L(next.who)} এই ধাপ খোলে।`, `It opens ${L(next.who).replace('After', 'after')}.`)}</p>}
            {me.request === 'wait' ? <p className="mt-4 font-bold text-accent-2">{__DEMO__ ? tx('আবেদন যাচাই দলের কাছে আছে। ডেমোতে অ্যাডমিন হয়ে অনুমোদন দিয়ে দেখুন।', 'Your request is with the checking team. Switch the demo to Admin to approve it.') : tx('আবেদন যাচাই দলের কাছে আছে।', 'Your request is with the checking team.')}</p>
              : <button type="button" className="btn btn-light mt-5" onClick={async () => { if (await requestUpgrade()) toast(tx('আবেদন পাঠানো হয়েছে', 'Request sent')); }}>{me.request === 'no' ? tx('আবার আবেদন করুন', 'Apply again') : tx('আবেদন করুন', 'Apply')}</button>}
          </>
        )}
      </div>
      <div className="lg:col-span-2"><Papers me={me} /></div>
      {!__DEMO__ && <Skills me={me} />}
    </div>
  );
}

export default function Supplier() {
  const { me, tenders, bids, myTier, load } = useStore();
  const work = useLoad('work');
  const open = useLoad('open');
  const state = work === 'ready' ? open : work;
  const { tx, L, n, lakh, rate, days, date } = useLang();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'match';
  // যেখানে অফিসে ডেকেছে সেটা সবার আগে, তারপর খোলা কাজ, তারপর নতুনগুলো
  const jobOf = (b) => tenders.find((t) => t.id === b.tender);
  const calls = tenders.filter((t) => t.final && t.status === 'open');
  const rank = (t) => (!t ? 3 : calls.includes(t) ? 0 : isOpen(t) ? 1 : 2);
  const mine = bids.filter((b) => b.press === me.id).map((b) => [b, jobOf(b)])
    .sort(([, x], [, y]) => rank(x) - rank(y) || (y?.deadline ?? '').localeCompare(x?.deadline ?? '')).map(([b]) => b);
  const done = new Set(mine.map((b) => b.tender));
  const match = tenders.filter((t) => isOpen(t) && !done.has(t.id) && me.types.includes(t.type) && (t.tier ?? tierFor(t.max)) <= myTier);

  return (
    <div className="app">
      <PageHead title={L(me.name)} side={<Link to="/tenders" className="btn btn-solid">{tx('সব টেন্ডার দেখুন', 'See all tenders')}</Link>}>
        <span className="flex flex-wrap items-center gap-3">{L(me.place)} <TierTag level={myTier} /></span>
      </PageHead>
      {state !== 'ready' ? <div className="wrap py-10"><Wait state={state} retry={() => { load('work', ''); load('open', ''); }} /></div> : <div className="wrap space-y-10 py-10">
        {me.status !== 'approved' && (
          <p className="rounded-card bg-accent-2 p-5 font-bold">{me.status === 'pending' ? tx('আপনার প্রেসের যাচাই চলছে। শেষ হলেই বাজেট দেখা আর দর দেওয়া যাবে।', 'We are checking your press. You can see budgets and bid as soon as that is done.') : tx('আপনার নিবন্ধন ফেরত এসেছে। প্রোফাইল থেকে আবার আবেদন করতে পারেন।', 'Your registration was sent back. You can apply again from your profile.')}</p>
        )}
        {calls.map((t) => (
          <p key={t.id} className="rounded-card bg-accent-2 p-5">{tx(`“${L(t.title)}” কাজে আপনি বাছাই হয়েছেন। কাগজ নিয়ে অফিসে যেতে হবে ${date(t.final.on)}।`, `You made the final list for “${L(t.title)}”. Bring your papers to the office on ${date(t.final.on)}.`)} <Link className="font-bold underline" to={`/tenders/${t.id}`}>{tx('ঠিকানা দেখুন', 'See the address')}</Link></p>
        ))}
        <Figures items={[
          [tx('আপনার মেশিনে মেলে', 'Tenders that fit your machines'), n(match.length)],
          [tx('দর দিয়েছেন', 'Bids sent'), n(mine.length)],
          [tx('বাছাই তালিকায়', 'Shortlisted'), n(mine.filter((b) => b.status === 'short').length)],
          [tx('টেন্ডার পেয়েছেন', 'Tenders won'), n(mine.filter((b) => b.status === 'won').length)],
        ]} />
        <Tabs value={tab} onChange={(k) => setParams({ tab: k }, { replace: true })} items={[['match', tx('আপনার জন্য টেন্ডার', 'Tenders for you')], ['bids', tx('আমার দর', 'My bids')], ['profile', tx('প্রেসের প্রোফাইল', 'Press profile')]]} />
        {tab === 'match' && (match.length
          ? <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{match.map((t, i) => <TenderCard key={t.id} t={t} i={i} />)}</div>
          : <p className="rounded-card bg-paper-2 p-8">{mine.length ? tx('মেলে এমন সব টেন্ডারে দর দেওয়া হয়ে গেছে। নতুন টেন্ডার এলে এখানে দেখা যাবে।', 'You have bid on every tender that fits. New ones will appear here.') : tx('আপনার প্রোফাইলে মেলে এমন খোলা টেন্ডার এখন নেই। প্রোফাইলে কী কী ছাপেন তা ঠিক আছে কি না দেখুন।', 'No open tender fits your profile right now. Check that your profile lists everything you print.')}</p>)}
        {tab === 'bids' && (
          <ul className="border-t border-rule">
            {mine.map((b) => {
              const t = jobOf(b);
              return t && (
                <li key={b.id} className="grid items-center gap-3 border-b border-rule py-5 sm:grid-cols-[5fr_3fr_auto]">
                  <div><Link to={`/tenders/${t.id}`} className="link text-lg">{L(t.title)}</Link><p className="text-muted">{L(t.buyer)}</p></div>
                  <div><p className="display text-xl">{lakh(bidUnit(b) * t.qty)}</p><p className="text-sm">{tx(`${rate(bidUnit(b))} করে, ${n(b.days)} দিনে`, `${rate(bidUnit(b))} each, in ${days(b.days)}`)}</p>{b.receipt && <p className="text-sm text-muted"><Receipt b={b} /></p>}</div>
                  <div><BidStatus status={b.status} /></div>
                  {t.final && t.status === 'open' && <div className="sm:col-span-3"><FinalCall t={t} mine /></div>}
                </li>
              );
            })}
          </ul>
        )}
        {tab === 'profile' && <Profile me={me} />}
      </div>}
    </div>
  );
}
