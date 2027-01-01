import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { PageHead } from '../components/Bits';
import { TIERS } from '../data/seed';
import { taka } from '../lib/format';

const BG = { 1: 'bg-white border-2 border-ink', 2: 'bg-yellow border-2 border-yellow', 3: 'bg-ink text-white border-2 border-ink' };

export default function Pricing() {
  return (
    <>
      <PageHead title="প্রেসের তিন ধাপ">ধাপ ঠিক হয় মেশিন আর অভিজ্ঞতা দেখে। মাসের ফি দিলেই উপরের ধাপ মেলে না, আগে যাচাই পাস করতে হয়।</PageHead>
      <div className="wrap grid gap-6 py-12 sm:py-16 lg:grid-cols-3">
        {TIERS.map((t) => (
          <section key={t.level} className={`flex flex-col rounded-sheet p-6 sm:p-8 ${BG[t.level]}`}>
            <h2 className="text-[28px]">{t.name}</h2>
            <p className="text-[18px] font-semibold">{t.range}</p>
            <p className="mt-5 font-display text-[46px] leading-none font-extrabold">{t.fee ? taka(t.fee) : 'ফ্রি'}</p>
            <p className="mt-1">{t.fee ? 'প্রতি মাসে' : 'সব সময়'}</p>
            <ul className="mt-6 space-y-2.5">
              {t.gets.map((g) => <li key={g} className="flex gap-2.5"><Check className="mt-1 size-5 flex-none" aria-hidden="true" />{g}</li>)}
            </ul>
            <p className="mt-5 mb-6 text-[16px]">{t.who}</p>
            <Link to="/register?role=press" className={`btn mt-auto ${t.level === 3 ? 'btn-white' : ''}`}>এই ধাপে নিবন্ধন</Link>
          </section>
        ))}
      </div>
    </>
  );
}
