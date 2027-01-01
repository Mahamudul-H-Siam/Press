import { TIERS } from '../data/seed';

const SHEETS = { 1: 4, 2: 10, 3: 20 };
const INK = ['#fff', 'var(--color-pink)', '#fff', 'var(--color-sky)'];

// ধাপ যত বড়, কাগজের স্তূপ তত উঁচু
export default function TierStacks() {
  return (
    <section className="wrap py-14 sm:py-20">
      <div className="max-w-[62ch]">
        <h2 className="h-sec">বড় কাজ শুধু যাচাই করা বড় প্রেসের জন্য</h2>
        <p className="mt-3 text-[18px]">কাজের বাজেট দেখে প্রেসের ধাপ ঠিক হয়। উপরের ধাপের প্রেস নিচের সব কাজেও দর দিতে পারে।</p>
      </div>
      <div className="mt-8 grid gap-8 md:grid-cols-3 md:items-end">
        {TIERS.map((t) => (
          <div key={t.level}>
            <div className="flex flex-col-reverse border-b-8 border-ink px-6" aria-hidden="true">
              {[...Array(SHEETS[t.level])].map((_, i) => (
                <span key={i} className="h-[9px] border border-ink" style={{ background: INK[i % 4], marginLeft: (i * 7) % 5, marginRight: (i * 3) % 6, marginTop: -1 }} />
              ))}
            </div>
            <h3 className="mt-4 text-[24px]">{t.name}</h3>
            <p className="font-display text-[20px] font-bold text-blue">{t.range}</p>
            <p className="mt-2">{t.jobs}</p>
            <p className="mt-1 text-[15px] text-soft">{t.who}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
