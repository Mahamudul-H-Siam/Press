import { useLang } from '../i18n/Lang';
import { materialsOf } from '../lib/materials';

export const useAmount = () => {
  const { tx, L, n } = useLang();
  const kg = (v) => (v >= 1000 ? `${n(Math.round(v / 100) / 10)} ${tx('টন', 'tonnes')}` : `${n(Math.round(v))} ${tx('কেজি', 'kg')}`);
  return (r) => (r.amount ? `${n(r.amount)} ${L(r.unit)}${r.kg ? `, ${kg(r.kg)}` : ''}` : tx('কাজ অনুযায়ী', 'As the order needs'));
};

// এক টেন্ডারের সব ম্যাটেরিয়াল: কী, কেমন, কতটুকু
export default function MaterialList({ t, className = '' }) {
  const { tx, L } = useLang();
  const amount = useAmount();
  const rows = materialsOf(t);
  if (!rows.length) return <p className={`text-muted ${className}`}>{tx('মাপ ঠিকমতো লেখা না থাকায় হিসাব করা যায়নি।', 'We could not work this out from the size given.')}</p>;
  const paged = ['book', 'calendar', 'cheque', 'stationery'].includes(t.type) && !t.leaves && !t.parts?.length;
  return (
    <div className={className}>
      <dl className="border-b-2 border-ink">
        {rows.map((r) => (
          <div key={r.key} className="grid grid-cols-[1fr_auto] gap-x-4 border-t border-rule py-2.5 first:border-t-2 first:border-ink">
            <dt><span className="font-bold">{L(r.name)}</span><span className="block text-sm text-muted">{L(r.spec)}</span></dt>
            <dd className="max-w-[22ch] text-right font-bold">{amount(r)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-sm text-muted">{paged ? tx('এক পাতার হিসাব। কত পাতা লাগবে তা টেন্ডারে লেখা নেই।', 'Counted for one sheet each, because the tender does not say how many.') : tx('২৮ × ৪০ ইঞ্চি শিট ধরে আনুমানিক হিসাব, ৫% নষ্টসহ।', 'Estimated on 28 × 40 inch sheets, with 5% waste included.')}</p>
    </div>
  );
}
