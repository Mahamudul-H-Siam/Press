import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowUpRight, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import BoxSheet from '../components/BoxSheet';
import CalendarParts from '../components/CalendarParts';
import Decide from '../components/Decide';
import FinalCall from '../components/FinalCall';
import FitCheck from '../components/FitCheck';
import MaterialList from '../components/MaterialList';
import TenderPictures from '../components/Pictures';
import SizeSheet from '../components/SizeSheet';
import { BidStatus, Hidden, Receipt, TierTag, Verified, Wait } from '../components/Bits';
import { TIERS, tierFor } from '../data/tiers';
import { UNITS, colorOf, finishOf, kindOf, paperOf, placeOf, proofOf, typeOf } from '../data/options';
import { useLang } from '../i18n/Lang';
import { bidUnit, isOpen, useLoad, useStore } from '../store/Store';
import { SIDES, unitOf } from '../lib/box';
import { num } from '../lib/format';
import { siteOf } from '../lib/link';

const COSTS = [['paper', 'কাগজ', 'Paper'], ['print', 'প্লেট ও ছাপা', 'Plates, print'], ['finish', 'ফিনিশিং', 'Finishing'], ['delivery', 'ডেলিভারি', 'Delivery']];
const EMPTY = { paper: '', print: '', finish: '', delivery: '', days: '', note: '' };

function BidForm({ t, mine }) {
  const { addBid } = useStore();
  const { tx, L, n, rate, lakh } = useLang();
  const [f, setF] = useState(EMPTY);
  const v = Object.fromEntries(COSTS.map(([k]) => [k, num(f[k])]));
  const unit = bidUnit(v);
  const total = unit * t.qty;
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const one = L(UNITS[t.unit].per);
  const where = total > t.max ? tx('বাজেটের উপরে', 'Over the budget') : total < t.min ? tx('বাজেটের নিচে', 'Under the budget') : tx('বাজেটের ভেতরে', 'Within the budget');

  const submit = async (e) => {
    e.preventDefault();
    if (!v.paper || !v.print) return toast(tx('কাগজ আর ছাপার দর লিখুন', 'Enter your paper and printing price'));
    if (!num(f.days)) return toast(tx('কত দিনে দেবেন লিখুন', 'Enter how many days you need'));
    if (await addBid({ tender: t.id, ...v, days: Math.round(num(f.days)), note: f.note })) setF(EMPTY);
  };

  return (
    <form onSubmit={submit} className="rounded-card bg-paper-2 p-5 sm:p-8">
      <h2>{mine ? tx('দর বদলান', 'Change your bid') : tx('আপনার দর দিন', 'Your bid')}</h2>
      <p className="mt-1">{tx(`এক ${one} ছাপতে কত টাকা লাগবে, ভেঙে লিখুন। শেষ দিন পার হওয়ার আগে সাইট এটা কাউকে দেখায় না, কোম্পানিকেও না।`, `Split out what one ${one} costs to print. Until bidding ends the site shows it to nobody, not even the company.`)}</p>
      <div className="mt-6 grid grid-cols-2 items-end gap-4 xl:grid-cols-5">
        {COSTS.map(([k, bn, en]) => (
          <div key={k}><label className="label" htmlFor={`b-${k}`}>{tx(bn, en)} (৳)</label><input id={`b-${k}`} className="field" inputMode="decimal" value={f[k]} onChange={on(k)} placeholder={n(0)} /></div>
        ))}
        <div><label className="label" htmlFor="b-days">{tx('কত দিনে', 'Days needed')}</label><input id="b-days" className="field" inputMode="numeric" value={f.days} onChange={on('days')} placeholder={tx('দিন', 'Days')} /></div>
      </div>
      <label className="label mt-4" htmlFor="b-note">{tx('কোম্পানিকে কিছু বলবেন?', 'A note for the company?')}</label>
      <textarea id="b-note" className="field" rows="2" value={f.note} onChange={on('note')} placeholder={tx('যেমন: স্যাম্পল তিন দিনে দিতে পারব', 'For example: I can send a sample in three days')} />
      <div className="mt-6 flex flex-wrap items-end justify-between gap-5 border-t-2 border-ink pt-5">
        <div aria-live="polite">
          <p>{rate(unit)} × {n(t.qty)} {L(UNITS[t.unit])}</p>
          <p className="display text-3xl">{lakh(total)}</p>
          {unit > 0 && !t.noBudget && <p><span className={`tag ${total > t.max ? 'bg-accent text-accent-ink' : 'bg-accent-2 text-ink'}`}>{where}</span></p>}
        </div>
        <button type="submit" className="btn btn-main">{tx('দর পাঠান', 'Send bid')}</button>
      </div>
    </form>
  );
}

