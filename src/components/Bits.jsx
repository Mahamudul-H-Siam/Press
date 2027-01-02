import { BadgeCheck, Lock } from 'lucide-react';
import { TIERS } from '../data/tiers';
import { docOf } from '../data/options';
import { useLang } from '../i18n/Lang';
import { daysLeft } from '../lib/format';
import { standardOf } from '../lib/standard';

export const TILT = [-1.2, 0.9, -0.7, 1.4, -1.6, 0.6];

export function Verified() {
  const { tx } = useLang();
  return <span className="inline-flex items-center gap-1 font-bold"><BadgeCheck className="size-5" aria-hidden="true" />{tx('যাচাই করা কোম্পানি', 'Verified company')}</span>;
}

// রেট আর বাজেটের জায়গায় বাইরের লোক এটা দেখে
export function Hidden() {
  const { tx } = useLang();
  return <span className="inline-flex items-center gap-1.5 text-md font-bold"><Lock className="size-4 flex-none" aria-hidden="true" />{tx('রেট লগইনের পর', 'Price after login')}</span>;
}

const TIER = { 1: 'bg-white text-ink ring-2 ring-ink ring-inset', 2: 'bg-accent-2 text-ink', 3: 'bg-accent text-accent-ink' };
export function TierTag({ level }) {
  const { L } = useLang();
  return <span className={`tag ${TIER[level]}`}>{L(TIERS[level - 1].name)}</span>;
}

// কাগজ আর আগের কাজ থেকে হিসাব করা স্ট্যান্ডার্ড
export function StandardTag({ facts }) {
  const { tx } = useLang();
  const { grade } = standardOf(facts);
  return <span className={`tag ${grade === 'A' ? 'bg-ink text-paper' : 'bg-white text-ink ring-2 ring-ink ring-inset'}`}>{grade ? tx(`স্ট্যান্ডার্ড ${grade}`, `Standard ${grade}`) : tx('স্ট্যান্ডার্ড হয়নি', 'No standard yet')}</span>;
}

const BID = {
  sent: [['পাঠানো হয়েছে', 'Sent'], 'bg-paper-2 text-ink'],
  short: [['বাছাই তালিকায়', 'Shortlisted'], 'bg-accent-2 text-ink'],
  won: [['কাজ পেয়েছে', 'Won'], 'bg-accent text-accent-ink'],
  lost: [['হয়নি', 'Not chosen'], 'bg-ink text-paper'],
};
export function BidStatus({ status }) {
  const { tx } = useLang();
  return <span className={`tag ${BID[status][1]}`}>{tx(...BID[status][0])}</span>;
}

// দর জমার রসিদ। প্রেস আর কোম্পানি দুজনেই একই নম্বর দেখে।
export function Receipt({ b }) {
  const { tx, date } = useLang();
  const at = b.sent && `${date(b.sent.slice(0, 10))}, ${b.sent.slice(11)}`;
  return <>{tx('রসিদ', 'Receipt')} <span className="font-bold">{b.receipt}</span>{at && <span>, {at}</span>}</>;
}

const PAPER = { wait: [['যাচাই চলছে', 'Being checked'], 'bg-paper-2 text-ink'], ok: [['যাচাই করা', 'Checked'], 'bg-accent-2 text-ink'], no: [['ফেরত এসেছে', 'Sent back'], 'bg-ink text-paper'], old: [['মেয়াদ শেষ', 'Expired'], 'bg-accent text-accent-ink'] };
export function PaperStatus({ d }) {
  const { tx } = useLang();
  const [label, look] = PAPER[d.status === 'ok' && d.expires && daysLeft(d.expires) < 0 ? 'old' : d.status];
  return <span className={`tag ${look}`}>{tx(...label)}</span>;
}

// একটা কাগজের নাম, নম্বর, মেয়াদ আর ফাইল
export function PaperLine({ d }) {
  const { tx, L, date, lakh } = useLang();
  return (
    <div className="min-w-0">
      <p className="text-lg font-bold">{L(docOf(d.kind))}</p>
      <p className="break-words">{d.detail}</p>
      {d.work && <p>{d.work.client}, {d.work.year}, <span className="font-bold">{lakh(d.work.amount)}</span></p>}
      {d.account && <p className="break-words">{d.account.holder}, {d.account.number ?? tx(`শেষ চার সংখ্যা ${d.account.last}`, `ending ${d.account.last}`)}</p>}
      {(d.expires || d.file) && <p className="flex flex-wrap items-center gap-x-4 text-sm">{d.expires && <span className="text-muted">{tx(`মেয়াদ ${date(d.expires)}`, `Valid until ${date(d.expires)}`)}</span>}{d.file && <a className="link py-2" href={`/api/papers/${d.id}/file`} target="_blank" rel="noopener noreferrer">{tx('কাগজটা খুলুন', 'Open the paper')}</a>}</p>}
    </div>
  );
}

// ভেতরের পাতার মাথা
export function PageHead({ title, children, side }) {
  return (
    <div className="border-b-2 border-ink bg-paper-2">
      <div className="wrap flex flex-wrap items-end justify-between gap-6 py-10">
        <div className="min-w-0">
          <h1>{title}</h1>
          {children && <div className="mt-3 max-w-[60ch]">{children}</div>}
        </div>
        {side}
      </div>
    </div>
  );
}

// ডেটা আসার আগে, বা না এলে
export function Wait({ state, retry }) {
  const { tx } = useLang();
  if (state === 'error') return <div className="rounded-card bg-paper-2 p-8" role="alert"><p>{tx('তথ্য আনা যায়নি।', 'We could not load this.')}</p><button type="button" className="btn btn-solid mt-4" onClick={retry}>{tx('আবার চেষ্টা করুন', 'Try again')}</button></div>;
  return <p className="rounded-card bg-paper-2 p-8" role="status">{tx('খুলছে', 'Loading')}</p>;
}

export function Tabs({ items, value, onChange }) {
  return (
    <div role="tablist" className="flex gap-2 overflow-x-auto pb-1">
      {items.map(([k, label]) => (
        <button key={k} type="button" role="tab" aria-selected={value === k} onClick={() => onChange(k)}
          className={`min-h-11 flex-none rounded-pill px-5 font-bold whitespace-nowrap ${value === k ? 'bg-ink text-paper' : 'hover:bg-paper-2'}`}>
          {label}
        </button>
      ))}
    </div>
  );
}

export function Figures({ items }) {
  return (
    <dl className="grid grid-cols-2 gap-y-6 lg:grid-cols-4">
      {items.map(([label, value]) => (
        <div key={label} className="flex flex-col-reverse justify-end border-l-2 border-rule pl-5">
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="display text-3xl">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
