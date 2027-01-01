import { useState } from 'react';
import { pressOf, MY_PRESS } from '../data/seed';
import { bidUnit, useStore } from '../store/Store';
import { bn, lakh, unitTaka } from '../lib/format';
import { BidStatus, TierTag } from './Bits';

const PARTS = [
  ['paper', 'কাগজ', 'var(--color-blue)'],
  ['print', 'ছাপা', 'var(--color-hot)'],
  ['finish', 'ফিনিশিং', 'var(--color-yellow)'],
  ['delivery', 'ডেলিভারি', 'var(--color-ink)'],
];
const SORT = {
  price: ['কম দাম', (a, b) => bidUnit(a) - bidUnit(b)],
  days: ['কম সময়', (a, b) => a.days - b.days],
  similar: ['বেশি অভিজ্ঞতা', (a, b) => b.similar - a.similar],
};

export default function BidTable({ tender, bids, onShortlist, onAward }) {
  const { myTier } = useStore();
  const [sort, setSort] = useState('price');
  if (!bids.length) return <p className="sheet p-8 text-center">এখনো কোনো দর আসেনি। প্রেস দর দিলেই এখানে পাশাপাশি দেখা যাবে।</p>;

  const rows = [...bids].sort(SORT[sort][1]);
  const max = Math.max(...bids.map(bidUnit));
  const low = Math.min(...bids.map(bidUnit));
  const fast = Math.min(...bids.map((b) => b.days));
  const can = onAward && tender.status === 'open';

  return (
    <div className="sheet text-ink">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="কীভাবে সাজাবেন">
          {Object.entries(SORT).map(([k, [label]]) => <button key={k} className="chip" aria-pressed={sort === k} onClick={() => setSort(k)}>{label}</button>)}
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[14px]">
          {PARTS.map(([k, label, c]) => <li key={k} className="flex items-center gap-1.5"><span className="size-3" style={{ background: c }} />{label}</li>)}
        </ul>
      </div>
      <table className="stack w-full text-left">
        <thead className="border-b border-line text-[15px] text-soft">
          <tr>{['প্রেস', 'প্রতি পিস', 'মোট', 'সময়', 'একই রকম কাজ', ''].map((h, i) => <th key={i} className="px-4 py-3 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((b) => {
            const p = pressOf(b.press);
            const unit = bidUnit(b);
            return (
              <tr key={b.id} className={`border-b border-line align-top last:border-0 ${b.status === 'won' ? 'bg-sky' : b.status === 'short' ? 'bg-[#fff6d3]' : ''}`}>
                <td className="px-4 py-4">
                  <div className="text-left">
                    <p className="text-[18px] font-semibold">{p.name}</p>
                    <p className="text-[15px] text-soft">{p.place}, {p.machine}</p>
                    <div className="mt-1 flex flex-wrap gap-2"><TierTag level={p.id === MY_PRESS ? myTier : p.tier} />{b.status !== 'sent' && <BidStatus status={b.status} />}</div>
                  </div>
                </td>
                <td data-l="প্রতি পিস" className="px-4 py-4">
                  <div className="w-[150px]">
                    <p className="font-display text-[22px] leading-tight font-bold">{unitTaka(unit)}</p>
                    <div className="mt-1.5 flex h-2.5" style={{ width: `${(unit / max) * 100}%` }} aria-hidden="true">
                      {PARTS.map(([k, , c]) => <span key={k} style={{ width: `${(b[k] / unit) * 100}%`, background: c }} />)}
                    </div>
                    {unit === low && <p className="mt-1 text-[14px] font-semibold text-hot-dark">সবচেয়ে কম</p>}
                  </div>
                </td>
                <td data-l="মোট" className="px-4 py-4 whitespace-nowrap">{lakh(unit * tender.qty)}</td>
                <td data-l="সময়" className="px-4 py-4 whitespace-nowrap"><div>{bn(b.days)} দিন{b.days === fast && <p className="text-[14px] font-semibold text-hot-dark">সবচেয়ে দ্রুত</p>}</div></td>
                <td data-l="একই রকম কাজ" className="px-4 py-4">{bn(b.similar)}টা</td>
                <td className="px-4 py-4">
                  {can && (
                    <div className="flex flex-wrap justify-end gap-2">
                      <button className="btn btn-sm btn-line" onClick={() => onShortlist(b)}>{b.status === 'short' ? 'তালিকা থেকে সরান' : 'বাছাই করুন'}</button>
                      <button className="btn btn-sm" onClick={() => onAward(b)}>কাজ দিন</button>
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
