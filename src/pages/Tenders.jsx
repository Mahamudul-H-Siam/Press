import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Wait } from '../components/Bits';
import ListingCard from '../components/ListingCard';
import TenderCard from '../components/TenderCard';
import { TIERS, tierFor } from '../data/tiers';
import { JOB_TYPES, PLACES, finishOf, paperOf, placeOf, typeOf } from '../data/options';
import { useLang } from '../i18n/Lang';
import { daysLeft } from '../lib/format';
import { isOpen, useLoad, useStore } from '../store/Store';

// দুই ভাষার লেখাতেই খোঁজা যায়
const words = (t) => [t.title, t.buyer, paperOf(t.paper), placeOf(t.place), typeOf(t.type), ...t.finishes.map(finishOf)]
  .map((x) => (typeof x === 'string' ? x : `${x.bn} ${x.en}`)).join(' ').toLowerCase();

const wordsOut = (l) => [l.title, l.company, l.detail, typeOf(l.type), ...(l.place ? [placeOf(l.place)] : [])].map((x) => `${x.bn} ${x.en}`).join(' ').toLowerCase();
// যে কোম্পানি Press-এ নেই তার নামই তার চিহ্ন
const outId = (l) => `out:${l.company.en}`;

const EMPTY = { at: '', q: '', type: '', company: '', place: '', tier: '', sort: 'deadline' };

export default function Tenders() {
  const { tenders, listings, companies, role, load } = useStore();
  const mine = useLoad('open');
  const out = useLoad('listings');
  const state = [mine, out].find((x) => x !== 'ready') ?? 'ready';
  const { tx, L, n } = useLang();
  const [params, setParams] = useSearchParams();
  const [f, setF] = useState({ ...EMPTY, ...Object.fromEntries(params) });
  // বাছাইগুলো ঠিকানাতেও থাকে, তাই লিংক পাঠালে একই তালিকা খোলে
  const save = (next) => {
    setF(next);
    setParams(Object.entries(next).filter(([k, v]) => k in EMPTY && v !== EMPTY[k]), { replace: true });
  };
  const on = (k) => (e) => save({ ...f, [k]: e.target.value });
  const q = f.q.trim().toLowerCase();

  const own = tenders
    .filter(isOpen)
    .filter((t) => (!f.type || t.type === f.type) && (!f.company || t.buyerId === f.company) && (!f.place || t.place === f.place) && (!f.tier || (t.tier ?? tierFor(t.max)) === +f.tier))
    .filter((t) => !q || words(t).includes(q));
  // বাইরের টেন্ডারের বাজেট জানা নেই, তাই কাজের আকার বাছলে সেগুলো আসে না
  const outside = listings.filter((l) => daysLeft(l.deadline) >= 0 && !f.tier && (!f.type || l.type === f.type) && (!f.company || outId(l) === f.company) && (!f.place || l.place === f.place) && (!q || wordsOut(l).includes(q)));
  const byBudget = f.sort === 'budget' && (role === 'press' || role === 'admin');
  const list = [...(f.at === 'site' ? [] : own), ...(f.at === 'press' ? [] : outside)]
    .sort((a, b) => (byBudget && (b.max ?? 0) - (a.max ?? 0)) || a.deadline.localeCompare(b.deadline));
  const outsiders = [...new Map(listings.map((l) => [outId(l), l.company]))];

  const select = (k, label, all, opts) => (
    <div>
      <label className="label" htmlFor={`f-${k}`}>{label}</label>
      <select id={`f-${k}`} className="field" value={f[k]} onChange={on(k)}>
        {all && <option value="">{all}</option>}
        {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  );

  return (
    <>
      <div className="bg-accent-2">
        <div className="wrap py-12 sm:py-16">
          <h1 className="text-display-s">{tx('ছাপার কাজ খুঁজুন', 'Find print jobs')}</h1>
          <p className="mt-3 max-w-[60ch] text-lg">{tx('Press এ দেওয়া কাজ আর কোম্পানির নিজের ওয়েবসাইটে দেওয়া টেন্ডার, সব এক জায়গায়।', 'Jobs posted on Press and tenders on companies’ own websites, all in one place.')}</p>
          <div className="mt-8 grid grid-cols-2 items-end gap-4 lg:grid-cols-3">
            <div className="col-span-2 lg:col-span-1">
              <label className="label" htmlFor="f-q">{tx('খুঁজুন', 'Search')}</label>
              <div className="relative">
                <Search className="absolute top-3.5 left-4 size-5" aria-hidden="true" />
                <input id="f-q" type="search" className="field" style={{ paddingLeft: 44 }} value={f.q} onChange={on('q')} placeholder={tx('কাজ, কোম্পানি বা কাগজ', 'Job, company or paper')} />
              </div>
            </div>
            {select('type', tx('কাজের ধরন', 'Kind of job'), tx('সব ধরন', 'All kinds'), JOB_TYPES.map((j) => [j.id, L(j)]))}
            {select('company', tx('কোম্পানি', 'Company'), tx('সব কোম্পানি', 'All companies'), [...companies.map((c) => [c.id, L(c.name)]), ...outsiders.map(([id, name]) => [id, L(name)])])}
            {select('place', tx('ডেলিভারির জায়গা', 'Deliver to'), tx('সব জেলা', 'All districts'), PLACES.map((p) => [p.id, L(p)]))}
            {select('tier', tx('কাজের আকার', 'Job size'), tx('সব আকার', 'All sizes'), TIERS.map((t) => [t.level, L(t.range)]))}
            {select('sort', tx('আগে দেখান', 'Show first'), null, [['deadline', tx('যেটার সময় কম', 'Closing soonest')], ...(role === 'press' || role === 'admin' ? [['budget', tx('যেটার বাজেট বেশি', 'Biggest budget')]] : [])])}
          </div>
        </div>
      </div>
      {state !== 'ready' ? <div className="wrap py-10"><Wait state={state} retry={() => { load('open', ''); load('listings', ''); }} /></div> : <div className="wrap py-10">
        <div role="group" aria-label={tx('কোথায় দর দেবেন', 'Where to bid')} className="mb-6 flex flex-wrap gap-2">
          {[['', tx(`সব ${n(own.length + outside.length)}টা`, `All ${own.length + outside.length}`)], ['press', tx(`এখানেই দর ${n(own.length)}টা`, `Bid here ${own.length}`)], ['site', tx(`কোম্পানির সাইটে ${n(outside.length)}টা`, `On company sites ${outside.length}`)]].map(([k, label]) => (
            <button key={k} type="button" className="chip" aria-pressed={f.at === k} onClick={() => save({ ...f, at: k })}>{label}</button>
          ))}
        </div>
        <h2 className="mb-8 text-xl" aria-live="polite">{tx(`${n(list.length)}টা কাজে দর চলছে`, `${list.length} job${list.length === 1 ? '' : 's'} open for bids`)}</h2>
        {list.length ? (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">{list.map((t, i) => (t.url ? <ListingCard key={`out-${t.id}`} l={t} i={i} /> : <TenderCard key={t.id} t={t} i={i} />))}</div>
        ) : (
          <div className="rounded-card bg-paper-2 p-10">
            <p className="text-lg">{tx('এই হিসাবে কোনো কাজ মেলেনি।', 'No jobs match these filters.')}</p>
            <button type="button" className="btn btn-solid mt-4" onClick={() => save(EMPTY)}>{tx('সব কাজ দেখুন', 'See every job')}</button>
          </div>
        )}
      </div>}
    </>
  );
}
