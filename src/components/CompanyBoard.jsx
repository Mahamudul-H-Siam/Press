import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Mail, MailOpen } from 'lucide-react';
import { JOB_TYPES, placeOf, typeOf } from '../data/options';
import { useLang } from '../i18n/Lang';
import { isOpen, useStore } from '../store/Store';
import { totalMaterials } from '../lib/materials';
import { useAmount } from './MaterialList';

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

// ইমেইলের তালিকার মতো: বাইরে শুধু সাবজেক্ট আর সময়। দর, টাকা আর বাকি সব ভেতরে।
export function SubjectRows({ tenders, back }) {
  const { L, left, date } = useLang();
  return (
    <ul className="divide-y divide-rule border-y border-rule">
      {tenders.map((t) => {
        const Icon = t.status === 'awarded' ? MailOpen : Mail;
        return (
          <li key={t.id}>
            <Link to={`/tenders/${t.id}`} state={back && { back }} className="flex min-h-14 items-center gap-4 px-2 py-3 hover:bg-paper-2 sm:px-3">
              <Icon className="size-5 flex-none" aria-hidden="true" />
              <span className="min-w-0 flex-1 sm:flex sm:flex-wrap sm:items-baseline sm:gap-x-3">
                <span className="block text-md font-bold">{L(typeOf(t.type).subject)}</span>
                <span className="block text-muted">{L(t.title)}</span>
              </span>
              <span className="flex-none text-sm">{isOpen(t) ? left(t.deadline) : date(t.deadline)}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

// কয়েকটা টেন্ডার মিলিয়ে কোন ম্যাটেরিয়াল মোট কত
export function Totals({ tenders }) {
  const { tx, L, n } = useLang();
  const amount = useAmount();
  const rows = totalMaterials(tenders);
  return (
    <div className="fill fill-lime p-5 sm:p-6">
      <h2>{tx('মোট কত ম্যাটেরিয়াল', 'Materials in total')}</h2>
      <p className="mt-1">{tx(`${n(tenders.length)}টা টেন্ডার মিলিয়ে`, `Across ${tenders.length} tender${tenders.length === 1 ? '' : 's'}`)}</p>
      <dl className="mt-4 gap-x-10 md:columns-2">
        {rows.map((r) => (
          <div key={r.key} className="dash break-inside-avoid py-2.5">
            <dt className="text-sm">{L(r.name)}, {L(r.spec)}</dt>
            <dd className="font-bold">{amount(r)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const soon = (a, b) => a.deadline.localeCompare(b.deadline);
const recent = (a, b) => b.deadline.localeCompare(a.deadline);

// এক কোম্পানির ইনবক্স: বাঁয়ে ক্যাটাগরির মেনু, ডানে টেন্ডারের সাবজেক্ট।
// ক্যাটাগরি ঠিকানায় থাকে, তাই টেন্ডার দেখে ফিরলে একই জায়গায় ফেরে।
export default function CompanyBoard({ company, totals = false }) {
  const { tenders, runs, bidsOn } = useStore();
  const { tx, L, n } = useLang();
  const { pathname, search } = useLocation();
  const [params, setParams] = useSearchParams();
  const cat = JOB_TYPES.find((j) => j.id === params.get('cat'));
  const own = tenders.filter((t) => t.buyerId === company);
  const list = cat ? own.filter((t) => t.type === cat.id) : own;
  const pick = (id) => {
    const next = new URLSearchParams(params);
    if (id) next.set('cat', id);
    else next.delete('cat');
    setParams(next, { replace: true });
  };
  // দর খুলেছে কিন্তু কাজ দেওয়া হয়নি: যার টেন্ডার শুধু তাকেই আলাদা করে দেখায়
  const waits = (t) => t.status === 'open' && !isOpen(t) && runs(t) && bidsOn(t) > 0;
  const parts = [
    [tx('আপনার বাছাই বাকি', 'Waiting for your decision'), list.filter(waits).sort(soon)],
    [tx('দর চলছে', 'Open for bids'), list.filter(isOpen).sort(soon)],
    [tx('দর শেষ', 'Bidding closed'), list.filter((t) => !isOpen(t) && !waits(t)).sort(recent)],
  ].filter(([, xs]) => xs.length);
  // যেসব ক্যাটাগরিতে টেন্ডার আছে সেগুলো আগে
  const cats = JOB_TYPES.map((j) => [j, own.filter((t) => t.type === j.id).length]).sort((a, b) => !a[1] - !b[1]);
  const folder = (id, label, count) => (
    <button key={id} type="button" aria-pressed={(cat?.id ?? '') === id} onClick={() => pick(id)}
      className={`flex min-h-11 flex-none items-center justify-between gap-3 rounded-pill px-4 text-left font-bold whitespace-nowrap ${(cat?.id ?? '') === id ? 'bg-ink text-paper' : `hover:bg-paper-2 ${count ? '' : 'text-muted'}`}`}>
      <span>{label}</span><span className="font-normal">{n(count)}</span>
    </button>
  );

  return (
    <div className="grid items-start gap-x-10 gap-y-6 lg:grid-cols-[270px_minmax(0,1fr)]">
      <div role="group" aria-label={tx('ক্যাটাগরি', 'Categories')} className="flex gap-1 max-lg:-mx-[var(--gutter)] max-lg:overflow-x-auto max-lg:px-[var(--gutter)] max-lg:pb-2 lg:flex-col">
        {folder('', tx('সব টেন্ডার', 'All tenders'), own.length)}
        {cats.map(([j, count]) => folder(j.id, L(j), count))}
      </div>
      <div className="min-w-0 space-y-10">
        {parts.map(([label, xs]) => (
          <section key={label}>
            <h3 className="mb-3">{label} <span className="text-muted">{n(xs.length)}</span></h3>
            <SubjectRows tenders={xs} back={pathname + search} />
          </section>
        ))}
        {!parts.length && <p className="rounded-card bg-paper-2 p-8">{tx('এই ক্যাটাগরিতে এখনো কোনো টেন্ডার নেই।', 'No tenders in this category yet.')}</p>}
        {totals && list.length > 0 && <Totals tenders={list} />}
      </div>
    </div>
  );
}
