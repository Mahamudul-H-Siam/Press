import { useState } from 'react';
import { useLang } from '../i18n/Lang';

// কোম্পানির দেওয়া টাকার কতটা মাঝপথে কাটা পড়ে। হারটা ব্যবহারকারী নিজে বসায়, এটা কোনো জরিপের তথ্য না।
export default function CommissionCut() {
  const { tx, lakh, n } = useLang();
  const [value, setValue] = useState(10);
  const [cut, setCut] = useState(25);
  const total = value * 100000;
  const lost = (total * cut) / 100;

  return (
    <section className="bg-accent-2">
      <div className="wrap gap-section-s grid items-center gap-12 lg:grid-cols-[5fr_7fr] lg:gap-16">
        <div>
          <h2>{tx('দালাল কত টাকা কেটে রাখে?', 'How much does the middleman keep?')}</h2>
          <p className="lead mt-4">{tx('আপনার শেষ কাজটার হিসাব বসিয়ে দেখুন।', 'Put in the numbers from your last order.')}</p>
          <div className="mt-8 space-y-5">
            <label htmlFor="cut-value" className="block">
              <span className="flex justify-between gap-4 font-bold"><span>{tx('কোম্পানি দিচ্ছে', 'The company pays')}</span><span>{lakh(total)}</span></span>
              <input id="cut-value" type="range" className="range" min="1" max="100" value={value} onChange={(e) => setValue(+e.target.value)} />
            </label>
            <label htmlFor="cut-rate" className="block">
              <span className="flex justify-between gap-4 font-bold"><span>{tx('দালাল রাখছে', 'The middleman keeps')}</span><span>{n(cut)}%</span></span>
              <input id="cut-rate" type="range" className="range" min="0" max="60" value={cut} onChange={(e) => setCut(+e.target.value)} />
            </label>
          </div>
          <p className="mt-3 text-sm">{tx('২৫% শুধু শুরুর উদাহরণ, নিজের মতো বদলে নিন।', '25% is only a starting example. Set your own.')}</p>
        </div>

        <div aria-live="polite" className="flex min-h-[360px] items-stretch gap-2 pr-4 sm:min-h-[420px] sm:pr-0">
          <div className="fill fill-white cq flex min-w-0 flex-col justify-between p-4 sm:p-8" style={{ flexGrow: 100 - cut, flexBasis: 0 }}>
            <p className="text-lg font-bold">{tx('প্রেসের হাতে', 'Reaches the press')}</p>
            <p className="figure" style={{ '--fit': '15cqw' }}>{lakh(total - lost)}</p>
          </div>
          <div className="fill fill-pink tilt flex min-w-[118px] translate-y-8 flex-col justify-end p-3 sm:min-w-[190px] sm:p-5" style={{ flexGrow: cut, flexBasis: 0, '--tilt': `${3 + cut / 8}deg` }}>
            <p className="font-bold">{tx('দালালের পকেটে', 'Goes to the middleman')}</p>
            <p className="display text-xl sm:text-3xl">{lakh(lost)}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
