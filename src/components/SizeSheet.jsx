import { useLang } from '../i18n/Lang';
import { sizeInMm } from '../lib/format';

const A4 = [210, 297];
const VIEW = 300;

// কাজের আসল মাপ A4 কাগজের পাশে একই স্কেলে
export default function SizeSheet({ size, className = '' }) {
  const { tx, L } = useLang();
  const mm = sizeInMm(L(size));
  if (!mm) return null;
  const [w, h] = mm;
  const gap = Math.max(w, A4[0]) * 0.08;
  const k = Math.min(VIEW / Math.max(h, A4[1]), 420 / (w + A4[0] + gap));
  const W = (w + A4[0] + gap) * k;
  const H = Math.max(h, A4[1]) * k;
  return (
    <figure className={className}>
      <svg viewBox={`-3 -3 ${W + 6} ${H + 6}`} className="w-full" style={{ maxHeight: 300 }} role="img" aria-label={tx(`মাপের চার্ট: ${L(size)}, পাশে A4 কাগজ`, `Size chart: ${L(size)} next to an A4 sheet`)}>
        <rect x="0" y={H - h * k} width={w * k} height={h * k} fill="currentColor" rx="2" />
        <rect x={(w + gap) * k} y={H - A4[1] * k} width={A4[0] * k} height={A4[1] * k} fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="6 5" />
      </svg>
      <figcaption className="mt-3 text-sm">{tx('একই স্কেলে: এই জিনিস, পাশে একটা A4 কাগজ', 'To scale: this item beside one A4 sheet')}</figcaption>
    </figure>
  );
}
