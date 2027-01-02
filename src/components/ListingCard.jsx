import { ArrowUpRight } from 'lucide-react';
import { placeOf, typeOf } from '../data/options';
import { useLang } from '../i18n/Lang';
import { daysLeft } from '../lib/format';
import { siteOf } from '../lib/link';
import { TILT } from './Bits';

// কোম্পানির নিজের সাইটের টেন্ডার। চাপলে সোজা সেই সাইটেই যায়, দর সেখানেই জমা হয়।
export default function ListingCard({ l, i = 0 }) {
  const { L, tx, left, list } = useLang();
  const urgent = daysLeft(l.deadline) <= 4;
  return (
    <a href={l.url} target="_blank" rel="noopener noreferrer" style={{ '--tilt': `${TILT[i % TILT.length]}deg` }}
      className="fill fill-white tilt lift relative flex min-h-[320px] flex-col p-5">
      <span className={`tag absolute -top-5 right-4 rotate-2 border-4 border-white ${urgent ? 'bg-accent-2 text-ink' : 'bg-ink text-paper'}`}>{left(l.deadline)}</span>
      <h3 className="text-xl">{L(l.title)}</h3>
      <p className="quiet mt-1 text-sm">{list([l.company, ...(l.place ? [placeOf(l.place)] : [])])}</p>
      <p className="mt-5">{L(l.detail)}</p>
      <p className="mt-auto pt-5 text-sm">{L(typeOf(l.type))}</p>
      <div className="dash mt-4 pt-3">
        <p className="flex items-center justify-between gap-3 text-lg font-bold">{tx('কোম্পানির সাইটে দর দিন', 'Bid on the company’s site')}<ArrowUpRight className="size-6 flex-none" aria-hidden="true" /></p>
        <p className="quiet text-sm break-all">{siteOf(l.url)}<span className="sr-only">{tx(', নতুন ট্যাবে খোলে', ', opens in a new tab')}</span></p>
      </div>
    </a>
  );
}
