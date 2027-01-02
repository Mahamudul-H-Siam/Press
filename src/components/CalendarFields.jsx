import { BOARDS, CALENDAR_KINDS, CALENDAR_PARTS, COLORS, SHEET_PAPERS } from '../data/options';
import { useLang } from '../i18n/Lang';
import { num } from '../lib/format';

export function KindPicker({ f, setF }) {
  const { tx, L } = useLang();
  // ডেস্ক ক্যালেন্ডার দাঁড়াতে সাধারণত ২ মিমি বোর্ড লাগে, দেয়ালেরটায় না। কোম্পানি বদলাতে পারে।
  const pick = (kind) => setF({ ...f, kind, board: kind === 'desk' ? '2' : '0' });
  return (
    <div className="mb-5">
      <p className="label">{tx('কোন ধরনের', 'Which kind')}</p>
      <div className="flex flex-wrap gap-2">{CALENDAR_KINDS.map((x) => <button type="button" key={x.id} className="chip" aria-pressed={f.kind === x.id} onClick={() => pick(x.id)}>{L(x)}</button>)}</div>
    </div>
  );
}

// প্রতিটা অংশ আলাদা করে: তারিখের পাতা, টপ শিট, বোর্ড
export default function CalendarFields({ f, setF }) {
  const { tx, L, n } = useLang();
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const select = (k, label, opts) => <div><label className="label" htmlFor={`p-${k}`}>{label}</label><select id={`p-${k}`} className="field" value={f[k]} onChange={on(k)}>{opts.map((o) => <option key={o.id} value={o.id}>{L(o)}</option>)}</select></div>;
  const box = 'rounded-card bg-paper-2 p-5';
  const total = Math.round(num(f.pages)) + (f.top ? 1 : 0);
  const desk = f.kind === 'desk';
  return (
    <div className="mt-5 space-y-4">
      <div className={box}>
        <h3>{L(CALENDAR_PARTS.page)}</h3>
        <label className="label mt-4" htmlFor="p-pages">{tx('কত পাতা (টপ শিট বাদে)', 'How many sheets (without the top sheet)')}</label>
        <div className="flex flex-wrap items-center gap-2">
          <input id="p-pages" className="field max-w-[120px]" inputMode="numeric" value={f.pages} onChange={on('pages')} placeholder={tx('৬', '6')} required />
          {[3, 6, 7, 12].map((x) => <button type="button" key={x} className="chip" aria-pressed={num(f.pages) === x} onClick={() => setF({ ...f, pages: String(n(x)) })}>{tx(`${n(x)} পাতা`, `${x} sheets`)}</button>)}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {select('paper', tx('পাতার কাগজ', 'Paper for the sheets'), SHEET_PAPERS)}
          {select('colors', tx('পাতার রঙ', 'Colours on the sheets'), COLORS)}
        </div>
      </div>
      <div className={box}>
        <label className="flex min-h-11 items-center gap-3 text-lg font-bold"><input type="checkbox" className="size-5" checked={f.top} onChange={(e) => setF({ ...f, top: e.target.checked })} />{tx('উপরে টপ শিট থাকবে', 'It has a top sheet')}</label>
        {f.top && (
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {select('topPaper', tx('টপ শিটের কাগজ', 'Paper for the top sheet'), SHEET_PAPERS)}
            {select('topColors', tx('টপ শিটের রঙ', 'Colours on the top sheet'), COLORS)}
          </div>
        )}
      </div>
      <div className={box}>
        <h3>{desk ? tx('স্ট্যান্ডের বোর্ড', 'Stand board') : tx('পেছনের বোর্ড', 'Back board')}</h3>
        <div className="mt-4 grid items-end gap-4 sm:grid-cols-2">
          {select('board', tx('বোর্ড কত মোটা', 'Board thickness'), BOARDS)}
          {f.board !== '0' && <div><label className="label" htmlFor="p-boardSize">{desk ? tx('বোর্ডের মাপ, ভাঁজ খুলে সমান করলে', 'Board size, opened flat') : tx('বোর্ডের মাপ', 'Board size')}</label><input id="p-boardSize" className="field" value={f.boardSize} onChange={on('boardSize')} placeholder={tx('৯ × ১৬ ইঞ্চি', '9 × 16 inch')} maxLength={60} required /></div>}
        </div>
      </div>
      {num(f.pages) > 0 && <p className="rounded-card bg-accent-2 px-5 py-3" aria-live="polite">{tx('একটা ক্যালেন্ডারে মোট', 'One calendar has')} <strong>{tx(`${n(total)} পাতা`, `${total} ${total === 1 ? 'sheet' : 'sheets'}`)}</strong></p>}
    </div>
  );
}
