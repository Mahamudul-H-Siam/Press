import { useLang } from '../i18n/Lang';

const STEPS = [
  ['কোম্পানি কাজ দেয়', 'The company posts', 'মাপ, কাগজ, রঙ, পরিমাণ আর ডেলিভারির জায়গা এক ফর্মে।', 'Size, paper, colours, quantity and delivery place in one form.', -2, 'white'],
  ['প্রেস অনলাইনে দর দেয়', 'Presses bid online', 'খরচ ভেঙে নিজের দর পাঠায়। শেষ দিন পর্যন্ত কোম্পানিও সেটা দেখে না।', 'Each press sends a cost breakdown. Even the company cannot see it until bidding ends.', 1.5, 'white'],
  ['সেরা কয়েকজন অফিসে আসে', 'The best few come in', 'সেরা ৫ থেকে ৭টা প্রেস কাগজপত্র আর স্যাম্পল নিয়ে আসে। বাকিদের কোথাও যেতে হয় না।', 'The best 5 to 7 presses bring their papers and samples. Nobody else has to travel.', -1, 'white'],
  ['কাজ শুরু', 'Printing starts', 'পুরো টাকার হিসাব দুজনের সামনেই থাকে।', 'Both sides see where all the money goes.', 2.2, 'pink'],
];

export default function Steps() {
  const { tx, n } = useLang();
  return (
    <section className="wrap gap-section">
      <h2>{tx('টেন্ডার থেকে ছাপা, চার ধাপে', 'From tender to print in four steps')}</h2>
      <ol className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(([hb, he, pb, pe, tilt, fill], i) => (
          <li key={he} className={`fill fill-${fill} tilt flex min-h-[280px] flex-col p-5`} style={{ '--tilt': `${tilt}deg` }}>
            <span className={`display grid size-16 place-items-center rounded-full text-2xl ${fill === 'pink' ? 'bg-white text-ink' : 'bg-accent-2 text-ink'}`} aria-hidden="true">{n(i + 1)}</span>
            <h3 className="mt-auto pt-8">{tx(hb, he)}</h3>
            <p className="mt-2">{tx(pb, pe)}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
