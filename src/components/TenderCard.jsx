import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import JobArt from '../art/JobArt';
import { typeOf, tierFor } from '../data/seed';
import { useStore } from '../store/Store';
import { bn, budgetText, daysLeft, leftText } from '../lib/format';
import { TierTag } from './Bits';

export default function TenderCard({ t, preview = false }) {
  const { bids, role, myTier } = useStore();
  const type = typeOf(t.type);
  const tier = tierFor(t.max);
  const count = bids.filter((b) => b.tender === t.id).length;
  const locked = role === 'press' && tier > myTier;
  const urgent = t.deadline && daysLeft(t.deadline) <= 4;
  const Box = preview ? 'div' : Link;

  return (
    <Box to={preview ? undefined : `/tenders/${t.id}`} className="sheet group flex h-full flex-col overflow-hidden transition-shadow hover:shadow-[6px_6px_0_var(--color-ink)]">
      <div className={`${type.bg} relative`}>
        <JobArt type={t.art ?? t.type} className="mx-auto h-[170px] transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none" />
        <span className={`tag absolute top-3 right-3 ${urgent ? 'bg-ink text-white' : 'bg-white'}`}>
          {t.status === 'awarded' ? 'কাজ দেওয়া হয়েছে' : t.deadline ? leftText(t.deadline) : 'শেষ দিন'}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-[15px] text-soft">{t.buyer}, {t.place}</p>
        <h3 className="mt-1 text-[22px]">{t.title || 'কাজের নাম'}</h3>
        <p className="mt-2 text-[15px]">{[t.size, t.paper, t.colors].filter(Boolean).join(' · ')}</p>
        <p className="mt-auto pt-5 font-display text-[24px] leading-tight font-bold">{t.max ? budgetText(t) : 'বাজেট'}</p>
        <div className="mt-1 flex items-center justify-between gap-3">
          <span className="text-[15px] text-soft">{!preview && count ? `${bn(count)}টা দর এসেছে` : 'এখনো দর আসেনি'}</span>
          <span className="inline-flex flex-none items-center gap-1.5">{locked && <Lock className="size-4" aria-label="আপনার ধাপে খোলা নেই" />}<TierTag level={tier} /></span>
        </div>
      </div>
    </Box>
  );
}
