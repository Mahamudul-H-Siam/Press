import { useLang } from '../i18n/Lang';

// বাছাই হওয়া প্রেস আর টেন্ডার যার, দুজনেই এটা দেখে
export default function FinalCall({ t, mine = false, children }) {
  const { tx, date } = useLang();
  return (
    <div className="fill fill-pink p-5 sm:p-6" role="status">
      <h3>{mine ? tx('আপনি বাছাই হয়েছেন, কাগজ নিয়ে অফিসে আসুন', 'You made the final list. Bring your papers in.') : tx('বাছাই করা প্রেসকে ডাকা হয়েছে', 'The picked presses have been called')}</h3>
      <dl className="mt-4 grid gap-4 sm:grid-cols-3">
        {[[tx('দিন', 'Day'), date(t.final.on)], [tx('ঠিকানা', 'Address'), t.final.place], [tx('সাথে আনতে হবে', 'Bring'), t.final.papers]].map(([k, v]) => <div key={k}><dt className="quiet text-sm">{k}</dt><dd className="font-bold break-words">{v}</dd></div>)}
      </dl>
      {children}
    </div>
  );
}