function PressSide({ t, tier, bids }) {
  const { me, myTier } = useStore();
  const { tx, L, rate, lakh, n, days, date } = useLang();
  const mine = bids.find((b) => b.press === me.id);
  return (
    <div className="space-y-8">
      {mine && (
        <div className="fill fill-pink slap flex flex-wrap items-center justify-between gap-3 p-5" role="status">
          <div>
          <p className="text-lg font-bold">{tx(`আপনার দর ${rate(bidUnit(mine))} করে, মোট ${lakh(bidUnit(mine) * t.qty)}, ${n(mine.days)} দিনে।`, `Your bid is ${rate(bidUnit(mine))} each, ${lakh(bidUnit(mine) * t.qty)} in total, in ${days(mine.days)}.`)}</p>
          {mine.receipt && <p className="mt-1"><Receipt b={mine} /></p>}
          {isOpen(t) && <p className="mt-1 text-sm">{tx(`${date(t.deadline)} পার হলে দর খুলবে। তার আগে কোম্পানি শুধু জানে কয়টা দর এসেছে।`, `It opens after ${date(t.deadline)}. Until then the company only knows how many bids came in.`)}</p>}
          </div>
          <BidStatus status={mine.status} />
        </div>
      )}
      {mine && t.final && t.status === 'open' && <FinalCall t={t} mine />}
      {t.called && t.status === 'open' && !t.final && <p className="rounded-card bg-paper-2 p-6 text-lg">{mine ? tx('কোম্পানি কয়েকটা প্রেস বেছে নিয়েছে, আপনারটা এবার তাতে নেই।', 'The company has picked its presses, and yours is not among them this time.') : tx('এই টেন্ডারে দর নেওয়া শেষ। কোম্পানি কয়েকটা প্রেস বেছে নিয়েছে।', 'Bidding is over. The company has picked a few presses.')}</p>}
      {isOpen(t) && <FitCheck t={t} />}
      {!isOpen(t) ? null : me.status !== 'approved' ? (
        <p className="rounded-card bg-paper-2 p-6 text-lg">{tx('যাচাই শেষ হলে এখানেই দর দিতে পারবেন।', 'You can bid here once your press is checked.')} <Link to="/supplier" className="link">{tx('যাচাইয়ের অবস্থা দেখুন', 'See where that stands')}</Link></p>
      ) : tier > myTier ? (
        <div className="fill fill-ink p-6 sm:p-8">
          <h2 className="flex items-center gap-3"><Lock className="size-6 flex-none" aria-hidden="true" />{tx(`এই টেন্ডার ${L(TIERS[tier - 1].name)} ধাপের জন্য`, `This tender is for ${L(TIERS[tier - 1].name)} level`)}</h2>
          <p className="mt-2 max-w-[56ch]">{tx(`আপনার প্রেস এখন ${L(TIERS[myTier - 1].name)} ধাপে। মেশিন আর আগের বড় কাজের কাগজ দিয়ে ধাপ বাড়ানোর আবেদন করতে পারেন।`, `Your press is at ${L(TIERS[myTier - 1].name)} level. Apply to move up with your machine list and records of past large orders.`)}</p>
          <Link to="/supplier?tab=profile" className="btn btn-light mt-5">{tx('ধাপ বাড়ানোর আবেদন', 'Apply to move up')}</Link>
        </div>
      ) : (
        <BidForm t={t} mine={mine} />
      )}
    </div>
  );
}

function Questions({ t }) {
  const { questions, ask, answer, role, runs } = useStore();
  const { tx, L } = useLang();
  const [text, setText] = useState('');
  const [replies, setReplies] = useState({});
  const list = questions.filter((q) => q.tender === t.id);
  const owner = runs(t);
  return (
    <section>
      <h2>{tx('প্রশ্ন ও উত্তর', 'Questions and answers')}</h2>
      <p className="mt-1 text-muted">{tx('সব প্রেস একই উত্তর দেখে, আর কে প্রশ্ন করেছে সেটা কাউকে দেখানো হয় না।', 'Every press sees the same answers, and nobody is told who asked.')}</p>
      <ul className="mt-5 divide-y divide-rule border-y border-rule">
        {list.map((q) => (
          <li key={q.id} className="py-5">
            <p className="text-lg font-bold">{L(q.q)}</p>
            <p className="text-sm text-muted">{q.mine ? tx('আপনার প্রশ্ন', 'Your question') : tx('একটা প্রেস', 'A press')}</p>
            {q.a ? <p className="mt-3 rounded-card bg-paper-2 px-5 py-3">{L(q.a)}</p> : owner ? (
              <form className="mt-3 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (replies[q.id]?.trim()) answer(q.id, replies[q.id].trim()); }}>
                <input id={`a-${q.id}`} className="field min-w-[220px] flex-1" aria-label={tx('উত্তর লিখুন', 'Write an answer')} placeholder={tx('উত্তর লিখুন', 'Write an answer')} value={replies[q.id] ?? ''} onChange={(e) => setReplies({ ...replies, [q.id]: e.target.value })} />
                <button type="submit" className="btn btn-solid">{tx('উত্তর দিন', 'Answer')}</button>
              </form>
            ) : <p className="mt-1 text-sm">{tx('কোম্পানির উত্তর এখনো আসেনি।', 'The company has not answered yet.')}</p>}
          </li>
        ))}
        {!list.length && <li className="py-5">{tx('এখনো কেউ প্রশ্ন করেনি।', 'No questions yet.')}</li>}
      </ul>
      {role === 'press' && isOpen(t) && (
        <form className="mt-5 flex flex-wrap gap-2" onSubmit={async (e) => { e.preventDefault(); if (text.trim() && (await ask(t.id, text.trim()))) setText(''); }}>
          <input id="ask" className="field min-w-[220px] flex-1" aria-label={tx('প্রশ্ন লিখুন', 'Write a question')} placeholder={tx('কাগজ, রঙ বা ডেলিভারি নিয়ে প্রশ্ন', 'Ask about paper, colour or delivery')} value={text} onChange={(e) => setText(e.target.value)} />
          <button type="submit" className="btn">{tx('প্রশ্ন করুন', 'Ask')}</button>
        </form>
      )}
    </section>
  );
}

