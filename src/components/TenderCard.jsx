import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { tierFor } from '../data/tiers';
import { UNITS, colorOf, kindOf, paperOf, placeOf, typeOf } from '../data/options';
import { useLang } from '../i18n/Lang';
import { useStore } from '../store/Store';
import { daysLeft } from '../lib/format';
import { pagesOf } from '../lib/calendar';
import { siteOf } from '../lib/link';
import { Hidden, TILT } from './Bits';

export default function TenderCard({ t, i = 0, lead = false, preview = false, className = '' }) {
  const { bidsOn, role, myTier, seesMoney } = useStore();
  const { L, tx, n, qty, budget, left, bidCount } = useLang();
  const count = preview ? 0 : bidsOn(t);
  const locked = role === 'press' && (t.tier ?? tierFor(t.max)) > myTier;
  const fill = typeOf(t.type).fill;
  const urgent = t.deadline && daysLeft(t.deadline) <= 4;
  const pages = t.parts?.length ? pagesOf(t.parts).sheets : 0;
  const Box = preview ? 'div' : Link;

  return (
    <Box to={preview ? undefined : `/tenders/${t.id}`} style={{ '--tilt': `${preview ? 0 : TILT[i % TILT.length]}deg` }}
      className={`fill fill-${fill} tilt cq relative flex min-h-[320px] flex-col p-5 ${lead ? 'sm:p-8' : ''} ${preview ? '' : 'lift'} ${className}`}>
      <h3 className={lead ? 'text-2xl' : 'text-xl'}>{L(t.title) || tx('টেন্ডারের নাম', 'Tender name')}</h3>
      <span className={`tag absolute -top-5 right-4 rotate-2 border-4 border-white ${urgent && fill !== 'lime' ? 'bg-accent-2 text-ink' : 'bg-ink text-paper'}`}>
        {t.status === 'awarded' ? tx('দেওয়া হয়েছে', 'Awarded') : t.called ? tx('বাছাই চলছে', 'Picking') : t.deadline ? left(t.deadline) : tx('শেষ দিন', 'Deadline')}
      </span>
      <p className="quiet mt-1 text-sm">{L(t.buyer)}, {L(placeOf(t.place))}{t.source && <span className="block">{tx(`${siteOf(t.source)} থেকে`, `From ${siteOf(t.source)}`)}</span>}</p>
      <div className="my-auto py-5">
        <p className="figure" style={{ '--fit': lead ? '21cqw' : '17cqw' }}>{t.qty ? qty(t.qty) : tx('কত', 'How many')}</p>
        <p>{L(UNITS[t.unit])}</p>
      </div>
      {pages > 0 && <p className="text-sm font-bold">{L(kindOf(t.kind))}, {tx(`${n(pages)} পাতা`, `${pages} ${pages === 1 ? 'sheet' : 'sheets'}`)}{t.parts.length > 1 && tx(' + টপ শিট', ' + top sheet')}</p>}
      <p className="text-sm">{L(paperOf(t.paper))}</p>
      <p className="text-sm">{L(colorOf(t.colors))}</p>
      <div className="dash mt-4 flex flex-wrap items-baseline justify-between gap-x-3 pt-3">
        <p className={`font-bold ${lead ? 'text-xl' : 'text-lg'}`}>{!preview && !seesMoney(t) ? <Hidden /> : t.max || t.noBudget ? budget(t) : tx('বাজেট', 'Budget')}</p>
        <p className="quiet inline-flex items-center gap-1.5 text-sm">{locked && <Lock className="size-4" aria-label={tx('আপনার ধাপে খোলা নেই', 'Not open at your level')} />}{bidCount(count)}</p>
      </div>
    </Box>
  );
}
