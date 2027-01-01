import { BadgeCheck } from 'lucide-react';
import { TIERS } from '../data/seed';

export function Verified({ text = 'যাচাই করা' }) {
  return <span className="inline-flex items-center gap-1 text-[14px] font-semibold text-blue"><BadgeCheck className="size-4" aria-hidden="true" />{text}</span>;
}

const TIER_BG = { 1: 'bg-white border border-ink', 2: 'bg-sky', 3: 'bg-ink text-white' };
export function TierTag({ level }) {
  return <span className={`tag ${TIER_BG[level]}`}>{TIERS[level - 1].name}</span>;
}

const BID = { sent: ['পাঠানো হয়েছে', 'bg-sky'], short: ['বাছাই তালিকায়', 'bg-yellow'], won: ['কাজ পেয়েছে', 'bg-blue text-white'], lost: ['হয়নি', 'bg-[#e6e6ef]'] };
export function BidStatus({ status }) {
  return <span className={`tag ${BID[status][1]}`}>{BID[status][0]}</span>;
}

export function PageHead({ title, children, bg = 'bg-pink', side }) {
  return (
    <div className={bg}>
      <div className="wrap flex flex-wrap items-end justify-between gap-6 py-10 sm:py-14">
        <div className="max-w-[720px]">
          <h1 className="h-page">{title}</h1>
          {children && <div className="mt-3 max-w-[60ch] text-[18px]">{children}</div>}
        </div>
        {side}
      </div>
    </div>
  );
}

export function Tabs({ items, value, onChange }) {
  return (
    <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-line">
      {items.map(([k, label]) => (
        <button key={k} role="tab" aria-selected={value === k} onClick={() => onChange(k)}
          className={`min-h-12 flex-none border-b-4 px-4 font-semibold ${value === k ? 'border-hot' : 'border-transparent text-soft hover:text-ink'}`}>
          {label}
        </button>
      ))}
    </div>
  );
}

export function Figures({ items }) {
  return (
    <dl className="grid grid-cols-2 border-t-2 border-ink lg:grid-cols-4">
      {items.map(([label, value]) => (
        <div key={label} className="border-b border-line py-4 pr-4">
          <dd className="font-display text-[34px] leading-tight font-extrabold sm:text-[40px]">{value}</dd>
          <dt className="text-soft">{label}</dt>
        </div>
      ))}
    </dl>
  );
}
