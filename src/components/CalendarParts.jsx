import { CALENDAR_PARTS, colorOf, paperOf } from '../data/options';
import { useLang } from '../i18n/Lang';
import { sidesOf } from '../lib/calendar';

// ক্যালেন্ডার ভেঙে দেখানো: কোন অংশে কত পাতা, কোন কাগজ, কত রঙ, আর বোর্ড
export default function CalendarParts({ t, className = '' }) {
  const { tx, L, n } = useLang();
  const desk = t.kind === 'desk';
  const sheets = (c) => tx(`${n(c)} পাতা`, `${c} ${c === 1 ? 'sheet' : 'sheets'}`);
  const rows = t.parts.map((x) => [
    L(CALENDAR_PARTS[x.part]),
    sheets(x.sheets),
    [[tx('কাগজ', 'Paper'), L(paperOf(x.paper))], [tx('রঙ', 'Colours'), L(colorOf(x.colors))], [tx('ছাপা হবে', 'Printed'), tx(`${n(sidesOf(x))} পৃষ্ঠা`, `${sidesOf(x)} ${sidesOf(x) === 1 ? 'side' : 'sides'}`)], [tx('মাপ', 'Size'), L(t.size)]],
  ]);
  const board = t.board && [[tx('কত মোটা', 'Thickness'), tx(`${n(t.board.mm)} মিমি`, `${t.board.mm} mm`)], [tx('বোর্ডের মাপ', 'Board size'), L(t.board.size)]];
  rows.push([desk ? tx('স্ট্যান্ডের বোর্ড', 'Stand board') : tx('পেছনের বোর্ড', 'Back board'), board ? tx('১টা', '1') : tx('লাগবে না', 'None'), board || []]);
  return (
    <div className={className}>
      <ul className="border-b-2 border-ink">
        {rows.map(([name, count, facts]) => (
          <li key={name} className="border-t border-rule py-4 first:border-t-2 first:border-ink">
            <p className="flex items-baseline justify-between gap-4 text-lg font-bold"><span>{name}</span><span>{count}</span></p>
            {facts.length > 0 && (
              <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-2">
                {facts.map(([k, v]) => <div key={k}><dt className="text-sm text-muted">{k}</dt><dd>{v || '–'}</dd></div>)}
              </dl>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-3 font-bold">{tx(`একটা ক্যালেন্ডারে মোট ${n(t.leaves)} পাতা`, `${sheets(t.leaves)} in one calendar`)}</p>
    </div>
  );
}
