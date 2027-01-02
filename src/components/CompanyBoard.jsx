import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { JOB_TYPES, UNITS, placeOf } from '../data/options';
import { useLang } from '../i18n/Lang';
import { isOpen, bidUnit, useStore } from '../store/Store';
import { materialsOf, totalMaterials } from '../lib/materials';
import { Hidden } from './Bits';
import MaterialList, { useAmount } from './MaterialList';

// কোম্পানির ট্যাব। যেটা চাপা আছে সেটা গোলাপি স্টিকার হয়ে উঠে আসে।
export function CompanyTabs({ value, onChange, className = '' }) {
  const { companies } = useStore();
  const { tx, L } = useLang();
  return (
    <div role="group" aria-label={tx('কোম্পানি বাছুন', 'Pick a company')} className={`flex flex-wrap gap-3 max-sm:-mx-4 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:px-4 max-sm:pb-4 ${className}`}>
      {companies.map((c) => (
        <button key={c.id} type="button" aria-pressed={value === c.id} onClick={() => onChange(c.id)}
          className={`fill lift flex-none px-4 py-2 text-left ${value === c.id ? 'fill-pink tilt' : 'fill-white'}`} style={{ '--tilt': value === c.id ? '-1.5deg' : '0deg' }}>
          <span className="block font-bold whitespace-nowrap">{L(c.name)}</span>
          <span className="quiet block text-sm">{L(c.does) || L(placeOf(c.place))}</span>
        </button>
      ))}
    </div>
  );
}

// প্রতি সারি একটা টেন্ডার। বন্ধ অবস্থাতেও ম্যাটেরিয়ালের নাম দেখা যায়, খুললে পরিমাণসহ।
export function TenderRows({ tenders, open = false }) {
  const { bids, seesMoney, ownsRates } = useStore();
  const { tx, L, n, rate, budget, left, date, list } = useLang();
  return (
    <ul className="space-y-3">
      {tenders.map((t) => {
        const won = ownsRates(t) && bids.find((b) => b.tender === t.id && b.status === 'won');
        const names = [...new Set(materialsOf(t).map((r) => L(r.name)))];
        return (
          <li key={t.id}>
            <details open={open} className="group rounded-card border-2 border-ink bg-white">
              <summary className="grid list-none items-center gap-x-6 gap-y-2 p-4 md:grid-cols-[minmax(0,5fr)_minmax(0,3fr)_auto] [&::-webkit-details-marker]:hidden">
                <span>
                  <span className="block text-lg font-bold">{L(t.title)}</span>
                  <span className="block text-sm text-muted">{list(names)}</span>
                </span>
                <span>
                  <span className="block font-bold">{n(t.qty)} {L(UNITS[t.unit])}</span>
                  <span className="block text-sm text-muted">{isOpen(t) ? left(t.deadline) : t.called && t.status === 'open' ? tx('বাছাই চলছে', 'Picking a press') : tx(`শেষ ${date(t.deadline)}`, `Closed ${date(t.deadline)}`)}</span>
                </span>
                <span className="flex items-center justify-between gap-4 md:min-w-[190px]">
                  {!seesMoney(t) ? <Hidden /> : (
                    <span>
                      <span className="block font-bold">{won ? rate(bidUnit(won)) : budget(t)}</span>
                      {(won || !t.noBudget) && <span className="block text-sm text-muted">{won ? tx('রেট, প্রতি পিস', 'rate per piece') : tx('বাজেট', 'budget')}</span>}
                    </span>
                  )}
                  <ChevronDown className="size-5 flex-none transition-transform group-open:rotate-180" aria-hidden="true" />
                </span>
              </summary>
              <div className="px-4 pb-5">
                <MaterialList t={t} />
                <Link to={`/tenders/${t.id}`} className="link mt-3 inline-block py-2">{tx('পুরো কাজটা দেখুন', 'See the full job')}</Link>
              </div>
            </details>
          </li>
        );
      })}
    </ul>
  );
}

function Totals({ tenders }) {
  const { tx, L, n } = useLang();
  const amount = useAmount();
  const rows = totalMaterials(tenders);
  return (
    <div className="fill fill-lime p-5 sm:p-6">
      <h2>{tx('মোট কত ম্যাটেরিয়াল', 'Materials in total')}</h2>
      <p className="mt-1">{tx(`${n(tenders.length)}টা টেন্ডার মিলিয়ে`, `Across ${tenders.length} tender${tenders.length === 1 ? '' : 's'}`)}</p>
      <dl className="mt-4">
        {rows.map((r) => (
          <div key={r.key} className="dash py-2.5">
            <dt className="text-sm">{L(r.name)}, {L(r.spec)}</dt>
            <dd className="font-bold">{amount(r)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

// খোলা কাজ আগে, যেটার সময় কম সেটা সবার উপরে। তারপর শেষ হওয়া কাজ, নতুনটা আগে।
const order = (a, b) => isOpen(b) - isOpen(a) || (isOpen(a) ? a.deadline.localeCompare(b.deadline) : b.deadline.localeCompare(a.deadline));

// এক কোম্পানির সব টেন্ডার, ছাপার ধরন অনুযায়ী ভাগ করা
export default function CompanyBoard({ company }) {
  const { tenders } = useStore();
  const { tx, L, n } = useLang();
  const [show, setShow] = useState('all');
  const [all, setAll] = useState(false);
  const own = tenders.filter((t) => t.buyerId === company);
  const live = own.filter(isOpen);
  const list = show === 'all' ? own : show === 'open' ? live : own.filter((t) => !isOpen(t));
  const groups = JOB_TYPES.map((j) => [j, list.filter((t) => t.type === j.id).sort(order)]).filter(([, xs]) => xs.length);
  const chip = (k, label) => <button type="button" className="chip" aria-pressed={show === k} onClick={() => setShow(k)}>{label}</button>;

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          {chip('all', tx(`সব ${n(own.length)}টা`, `All ${own.length}`))}
          {chip('open', tx(`দর চলছে ${n(live.length)}টা`, `Open ${live.length}`))}
          {chip('done', tx(`শেষ ${n(own.length - live.length)}টা`, `Finished ${own.length - live.length}`))}
          <button type="button" className="link ml-auto min-h-11" aria-pressed={all} onClick={() => setAll(!all)}>{all ? tx('সব গুটিয়ে নিন', 'Close all') : tx('সব ম্যাটেরিয়াল খুলুন', 'Open all materials')}</button>
        </div>
        {groups.map(([j, xs]) => (
          <section key={j.id} className="mt-8">
            <h3 className="mb-3">{L(j)} <span className="text-muted">{n(xs.length)}</span></h3>
            <TenderRows key={String(all)} tenders={xs} open={all} />
          </section>
        ))}
        {!groups.length && <p className="mt-8 rounded-card bg-paper-2 p-8">{tx('এখানে এখন কোনো টেন্ডার নেই।', 'No tenders here right now.')}</p>}
      </div>
      {list.length > 0 && <Totals tenders={list} />}
    </div>
  );
}
