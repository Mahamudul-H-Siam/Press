import { useLang } from '../i18n/Lang';
import { SIDES, boxInMm, boxSize, unitOf } from '../lib/box';

const A4 = [210, 297];
const WIDE = 420;
const SIDE = 82; // দুই পাশের লেখার জায়গা
const TOP = 12;
const UNDER = 50;
const SLANT = 0.45; // পেছনের দিকটা কতটা কোনাকুনি যায়

// বক্সটা তিন দিকসহ, প্রতিটা দিকে তার নাম আর মাপ। সামনের দিকটা পাশের A4 কাগজের সাথে একই স্কেলে।
// মাপ এখনো লেখা না হলে শুধু নামগুলো, যাতে কোন ঘরে কোন দিক সেটা আগেই বোঝা যায়।
export default function BoxSheet({ box, className = '' }) {
  const { tx, L, n } = useLang();
  const [l, w, h] = box ? boxInMm(box) : [180, 120, 110];
  const gap = box ? 24 : 0;
  const a4 = box ? A4 : [0, 0];
  const k = Math.min(240 / Math.max(h + w * SLANT, a4[1]), (WIDE - 2 * SIDE - gap) / (l + w * SLANT + a4[0]));
  const [lw, hh, d] = [l * k, h * k, w * k * SLANT];
  const floor = TOP + Math.max(hh + d, a4[1] * k, 40);
  const x = SIDE;
  const y = floor - hh;
  const value = (key) => (box ? `${n(box[key])} ${L(unitOf(box.unit))}` : '');
  const name = Object.fromEntries(SIDES.map(([key, v]) => [key, L(v)]));
  const label = (key, at, top, anchor) => (
    <text x={at} y={top} textAnchor={anchor} fill="currentColor" fontSize="16">
      <tspan x={at} fontWeight="700">{name[key]}</tspan>
      {box && <tspan x={at} dy="19">{value(key)}</tspan>}
    </text>
  );
  const all = SIDES.map(([key]) => `${name[key]} ${value(key)}`.trim()).join(', ');
  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${WIDE} ${floor + UNDER}`} className="w-full" style={{ maxHeight: 320 }} role="img" aria-label={box ? tx(`বক্সের ছবি: ${all}`, `Drawing of the box: ${all}`) : tx('বক্সের কোন দিক দৈর্ঘ্য, কোনটা প্রস্থ আর কোনটা উচ্চতা', 'Which side of a box is the length, the width and the height')}>
        <g stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill="currentColor">
          <rect x={x} y={y} width={lw} height={hh} fillOpacity="0.9" />
          <path d={`M${x} ${y} l${d} ${-d} h${lw} l${-d} ${d} z`} fillOpacity="0.12" />
          <path d={`M${x + lw} ${y} l${d} ${-d} v${hh} l${-d} ${d} z`} fillOpacity="0.35" />
        </g>
        {label('height', x - 10, y + hh / 2 - (box ? 4 : -5), 'end')}
        {label('length', x + lw / 2, floor + 20, 'middle')}
        {label('width', x + lw + d / 2 + 10, floor - d / 2 + 13, 'start')}
        {box && <rect x={WIDE - a4[0] * k - 2} y={floor - a4[1] * k} width={a4[0] * k} height={a4[1] * k} fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="6 5" />}
      </svg>
      {box && <figcaption className="mt-3 text-sm">{tx(`${boxSize(box).bn}, পাশে একই স্কেলে একটা A4 কাগজ`, `${boxSize(box).en}, beside one A4 sheet to scale`)}</figcaption>}
    </figure>
  );
}
