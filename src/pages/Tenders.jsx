import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import TenderCard from '../components/TenderCard';
import { PageHead } from '../components/Bits';
import { JOB_TYPES, PLACES, TIERS, tierFor, typeOf } from '../data/seed';
import { isOpen, useStore } from '../store/Store';
import { bn } from '../lib/format';

const EMPTY = { q: '', type: '', place: '', tier: '', sort: 'deadline' };

export default function Tenders() {
  const { tenders } = useStore();
  const [params] = useSearchParams();
  const [f, setF] = useState({ ...EMPTY, type: params.get('type') ?? '' });
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const q = f.q.trim().toLowerCase();

  const list = tenders
    .filter(isOpen)
    .filter((t) => (!f.type || t.type === f.type) && (!f.place || t.place === f.place) && (!f.tier || tierFor(t.max) === +f.tier))
    .filter((t) => !q || [t.title, t.buyer, t.paper, t.place, typeOf(t.type).label, ...t.finishes].join(' ').toLowerCase().includes(q))
    .sort((a, b) => (f.sort === 'budget' ? b.max - a.max : a.deadline.localeCompare(b.deadline)));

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
      <PageHead title="ছাপার কাজ খুঁজুন">
        <div className="relative mt-2 max-w-[560px]">
          <Search className="absolute top-3.5 left-3 size-5" aria-hidden="true" />
          <input id="f-q" className="field pl-11" value={f.q} onChange={on('q')} aria-label="খুঁজুন" placeholder="কাজ, কোম্পানি বা কাগজের নাম লিখুন" />
        </div>
      </PageHead>
      <div className="wrap py-8 sm:py-10">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {select('type', 'কাজের ধরন', 'সব ধরন', JOB_TYPES.map((j) => [j.id, j.label]))}
          {select('place', 'ডেলিভারির জায়গা', 'সব জেলা', PLACES.map((p) => [p, p]))}
          {select('tier', 'কাজের আকার', 'সব আকার', TIERS.map((t) => [t.level, t.range]))}
          {select('sort', 'আগে দেখান', null, [['deadline', 'যেটার সময় কম'], ['budget', 'যেটার বাজেট বেশি']])}
        </div>
        <p className="mt-7 mb-4 font-semibold" aria-live="polite">{bn(list.length)}টা কাজে দর চলছে</p>
        {list.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{list.map((t) => <TenderCard key={t.id} t={t} />)}</div>
        ) : (
          <div className="sheet p-10 text-center">
            <p className="text-[18px]">এই হিসাবে কোনো কাজ মেলেনি।</p>
            <button className="btn mt-4" onClick={() => setF(EMPTY)}>সব কাজ দেখুন</button>
          </div>
        )}
      </div>
    </>
  );
}
