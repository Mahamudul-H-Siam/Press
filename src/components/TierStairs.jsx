import { TIERS } from '../data/tiers';
import { useLang } from '../i18n/Lang';

const HEIGHT = { 1: 'md:min-h-[300px]', 2: 'md:min-h-[400px]', 3: 'md:min-h-[500px]' };

// ধাপ যত বড়, স্টিকার তত উঁচু
export default function TierStairs() {
  const { tx, L } = useLang();
  return (
    <section className="wrap gap-section">
      <div className="max-w-[900px]">
        <h2>{tx('বড় টেন্ডার শুধু যাচাই করা প্রেসের জন্য', 'Big tenders go to checked presses only')}</h2>
        <p className="lead mt-4">{tx('টেন্ডারের বাজেট দেখে ধাপ ঠিক হয়। উপরের ধাপ থেকে নিচের সব টেন্ডারেও দর দেওয়া যায়।', 'The tender budget sets the level. A higher level can also bid on everything below it.')}</p>
      </div>
      <ul className="mt-12 grid gap-6 md:grid-cols-3 md:items-end lg:gap-8">
        {TIERS.map((t, i) => (
          <li key={t.level} className={`fill fill-${t.fill} tilt cq flex flex-col justify-between gap-8 p-6 ${HEIGHT[t.level]}`} style={{ '--tilt': `${[-1, 0.8, -1.4][i]}deg` }}>
            <div>
              <h3>{L(t.name)}</h3>
              <p className="mt-1">{L(t.jobs)}</p>
            </div>
            <div>
              <p className="figure" style={{ '--fit': '14cqw' }}>{L(t.cap)}</p>
              <p className="quiet mt-1 text-sm">{L(t.who)}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
