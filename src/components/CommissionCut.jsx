import { useState } from 'react';
import { bn, lakh } from '../lib/format';

// কোম্পানির দেওয়া টাকার কতটা মাঝপথে কাটা পড়ে। হারটা ব্যবহারকারী নিজে বসায়, এটা কোনো জরিপের তথ্য না।
export default function CommissionCut() {
  const [value, setValue] = useState(10);
  const [cut, setCut] = useState(25);
  const total = value * 100000;
  const lost = (total * cut) / 100;

  return (
    <section className="bg-yellow">
      <div className="wrap grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[5fr_7fr] lg:gap-16">
        <div>
          <h2 className="h-sec">মাঝখানে কত টাকা কাটা পড়ে?</h2>
          <p className="mt-3 max-w-[46ch] text-[18px]">কোম্পানি যা দেয়, দালালের হাত ঘুরে তার পুরোটা প্রেসে পৌঁছায় না। আপনার শেষ কাজটার হিসাব বসিয়ে দেখুন।</p>
          <div className="mt-7 space-y-5">
            <label htmlFor="cut-value" className="block">
              <span className="flex justify-between font-semibold"><span>কোম্পানি দিচ্ছে</span><span>{lakh(total)}</span></span>
              <input id="cut-value" type="range" className="range" min="1" max="100" value={value} onChange={(e) => setValue(+e.target.value)} />
            </label>
            <label htmlFor="cut-rate" className="block">
              <span className="flex justify-between font-semibold"><span>দালাল রাখছে</span><span>{bn(cut)}%</span></span>
              <input id="cut-rate" type="range" className="range" min="0" max="60" value={cut} onChange={(e) => setCut(+e.target.value)} />
            </label>
          </div>
          <p className="mt-3 text-[15px]">২৫% শুধু শুরুর উদাহরণ। হারটা নিজের অভিজ্ঞতা মতো বদলে নিন।</p>
        </div>

        <div aria-live="polite">
          <div className="flex h-[280px] items-stretch sm:h-[340px]">
            <div className="flex min-w-0 flex-col justify-between overflow-hidden bg-white p-4 transition-[width] duration-200 sm:p-6" style={{ width: `${100 - cut}%` }}>
              <p className="font-semibold">প্রেসের হাতে</p>
              <p className="font-display text-[34px] leading-none font-extrabold sm:text-[60px]">{lakh(total - lost)}</p>
            </div>
            {cut > 0 && (
              <div className="ml-2 flex min-w-0 origin-top-left translate-y-4 rotate-3 flex-col justify-end overflow-hidden bg-hot transition-[width] duration-200" style={{ width: `${cut}%` }}>
                <svg viewBox="0 0 60 60" className="m-auto w-12 max-w-[70%]" aria-hidden="true" fill="none" stroke="var(--color-ink)" strokeWidth="4">
                  <circle cx="14" cy="14" r="8" /><circle cx="46" cy="14" r="8" /><path d="M19 20l23 34M41 20L18 54" strokeLinecap="round" />
                </svg>
              </div>
            )}
          </div>
          <p className="mt-9 flex flex-wrap items-baseline justify-between gap-x-4 border-t-2 border-ink pt-3 text-[18px]">
            <span className="font-semibold">এই এক কাজেই দালালের পকেটে</span>
            <span className="font-display text-[34px] leading-tight font-extrabold">{lakh(lost)}</span>
          </p>
        </div>
      </div>
    </section>
  );
}