export default function TenderDetail() {
  const { id } = useParams();
  const { tenders, bids: all, bidsOn, pressOf, role, setRole, runs, seesMoney, load } = useStore();
  const state = useLoad('tender', id);
  const go = useNavigate();
  const from = useLocation().state?.back;
  const { tx, L, n, qty, budget, date, days, lakh, rate, left, list, bidCount } = useLang();
  const t = tenders.find((x) => x.id === id);
  if (!t && (state === 'loading' || state === 'error')) return <div className="wrap py-24"><Wait state={state} retry={() => load('tender', id)} /></div>;
  if (!t) return <div className="wrap py-24"><h1>{tx('এই টেন্ডারটা পাওয়া যায়নি', 'We could not find this tender')}</h1><Link to="/tenders" className="btn btn-solid mt-8">{tx('সব টেন্ডার দেখুন', 'See all tenders')}</Link></div>;

  const bids = all.filter((b) => b.tender === t.id);
  const tier = t.tier ?? tierFor(t.max);
  const owner = runs(t);
  const back = from ?? (owner ? (role === 'admin' ? '/admin?tab=outside' : '/buyer') : '/tenders');
  const winner = owner && bids.find((b) => b.status === 'won');
  const parted = t.parts?.length > 0;
  const specs = [
    [tx('পরিমাণ', 'Quantity'), `${n(t.qty)} ${L(UNITS[t.unit])}`], ...(t.kind ? [[tx('ধরন', 'Kind'), L(kindOf(t.kind))]] : []), ...(t.box ? SIDES.map(([k, name]) => [L(name), `${n(t.box[k])} ${L(unitOf(t.box.unit))}`]) : [[tx('মাপ', 'Size'), L(t.size)]]),
    ...(t.leaves ? [[tx('প্রতিটায় মোট পাতা', 'Sheets in each'), n(t.leaves)]] : []),
    ...(parted ? [] : [[tx('কাগজ', 'Paper'), L(paperOf(t.paper))], [tx('রঙ', 'Colours'), L(colorOf(t.colors))]]),
    [tx('ফিনিশিং', 'Finishing'), list(t.finishes.map(finishOf)) || tx('লাগবে না', 'None')], [tx('আগে দেখাতে হবে', 'Show first'), L(proofOf(t.proof))], [tx('ডেলিভারি', 'Deliver to'), L(placeOf(t.place))],
  ];

  return (
    <div className="app">
      <div className="wrap pt-6">
        <Link to={back} className="link inline-block py-2">{back === '/tenders' ? tx('সব টেন্ডার', 'All tenders') : tx('টেন্ডারের তালিকায় ফিরুন', 'Back to the tender list')}</Link>
        <div className={`fill fill-${typeOf(t.type).fill} mt-3`}>
          <div className="grid gap-10 p-6 sm:p-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:items-center">
            <div className="cq">
              <h1>{L(t.title)}</h1>
              <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-lg">{L(t.buyer)} {t.verified && <Verified />}{t.source && <a href={t.source} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold underline">{tx(`মূল নোটিশ, ${siteOf(t.source)}`, `Original notice, ${siteOf(t.source)}`)}<ArrowUpRight className="size-5" aria-hidden="true" /><span className="sr-only">{tx('নতুন ট্যাবে খোলে', 'opens in a new tab')}</span></a>}</p>
              <p className="figure mt-6" style={{ '--fit': '15cqw' }}>{qty(t.qty)}</p>
              <p className="text-lg">{L(UNITS[t.unit])}</p>
              <dl className="dash mt-6 flex flex-wrap gap-x-12 gap-y-4 pt-5">
                <div><dt className="quiet text-sm">{tx('বাজেট', 'Budget')}</dt><dd className="text-xl font-bold">{seesMoney(t) ? budget(t) : <Hidden />}</dd></div>
                <div><dt className="quiet text-sm">{isOpen(t) ? tx('শেষ দিন', 'Closes') : tx('শেষ হয়েছে', 'Closed')} {date(t.deadline)}</dt><dd className="text-xl font-bold">{t.status === 'awarded' ? tx('কাজ দেওয়া হয়েছে', 'Awarded') : t.called ? tx('বাছাই চলছে', 'Picking a press') : left(t.deadline)}</dd></div>
                <div><dt className="quiet text-sm">{tx('দর এসেছে', 'Bids')}</dt><dd className="text-xl font-bold">{bidCount(bidsOn(t))}</dd></div>
              </dl>
            </div>
            {t.box ? <BoxSheet box={t.box} /> : <SizeSheet size={t.size} />}
          </div>
        </div>
      </div>

      {owner && (
        <section className="wrap pt-12">
          {winner && (
            <div className={`fill fill-${typeOf(t.type).fill === 'pink' ? 'lime' : 'pink'} mb-10 p-5 sm:p-6`}>
              <h2>{tx(`কাজ পেয়েছে ${L(pressOf(winner.press).name)}`, `${L(pressOf(winner.press).name)} won this tender`)}</h2>
              <dl className="mt-4 flex flex-wrap gap-x-12 gap-y-4">
                {[[tx('মোট টাকা', 'Total'), lakh(bidUnit(winner) * t.qty)], [tx('প্রতি পিস', 'Per piece'), rate(bidUnit(winner))], [tx('সময়', 'Time'), days(winner.days)]].map(([k, v]) => <div key={k}><dt className="quiet text-sm">{k}</dt><dd className="display text-2xl">{v}</dd></div>)}
              </dl>
            </div>
          )}
          <h2 className="mb-5">{tx('কোন প্রেস কত রেট দিয়েছে', 'What each press bid')}</h2>
          <Decide t={t} bids={bids} />
        </section>
      )}

      <div className="wrap grid gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16">
        <div className="order-2 space-y-12 lg:order-1">
          {parted && (
            <section>
              <h2>{tx('ক্যালেন্ডারে কী কী থাকবে', 'What the calendar is made of')}</h2>
              <CalendarParts t={t} className="mt-5" />
            </section>
          )}
          <section>
            <h2>{tx('যা যা ম্যাটেরিয়াল লাগবে', 'Materials needed')}</h2>
            <MaterialList t={t} className="mt-5" />
          </section>
          <TenderPictures t={t} />
          {role === 'press' && <PressSide t={t} tier={tier} bids={bids} />}
          {!role && isOpen(t) && (
            <div className="fill fill-ink p-6 sm:p-8">
              <h2>{tx('এই কাজ ধরতে চান?', 'Want this work?')}</h2>
              <p className="mt-2 max-w-[52ch]">{__DEMO__ ? tx('নমুনা প্রেস হয়ে ঢুকে দেখুন টেন্ডারটা মেশিনে মেলে কি না, তারপর দর পাঠান।', 'Enter as the sample press, check the tender against your machines, then send a bid.') : tx('প্রেসের অ্যাকাউন্টে ঢুকলে বাজেট দেখা যায়, আর টেন্ডারটা আপনার মেশিনে মেলে কি না দেখে দর দেওয়া যায়।', 'Log in to your press account to see the budget, check the tender against your machines and bid.')}</p>
              <button type="button" className="btn btn-main mt-6" onClick={() => (__DEMO__ ? setRole('press') : go(`/login?next=/tenders/${t.id}`))}>{tx('প্রেস হয়ে দর দিন', 'Bid as a press')}</button>
            </div>
          )}
          <Questions t={t} />
        </div>

        <aside className="order-1 lg:order-2">
          <div className="flex items-center justify-between gap-3"><h2>{tx('টেন্ডারের বিস্তারিত', 'Tender details')}</h2><TierTag level={tier} /></div>
          <dl className="mt-4 border-b-2 border-ink">
            {specs.map(([l, v]) => <div key={l} className="grid grid-cols-[2fr_3fr] gap-4 border-t border-rule py-3 first:border-t-2 first:border-ink"><dt className="text-muted">{l}</dt><dd className="font-bold">{v}</dd></div>)}
          </dl>
          {t.note && <p className="mt-4">{L(t.note)}</p>}
          <p className="mt-4 text-sm text-muted">{t.id}</p>
        </aside>
      </div>
    </div>
  );
}
