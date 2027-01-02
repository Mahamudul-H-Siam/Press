import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { TIERS } from '../data/presses';
import { useLang } from '../i18n/Lang';

export default function Pricing() {
  const { tx, L, taka } = useLang();
  return (
    <div className="wrap pt-16 pb-[var(--section-gap)] sm:pt-24">
      <div className="grid items-end gap-8 lg:grid-cols-[7fr_5fr] lg:gap-16">
        <h1>{tx('প্রেসের তিন ধাপ', 'Three press levels')}</h1>
        <p className="lead">{tx('শুধু ফি দিলেই উপরের ধাপ মেলে না। আগে মেশিন আর অভিজ্ঞতার যাচাই পাস করতে হয়।', 'Paying the fee is not enough to move up. Your machines and experience are checked first.')}</p>
      </div>
      <ul className="mt-14 space-y-8">
        {TIERS.map((t, i) => (
          <li key={t.level} className={`fill fill-${t.fill} tilt grid gap-8 p-6 sm:p-10 lg:grid-cols-[5fr_4fr_auto] lg:items-center`} style={{ '--tilt': `${[-0.6, 0.5, -0.8][i]}deg` }}>
            <div>
              <h2 className="text-title">{L(t.name)}</h2>
              <p className="display mt-3 text-section">{t.fee ? taka(t.fee) : tx('ফ্রি', 'Free')}</p>
              <p>{t.fee ? tx('প্রতি মাসে', 'a month') : tx('সব সময়', 'always')}</p>
            </div>
            <div>
              <p className="text-lg font-bold">{L(t.range)}</p>
              <ul className="mt-3 space-y-2">
                {t.gets.map((g) => <li key={g.en} className="flex gap-2.5"><Check className="mt-1 size-5 flex-none" aria-hidden="true" />{L(g)}</li>)}
              </ul>
              <p className="quiet mt-4 text-sm">{L(t.who)}</p>
            </div>
            <Link to="/register?role=press" className={`btn ${t.level === 3 ? 'btn-light' : 'btn-solid'}`}>{tx('এই ধাপে নিবন্ধন', 'Register at this level')}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
