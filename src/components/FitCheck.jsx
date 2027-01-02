import { Check, X } from 'lucide-react';
import { TIERS, tierFor } from '../data/tiers';
import { finishOf, typeOf } from '../data/options';
import { standardOf } from '../lib/standard';
import { useLang } from '../i18n/Lang';
import { useStore } from '../store/Store';

// প্রেসের প্রোফাইল আর টেন্ডারের স্পেক নিয়ম মেনে মেলায়। পরে এখানে এআই বসবে।
export default function FitCheck({ t }) {
  const { me, myTier } = useStore();
  const { tx, L, list, lakh } = useLang();
  const need = t.tier ?? tierFor(t.max);
  const missing = t.finishes.filter((f) => !me.finishes.includes(f));
  const { big, fit } = standardOf(me.facts);
  const does = me.types.includes(t.type);
  const names = (ids) => list(ids.map(finishOf));
  const checks = [
    [need <= myTier, tx(`${L(TIERS[need - 1].name)} ধাপের টেন্ডার`, `${L(TIERS[need - 1].name)} level tender`), tx(`আপনার ধাপ: ${L(TIERS[myTier - 1].name)}`, `Your level: ${L(TIERS[myTier - 1].name)}`)],
    [does, L(typeOf(t.type)), does ? tx('এই ধরনের কাজ আপনি করেন', 'You do this kind of work') : tx('আপনার প্রোফাইলে এই ধরনের কাজ নেই', 'This kind of work is not in your profile')],
    [!missing.length, names(t.finishes) || tx('ফিনিশিং লাগবে না', 'No finishing needed'), missing.length ? tx(`বাইরে করাতে হবে: ${names(missing)}`, `To send out: ${names(missing)}`) : tx('সব ফিনিশিং আপনার মেশিনেই হবে', 'Your machines can do all of it')],
    // বাজেট লেখা না থাকলে মেলানোর কিছু নেই
    ...(t.max ? [[fit >= t.max, tx('আগের কাজের প্রমাণ', 'Proof of past work'), big ? tx(`আগের সবচেয়ে বড় কাজ ${lakh(big)}, তাই ${lakh(fit)} পর্যন্ত কাজের প্রমাণ আছে`, `Your largest past job is ${lakh(big)}, which proves you for work up to ${lakh(fit)}`) : tx('প্রোফাইলে আগের কাজের ওয়ার্ক অর্ডার জমা দিন', 'Add work orders of past jobs to your profile')]] : []),
  ];
  const ok = checks.every(([c]) => c);
  return (
    <div className={`fill ${ok ? 'fill-lime' : 'fill-white'} p-5 sm:p-6`}>
      <h2>{ok ? tx('এই কাজ আপনার প্রেস পারবে', 'Your press can do this work') : tx('দর দেওয়ার আগে এগুলো দেখুন', 'Check these before you bid')}</h2>
      <ul className="mt-4 space-y-3">
        {checks.map(([good, title, sub]) => (
          <li key={title} className="flex gap-3">
            <span className={`mt-0.5 grid size-7 flex-none place-items-center rounded-full ${good ? 'bg-ink text-paper' : 'bg-accent text-accent-ink'}`}>{good ? <Check className="size-4" aria-label={tx('মিলেছে', 'Match')} /> : <X className="size-4" aria-label={tx('মেলেনি', 'No match')} />}</span>
            <span><span className="font-bold">{title}</span><br />{sub}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
