import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../i18n/Lang';
import { bidUnit, useStore } from '../store/Store';
import { BidStatus, Receipt, StandardTag, TierTag } from './Bits';

const PARTS = [
  ['paper', ['কাগজ', 'Paper'], 'bg-ink'],
  ['print', ['ছাপা', 'Printing'], 'bg-accent'],
  ['finish', ['ফিনিশিং', 'Finishing'], 'bg-accent-2'],
  ['delivery', ['ডেলিভারি', 'Delivery'], 'bg-muted'],
];
const SORT = {
  price: [['কম দাম', 'Lowest price'], (a, b) => bidUnit(a) - bidUnit(b)],
  days: [['কম সময়', 'Fastest'], (a, b) => a.days - b.days],
  similar: [['বেশি অভিজ্ঞতা', 'Most experience'], (a, b) => b.similar - a.similar],
};
const FIRST = 10;
const ROW = { won: 'bg-paper-2', short: 'bg-paper-2' };

export default function BidTable({ tender, bids, onShortlist, onAward }) {
  const { me, pressOf } = useStore();
  const { tx, L, lakh, rate, days, n } = useLang();
  const [sort, setSort] = useState('price');
  const [all, setAll] = useState(false);
  if (!bids.length) return <p className="rounded-card bg-paper-2 p-8">{tx('এই টেন্ডারে কোনো দর আসেনি।', 'No bids came in for this tender.')}</p>;

  const sorted = [...bids].sort(SORT[sort][1]);
  // দর অনেক হলে আগে দশটা, তবে বাছাই করা কেউ যেন লুকিয়ে না থাকে
  const rows = all || bids.length <= FIRST + 2 ? sorted : sorted.filter((b, i) => i < FIRST || b.status === 'short' || b.status === 'won');
  const max = Math.max(...bids.map(bidUnit));
  const low = Math.min(...bids.map(bidUnit));
  const fast = Math.min(...bids.map((b) => b.days));
  const can = onAward && tender.status === 'open';
  const H = { unit: tx('প্রতি পিস', 'Per piece'), total: tx('মোট', 'Total'), time: tx('সময়', 'Time'), similar: tx('একই রকম কাজ', 'Similar work') };

  return (
    <div className="overflow-hidden rounded-card bg-white text-ink">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-ink p-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label={tx('কীভাবে সাজাবেন', 'Sort bids by')}>
          {Object.entries(SORT).map(([k, [label]]) => <button key={k} type="button" className="chip" aria-pressed={sort === k} onClick={() => setSort(k)}>{tx(...label)}</button>)}
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {PARTS.map(([k, label, c]) => <li key={k} className="flex items-center gap-2"><span className={`size-3.5 rounded-sm ${c}`} aria-hidden="true" />{tx(...label)}</li>)}
        </ul>
      </div>
      <table className="stack w-full text-left">
        <thead className="text-sm text-muted">
          <tr>{[tx('প্রেস', 'Press'), H.unit, H.total, H.time, H.similar].map((h) => <th key={h} className="px-4 py-3 font-bold whitespace-nowrap">{h}</th>)}{can && <th><span className="sr-only">{tx('সিদ্ধান্ত', 'Decision')}</span></th>}</tr>
        </thead>
        <tbody>
          {rows.map((b) => {
            const p = pressOf(b.press);
            const unit = bidUnit(b);
            return (
              <tr key={b.id} className={`border-t border-rule align-top ${ROW[b.status] ?? ''}`}>
                <td className="px-4 py-4">
                  <div className="text-left">
                    <p><Link to={`/presses/${b.press}`} className="link text-lg">{L(p.name)}</Link></p>
                    <p className="text-sm">{L(p.place)}</p>
                    <p className="text-sm">{L(p.machine)}</p>
                    {p.facts?.big && <p className="text-sm">{tx(`আগের সবচেয়ে বড় কাজ ${lakh(p.facts.big)}`, `Largest past job ${lakh(p.facts.big)}`)}</p>}
                    {b.note && <p className="mt-1 max-w-[40ch] text-sm italic">{b.note}</p>}
                    {b.receipt && <p className="mt-1 text-sm text-muted"><Receipt b={b} /></p>}
                    <div className="mt-2 flex flex-wrap gap-2"><TierTag level={p.id === me?.id ? me.tier : p.tier} /><StandardTag facts={p.facts} />{b.status !== 'sent' && <BidStatus status={b.status} />}</div>
                  </div>
                </td>
                <td data-l={H.unit} className="px-4 py-4">
                  <div className="w-[150px]">
                    <p className="display text-xl">{rate(unit)}</p>
                    <div className="mt-2 flex h-3 overflow-hidden rounded-sm" style={{ width: `${(unit / max) * 100}%` }} aria-hidden="true">
                      {PARTS.map(([k, , c]) => <span key={k} className={c} style={{ width: `${(b[k] / unit) * 100}%` }} />)}
                    </div>
                    {unit === low && <p className="mt-1 text-sm font-bold">{tx('সবচেয়ে কম', 'Lowest')}</p>}
                  </div>
                </td>
                <td data-l={H.total} className="px-4 py-4 font-bold whitespace-nowrap">{lakh(unit * tender.qty)}</td>
                <td data-l={H.time} className="px-4 py-4 whitespace-nowrap"><div>{days(b.days)}{b.days === fast && <p className="text-sm font-bold">{tx('সবচেয়ে দ্রুত', 'Fastest')}</p>}</div></td>
                <td data-l={H.similar} className="px-4 py-4">{tx(`${n(b.similar)}টা`, n(b.similar))}</td>
                {can && (
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap justify-end gap-2">
                      {!tender.called && <button type="button" className="btn btn-sm" onClick={() => onShortlist(b)}>{b.status === 'short' ? tx('তালিকা থেকে সরান', 'Remove from shortlist') : tx('বাছাই করুন', 'Shortlist')}</button>}
                      {(!tender.called || b.status === 'short') && <button type="button" className="btn btn-sm btn-solid" onClick={() => onAward(b)}>{tx('কাজ দিন', 'Award tender')}</button>}
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      {rows.length < bids.length && <div className="border-t border-rule p-4"><button type="button" className="btn btn-sm" onClick={() => setAll(true)}>{tx(`সব ${n(bids.length)}টা দর দেখুন`, `Show all ${bids.length} bids`)}</button></div>}
    </div>
  );
}
