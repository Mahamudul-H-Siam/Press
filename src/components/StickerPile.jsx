import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { UNITS, typeOf } from '../data/options';
import { useLang } from '../i18n/Lang';
import { useStore } from '../store/Store';

// প্রতিটা খোলা কাজ একটা স্টিকার। টানলে সরে, ক্লিক করলে কাজের পাতা খোলে।
const SPOT = [
  { x: '0%', y: '3%', w: '52%', mx: '0%', my: '0%', mw: '56%', tilt: -5 },
  { x: '56%', y: '0%', w: '43%', mx: '54%', my: '9%', mw: '45%', tilt: 7, round: true },
  { x: '3%', y: '49%', w: '42%', mx: '2%', my: '33%', mw: '48%', tilt: 4 },
  { x: '49%', y: '54%', w: '50%', mx: '41%', my: '62%', mw: '55%', tilt: -4 },
];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function Loose({ t, spot, i, top }) {
  const { L, qty, budget, left, tx } = useLang();
  const { seesMoney } = useStore();
  const el = useRef(null);
  const g = useRef({ x: 0, y: 0, turn: 0 });

  const down = (e) => {
    if (e.button) return;
    const s = g.current;
    Object.assign(s, { on: true, moved: false, px: e.clientX, py: e.clientY, ox: s.x, oy: s.y, vx: 0, vy: 0, at: e.timeStamp });
    el.current.classList.remove('glide');
  };
  const place = () => {
    const s = g.current;
    el.current.style.translate = `${s.x}px ${s.y}px`;
    el.current.style.rotate = `${spot.tilt + s.turn}deg`;
  };
  const bound = () => {
    const s = g.current;
    const box = el.current.parentElement;
    const n = el.current;
    s.x = clamp(s.x, -n.offsetLeft - 40, box.clientWidth - n.offsetLeft - n.offsetWidth + 40);
    s.y = clamp(s.y, -n.offsetTop - 30, box.clientHeight - n.offsetTop - n.offsetHeight + 30);
  };
  const move = (e) => {
    const s = g.current;
    if (!s.on) return;
    const dx = e.clientX - s.px;
    const dy = e.clientY - s.py;
    if (!s.moved) {
      if (Math.hypot(dx, dy) < 6) return;
      s.moved = true;
      el.current.setPointerCapture(e.pointerId);
      el.current.style.zIndex = ++top.current;
    }
    const dt = Math.max(1, e.timeStamp - s.at);
    s.vx = (s.ox + dx - s.x) / dt;
    s.vy = (s.oy + dy - s.y) / dt;
    Object.assign(s, { x: s.ox + dx, y: s.oy + dy, at: e.timeStamp, turn: clamp(s.turn + s.vx * 1.5, -14, 14) });
    place();
  };
  const up = () => {
    const s = g.current;
    if (!s.on) return;
    s.on = false;
    if (!s.moved) return;
    // ছেড়ে দিলে একটু গড়িয়ে থামে
    s.x += clamp(s.vx * 140, -160, 160);
    s.y += clamp(s.vy * 140, -160, 160);
    bound();
    el.current.classList.add('glide');
    place();
  };
  const click = (e) => {
    if (g.current.moved) e.preventDefault();
    g.current.moved = false;
  };

  return (
    <Link
      ref={el} to={`/tenders/${t.id}`} draggable={false}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={click} onDragStart={(e) => e.preventDefault()}
      className={`loose slap fill fill-${typeOf(t.type).fill} cq ${spot.round ? 'round grid place-content-center px-[9%] text-center' : 'p-4 sm:p-5'}`}
      style={{ '--i': i, '--x': spot.x, '--y': spot.y, '--w': spot.w, '--mx': spot.mx, '--my': spot.my, '--mw': spot.mw, rotate: `${spot.tilt}deg` }}
    >
      <span className={`line-clamp-2 font-bold ${spot.round ? 'text-sm sm:text-lg' : 'sm:text-xl'}`}>{L(t.title)}</span>
      <span className="figure mt-1 block" style={{ '--fit': spot.round ? '15.5cqw' : '17cqw' }}>{qty(t.qty)}</span>
      <span className={spot.round ? 'block max-sm:hidden' : 'block'}>{L(UNITS[t.unit])}</span>
      <span className={`block font-bold ${spot.round ? 'text-sm sm:text-md' : 'dash mt-3 pt-3'}`}>{seesMoney(t) ? budget(t) : left(t.deadline)}</span>
      <span className="sr-only">{tx('টেন্ডারটা দেখুন', 'Open this tender')}</span>
    </Link>
  );
}

export default function StickerPile({ tenders }) {
  const top = useRef(10);
  const { tx } = useLang();
  return (
    <div className="min-w-0">
      <div className="pile">
        {tenders.slice(0, SPOT.length).map((t, i) => <Loose key={t.id} t={t} spot={SPOT[i]} i={i} top={top} />)}
      </div>
      <p className="text-sm text-muted">{tx('স্টিকার ধরে টেনে সরান, ক্লিক করলে টেন্ডারটা খুলবে।', 'Drag the stickers around, or click one to open the tender.')}</p>
    </div>
  );
}
