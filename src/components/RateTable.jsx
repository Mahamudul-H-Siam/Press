import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../i18n/Lang';
import { bidUnit, isOpen, useStore } from '../store/Store';
import { toISO } from '../lib/format';

// কোম্পানির নিজের অ্যাকাউন্টে: কোন মাসে কোন টেন্ডারে কত রেট, আর একই জিনিসের আগের বারের সাথে তুলনা
export default function RateTable({ tenders }) {
  const { bids, bidsOn } = useStore();
  const { tx, L, n, rate, lakh, month } = useLang();
  const now = toISO(new Date()).slice(0, 7);
  const months = [...new Set([now, ...tenders.map((t) => t.deadline.slice(0, 7)).filter((m) => m <= now).sort().reverse()])].slice(0, 6);
  const [at, setAt] = useState(now);

  const given = (t) => bids.find((b) => b.tender === t.id && b.status === 'won');
  const before = (t) => t.item && tenders
    .filter((x) => x.item === t.item && x.deadline < t.deadline && given(x))
    .sort((a, b) => b.deadline.localeCompare(a.deadline))[0];
  const rows = tenders.filter((t) => t.deadline.startsWith(at)).sort((a, b) => b.deadline.localeCompare(a.deadline));
  const H = { bids: tx('দর', 'Bids'), low: tx('সবচেয়ে কম', 'Lowest'), high: tx('সবচেয়ে বেশি', 'Highest'), won: tx('যে রেটে দেওয়া', 'Winning rate'), total: tx('মোট', 'Total'), last: tx('আগের বার', 'Last time') };

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label={tx('মাস বাছুন', 'Pick a month')}>
        {months.map((m) => <button key={m} type="button" className="chip" aria-pressed={at === m} onClick={() => setAt(m)}>{m === now ? tx(`এই মাস, ${month(m)}`, `This month, ${month(m)}`) : month(m)}</button>)}
      </div>
      {rows.length ? (
        <div className="mt-6 overflow-hidden rounded-card bg-white">
          <table className="stack w-full text-left">
            <thead className="text-sm text-muted"><tr>{[tx('টেন্ডার', 'Tender'), ...Object.values(H)].map((h) => <th key={h} className="px-4 py-3 font-bold whitespace-nowrap">{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((t) => {
                const units = bids.filter((b) => b.tender === t.id).map(bidUnit);
                const won = given(t);
                const old = before(t);
                const low = units.length ? Math.min(...units) : 0;
                const mine = won ? bidUnit(won) : low;
                const was = old ? bidUnit(given(old)) : 0;
                const diff = was && mine ? Math.round(((mine - was) / was) * 100) : 0;
                return (
                  <tr key={t.id} className="border-t border-rule align-top">
                    <td className="px-4 py-4"><div className="text-left"><Link to={`/tenders/${t.id}`} className="link">{L(t.title)}</Link></div></td>
                    <td data-l={H.bids} className="px-4 py-4">{n(bidsOn(t))}</td>
                    <td data-l={H.low} className="px-4 py-4">{units.length ? rate(low) : '-'}</td>
                    <td data-l={H.high} className="px-4 py-4">{units.length ? rate(Math.max(...units)) : '-'}</td>
                    <td data-l={H.won} className="px-4 py-4">{won ? <span className="display text-xl">{rate(mine)}</span> : isOpen(t) ? tx('দর চলছে', 'Still open') : tx('দেওয়া হয়নি', 'Not awarded yet')}</td>
                    <td data-l={H.total} className="px-4 py-4 font-bold whitespace-nowrap">{mine ? lakh(mine * t.qty) : '-'}</td>
                    <td data-l={H.last} className="px-4 py-4"><div>{was ? <>{rate(was)}{mine > 0 && <span className="block text-sm font-bold">{diff > 0 ? tx(`এবার ${n(diff)}% বেশি`, `${diff}% higher now`) : diff < 0 ? tx(`এবার ${n(-diff)}% কম`, `${-diff}% lower now`) : tx('একই', 'The same')}</span>}</> : tx('প্রথমবার', 'First time')}</div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : <p className="mt-6 rounded-card bg-paper-2 p-8">{tx('এই মাসে কোনো টেন্ডার নেই।', 'No tenders in this month.')}</p>}
      <p className="mt-3 text-sm text-muted">{tx('রেট প্রতি পিসের। টেন্ডার কাউকে দেওয়া না হলে মোট আর তুলনা সবচেয়ে কম দর ধরে।', 'Rates are per piece. Until a tender is awarded, the total and comparison use the lowest bid.')}</p>
    </div>
  );
}
