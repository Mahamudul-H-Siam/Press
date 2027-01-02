import { Check, X } from 'lucide-react';
import { docOf } from '../data/options';
import { useLang } from '../i18n/Lang';
import { CORE, standardOf } from '../lib/standard';

// প্রেসের স্ট্যান্ডার্ড আর সেটা কোথা থেকে এল। mine হলে প্রেস নিজে দেখছে, তাই কী বাকি সেটাও বলে।
export default function StandardCard({ facts, mine }) {
  const { tx, L, n, lakh, list } = useLang();
  const s = standardOf(facts);
  const need = s.next && [
    s.next.papers.length > 0 && list(s.next.papers.map(docOf)),
    s.next.work > 0 && tx(`শেষ পাঁচ বছরের অন্তত ${lakh(s.next.work)} টাকার একটা ওয়ার্ক অর্ডার`, `a work order of at least ${lakh(s.next.work)} from the last five years`),
    s.next.years > 0 && tx(`${n(s.next.years)} বছর বা তার আগের একটা ওয়ার্ক অর্ডার`, `a work order from ${s.next.years} or more years ago`),
  ].filter(Boolean);
  return (
    <section className={`fill ${s.grade === 'A' ? 'fill-lime' : 'fill-white'} p-5 sm:p-8`}>
      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <h2>{s.grade ? tx(`স্ট্যান্ডার্ড ${s.grade}`, `Standard ${s.grade}`) : tx('স্ট্যান্ডার্ড এখনো হয়নি', 'No standard yet')}</h2>
          <p className="display mt-3 text-2xl">{s.fit ? tx(`আগের কাজ অনুযায়ী ${lakh(s.fit)} পর্যন্ত`, `Past work covers up to ${lakh(s.fit)}`) : tx('আগের কাজের প্রমাণ নেই', 'No proof of past work')}</p>
          {s.big && <p className="mt-2">{tx(`শেষ পাঁচ বছরে সবচেয়ে বড় কাজ ${lakh(s.big)}।`, `Largest job in the last five years: ${lakh(s.big)}.`)}</p>}
          {s.years > 0 && <p>{tx(`কাগজে প্রমাণ করা অভিজ্ঞতা ${n(s.years)} বছর।`, `Experience proven on paper: ${s.years} year${s.years === 1 ? '' : 's'}.`)}</p>}
          <p className="mt-4 max-w-[52ch] text-sm">{tx('সাইট নিজে হিসাব করে, শুধু যাচাই করা আর মেয়াদ থাকা কাগজ থেকে। আগের সবচেয়ে বড় কাজ নতুন কাজের অন্তত ৮০ শতাংশ টাকার হতে হয়।', 'The site works this out itself, only from checked papers that are still valid. The largest past job must be worth at least 80% of the new one.')}</p>
        </div>
        <div>
          <p className="font-bold">{tx(`দরকারি ${n(CORE.length)}টা কাগজের ${n(s.have.length)}টা আছে`, `${s.have.length} of ${CORE.length} needed papers`)}</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {CORE.map((k) => {
              const ok = s.have.includes(k);
              return <li key={k} className="flex items-center gap-2">{ok ? <Check className="size-5 flex-none" aria-label={tx('আছে', 'Given')} /> : <X className="size-5 flex-none" aria-label={tx('নেই', 'Missing')} />}<span className={ok ? 'font-bold' : ''}>{L(docOf(k))}</span></li>;
            })}
          </ul>
          {mine && need?.length > 0 && (
            <div className="dash mt-5 pt-4">
              <p className="font-bold">{tx(`স্ট্যান্ডার্ড ${s.next.grade} পেতে যা বাকি`, `Still needed for Standard ${s.next.grade}`)}</p>
              <ul className="mt-1 list-disc pl-5">{need.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
