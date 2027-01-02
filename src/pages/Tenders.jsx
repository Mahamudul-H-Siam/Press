import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Wait } from '../components/Bits';
import TenderCard from '../components/TenderCard';
import { TIERS, tierFor } from '../data/tiers';
import { JOB_TYPES, PLACES, finishOf, paperOf, placeOf, typeOf } from '../data/options';
import { useLang } from '../i18n/Lang';
import { isOpen, useLoad, useStore } from '../store/Store';

// দুই ভাষার লেখাতেই খোঁজা যায়
const words = (t) => [t.title, t.buyer, paperOf(t.paper), placeOf(t.place), typeOf(t.type), ...t.finishes.map(finishOf)]
  .map((x) => (typeof x === 'string' ? x : `${x.bn} ${x.en}`)).join(' ').toLowerCase();

const EMPTY = { q: '', type: '', company: '', place: '', tier: '', sort: 'deadline' };

export default function Tenders() {
  const { tenders, companies, role, load } = useStore();
  const state = useLoad('open');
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

  const list = tenders
    .filter(isOpen)
    .filter((t) => (!f.type || t.type === f.type) && (!f.company || t.buyerId === f.company) && (!f.place || t.place === f.place) && (!f.tier || (t.tier ?? tierFor(t.max)) === +f.tier))
    .filter((t) => !q || words(t).includes(q))
    .sort((a, b) => (f.sort === 'budget' && (role === 'press' || role === 'admin') ? b.max - a.max : a.deadline.localeCompare(b.deadline)));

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
          <h1 className="text-display-s">{tx('টেন্ডার খুঁজুন', 'Find tenders')}</h1>
          <p className="mt-3 max-w-[60ch] text-lg">{tx('Press এ দেওয়া টেন্ডার আর কোম্পানির নিজের ওয়েবসাইটের টেন্ডার, সব এক জায়গায়। সবগুলোতে এখান থেকেই দর দিন।', 'Tenders posted on Press and on companies’ own websites, all in one place. Bid on any of them from here.')}</p>
          <div className="mt-8 grid grid-cols-2 items-end gap-4 lg:grid-cols-3">
            <div className="col-span-2 lg:col-span-1">
              <label className="label" htmlFor="f-q">{tx('খুঁজুন', 'Search')}</label>
              <div className="relative">
                <Search className="absolute top-3.5 left-4 size-5" aria-hidden="true" />
                <input id="f-q" type="search" className="field" style={{ paddingLeft: 44 }} value={f.q} onChange={on('q')} placeholder={tx('টেন্ডার, কোম্পানি বা কাগজ', 'Tender, company or paper')} />
              </div>
            </div>
            {select('type', tx('ক্যাটাগরি', 'Category'), tx('সব ক্যাটাগরি', 'All categories'), JOB_TYPES.map((j) => [j.id, L(j)]))}
            {select('company', tx('কোম্পানি', 'Company'), tx('সব কোম্পানি', 'All companies'), companies.map((c) => [c.id, L(c.name)]))}
            {select('place', tx('ডেলিভারির জায়গা', 'Deliver to'), tx('সব জেলা', 'All districts'), PLACES.map((p) => [p.id, L(p)]))}
            {select('tier', tx('টেন্ডারের আকার', 'Tender size'), tx('সব আকার', 'All sizes'), TIERS.map((t) => [t.level, L(t.range)]))}
            {select('sort', tx('আগে দেখান', 'Show first'), null, [['deadline', tx('যেটার সময় কম', 'Closing soonest')], ...(role === 'press' || role === 'admin' ? [['budget', tx('যেটার বাজেট বেশি', 'Biggest budget')]] : [])])}
          </div>
        </div>
      </div>
      {state !== 'ready' ? <div className="wrap py-10"><Wait state={state} retry={() => load('open', '')} /></div> : <div className="wrap py-10">
        <h2 className="mb-8 text-xl" aria-live="polite">{tx(`${n(list.length)}টা টেন্ডারে দর চলছে`, `${list.length} tender${list.length === 1 ? '' : 's'} open for bids`)}</h2>
        {list.length ? (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">{list.map((t, i) => <TenderCard key={t.id} t={t} i={i} />)}</div>
        ) : (
          <div className="rounded-card bg-paper-2 p-10">
            <p className="text-lg">{tx('এই হিসাবে কোনো টেন্ডার মেলেনি।', 'No tenders match these filters.')}</p>
            <button type="button" className="btn btn-solid mt-4" onClick={() => save(EMPTY)}>{tx('সব টেন্ডার দেখুন', 'See all tenders')}</button>
          </div>
        )}
      </div>}
    </>
  );
}
