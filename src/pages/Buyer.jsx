import { Link, useSearchParams } from 'react-router-dom';
import CompanyBoard from '../components/CompanyBoard';
import Decide from '../components/Decide';
import RateTable from '../components/RateTable';
import { Figures, PageHead, Tabs, Wait } from '../components/Bits';
import { UNITS, typeOf } from '../data/options';
import { useLang } from '../i18n/Lang';
import { bidUnit, isOpen, useLoad, useStore } from '../store/Store';

export default function Buyer() {
  const { company, companyOf, pressOf, bidsOn, tenders, bids, questions, load } = useStore();
  const state = useLoad('work');
  const { tx, L, n, qty, budget, lakh, left, bidCount } = useLang();
  const [params, setParams] = useSearchParams();
  const of = (id) => bids.filter((b) => b.tender === id);
  const mine = tenders.filter((t) => t.buyerId === company);
  const live = mine.filter(isOpen);
  // দর বন্ধ হলেও কাজ দেওয়া বাকি থাকলে মেলানোর তালিকায় থাকে, আর সেগুলোই আগে কারণ দর খুলেছে
  const undecided = mine.filter((x) => isOpen(x) || (x.status === 'open' && bidsOn(x))).sort((a, b) => isOpen(a) - isOpen(b));
  const tab = params.get('tab') ?? 'materials';
  const t = mine.find((x) => x.id === params.get('job')) ?? undecided[0] ?? mine[0];
  // বাছাই করা কাজটা শেষ হয়ে গেলেও তালিকায় থাকে
  const cards = !t ? [] : undecided.includes(t) ? undecided : [t, ...undecided];
  const winner = t && of(t.id).find((b) => b.status === 'won');
  const ids = mine.map((x) => x.id);
  const waiting = questions.filter((q) => ids.includes(q.tender) && !q.a);

  return (
    <div className="app">
      <PageHead title={L(companyOf(company).name)} side={<div className="flex flex-wrap gap-4">{__DEMO__ && <Link to="/login" className="btn">{tx('অন্য কোম্পানিতে ঢুকুন', 'Switch company')}</Link>}<Link to="/buyer/post-tender" className="btn btn-main">{tx('নতুন টেন্ডার দিন', 'Post a new tender')}</Link></div>}>{tx('আপনার সব টেন্ডার, ম্যাটেরিয়াল আর রেট। রেট এই অ্যাকাউন্টের বাইরে দেখা যায় না।', 'All your tenders, materials and rates. The rates are not shown outside this account.')}</PageHead>
      {state !== 'ready' ? <div className="wrap py-10"><Wait state={state} retry={() => load('work', '')} /></div> : !t ? (
        <div className="wrap py-10">
          <div className="rounded-card bg-paper-2 p-8">
            <p className="text-lg">{tx('এখনো কোনো টেন্ডার দেননি। প্রথমটা দিলেই প্রেস দর দিতে শুরু করবে।', 'You have not posted a tender yet. Presses can bid as soon as you post the first one.')}</p>
            <Link to="/buyer/post-tender" className="btn btn-solid mt-5">{tx('প্রথম টেন্ডার দিন', 'Post your first tender')}</Link>
          </div>
        </div>
      ) : (
      <div className="wrap space-y-12 py-10">
        <Figures items={[
          [tx('খোলা টেন্ডার', 'Open tenders'), n(live.length)],
          [tx('মোট দর এসেছে', 'Bids received'), n(mine.reduce((c, x) => c + bidsOn(x), 0))],
          [tx('কাজ দেওয়া হয়েছে', 'Jobs awarded'), n(mine.filter((x) => x.status === 'awarded').length)],
          [tx('উত্তর বাকি', 'Questions to answer'), n(waiting.length)],
        ]} />
        {waiting.length > 0 && (
          <p className="rounded-card bg-accent-2 p-5">{tx(`একটা প্রেস প্রশ্ন করেছে: “${L(waiting[0].q)}”`, `A press asked: “${L(waiting[0].q)}”`)} <Link className="font-bold underline" to={`/tenders/${waiting[0].tender}`}>{tx('উত্তর দিন', 'Answer')}</Link></p>
        )}
        <Tabs value={tab} onChange={(k) => setParams({ tab: k }, { replace: true })} items={[['materials', tx('টেন্ডার ও ম্যাটেরিয়াল', 'Tenders and materials')], ['rates', tx('মাসের রেট', 'Monthly rates')], ['bids', tx('দর মেলান', 'Compare bids')]]} />
        {tab === 'materials' && <CompanyBoard key={company} company={company} />}
        {tab === 'rates' && <RateTable key={company} tenders={mine} />}
        {tab === 'bids' && <>
        <section>
          <h2>{tx('কাজ দেওয়া বাকি', 'Still to be given')}</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map((x) => (
              <button key={x.id} type="button" aria-pressed={x.id === t.id} onClick={() => setParams({ tab: 'bids', job: x.id }, { replace: true })}
                className={`fill fill-${typeOf(x.type).fill} lift p-4 text-left ${x.id === t.id ? 'outline-3 outline-offset-2 outline-accent' : ''}`}>
                <span className="block font-bold">{L(x.title)}</span>
                <span className="display my-2 block text-2xl">{qty(x.qty)}</span>
                <span className="block text-sm">{x.status === 'awarded' ? tx('কাজ দেওয়া হয়েছে', 'Awarded') : x.called ? tx('প্রেস ডাকা হয়েছে', 'Presses called in') : left(x.deadline)}, {bidCount(bidsOn(x))}</span>
              </button>
            ))}
          </div>
        </section>
        <section>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div><h2>{L(t.title)}</h2><p className="mt-2">{n(t.qty)} {L(UNITS[t.unit])}, {tx('বাজেট', 'budget')} {budget(t)}</p></div>
            <Link to={`/tenders/${t.id}`} className="link">{tx('কাজের পাতা দেখুন', 'Open the job page')}</Link>
          </div>
          {winner && (
            <div className="fill fill-pink slap mb-6 p-6">
              <p className="display text-2xl">{tx(`কাজ পেয়েছে ${L(pressOf(winner.press).name)}`, `${L(pressOf(winner.press).name)} won the job`)}</p>
              <p className="mt-2 text-lg">{tx(`${lakh(bidUnit(winner) * t.qty)} টাকার পুরোটাই যাবে সরাসরি প্রেসে।`, `All ${lakh(bidUnit(winner) * t.qty)} goes straight to the press.`)}</p>
            </div>
          )}
          <Decide key={t.id} t={t} bids={of(t.id)} />
        </section>
        </>}
      </div>
      )}
    </div>
  );
}
