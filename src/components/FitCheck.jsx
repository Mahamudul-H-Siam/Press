import { Check, X } from 'lucide-react';
import { pressOf, MY_PRESS, TIERS, tierFor, typeOf } from '../data/seed';
import { useStore } from '../store/Store';

// প্রেসের প্রোফাইল আর টেন্ডারের স্পেক নিয়ম মেনে মেলায়। পরে এখানে এআই বসবে।
export default function FitCheck({ t }) {
  const { myTier } = useStore();
  const me = pressOf(MY_PRESS);
  const need = tierFor(t.max);
  const missing = t.finishes.filter((f) => !me.finishes.includes(f));
  const checks = [
    [need <= myTier, `${TIERS[need - 1].name} ধাপের কাজ`, `আপনার ধাপ: ${TIERS[myTier - 1].name}`],
    [me.types.includes(t.type), typeOf(t.type).label, me.types.includes(t.type) ? 'এই ধরনের কাজ আপনি করেন' : 'আপনার প্রোফাইলে এই ধরনের কাজ নেই'],
    [!missing.length, t.finishes.join(', '), missing.length ? `বাইরে করাতে হবে: ${missing.join(', ')}` : 'সব ফিনিশিং আপনার মেশিনেই হবে'],
  ];
  const ok = checks.filter(([c]) => c).length;
  return (
    <div className="bg-sky p-5 sm:p-6">
      <h3 className="text-[24px]">{ok === 3 ? 'এই কাজ আপনার প্রেস পারবে' : 'দর দেওয়ার আগে এগুলো দেখুন'}</h3>
      <ul className="mt-4 space-y-3">
        {checks.map(([good, title, sub]) => (
          <li key={title} className="flex gap-3">
            <span className={`mt-0.5 grid size-6 flex-none place-items-center rounded-full ${good ? 'bg-blue text-white' : 'bg-hot text-ink'}`}>{good ? <Check className="size-4" aria-label="মিলেছে" /> : <X className="size-4" aria-label="মেলেনি" />}</span>
            <span><span className="font-semibold">{title}</span><br />{sub}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
