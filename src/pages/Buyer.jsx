import { Link, useSearchParams } from 'react-router-dom';
import CompanyBoard, { Totals } from '../components/CompanyBoard';
import RateTable from '../components/RateTable';
import { Figures, PageHead, Tabs, Wait } from '../components/Bits';
import { useLang } from '../i18n/Lang';
import { isOpen, useLoad, useStore } from '../store/Store';

export default function Buyer() {
  const { company, companyOf, bidsOn, tenders, questions, load } = useStore();
  const state = useLoad('work');
  const { tx, L, n } = useLang();
  const [params, setParams] = useSearchParams();
  const mine = tenders.filter((t) => t.buyerId === company);
  const live = mine.filter(isOpen);
  const tab = ['rates', 'materials'].includes(params.get('tab')) ? params.get('tab') : 'tenders';
  const ids = mine.map((x) => x.id);
  const waiting = questions.filter((q) => ids.includes(q.tender) && !q.a);

  return (
    <div className="app">
      <PageHead title={L(companyOf(company).name)} side={<div className="flex flex-wrap gap-4">{__DEMO__ && <Link to="/login" className="btn">{tx('অন্য কোম্পানিতে ঢুকুন', 'Switch company')}</Link>}<Link to="/buyer/post-tender" className="btn btn-main">{tx('নতুন টেন্ডার দিন', 'Post a new tender')}</Link></div>}>{tx('একটা টেন্ডারে চাপ দিন, ভেতরে পাবেন কোন প্রেস কত রেট দিয়েছে, কত টাকা, কত দিন আর সব বিস্তারিত। রেট এই অ্যাকাউন্টের বাইরে দেখা যায় না।', 'Open a tender to see each press, its rate, the total, the days and every detail. The rates are not shown outside this account.')}</PageHead>
      {state !== 'ready' ? <div className="wrap py-10"><Wait state={state} retry={() => load('work', '')} /></div> : !mine.length ? (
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
          [tx('কাজ দেওয়া হয়েছে', 'Tenders awarded'), n(mine.filter((x) => x.status === 'awarded').length)],
          [tx('উত্তর বাকি', 'Questions to answer'), n(waiting.length)],
        ]} />
        {waiting.length > 0 && (
          <p className="rounded-card bg-accent-2 p-5">{tx(`একটা প্রেস প্রশ্ন করেছে: “${L(waiting[0].q)}”`, `A press asked: “${L(waiting[0].q)}”`)} <Link className="font-bold underline" to={`/tenders/${waiting[0].tender}`}>{tx('উত্তর দিন', 'Answer')}</Link></p>
        )}
        <Tabs value={tab} onChange={(k) => setParams({ tab: k }, { replace: true })} items={[['tenders', tx('টেন্ডার', 'Tenders')], ['rates', tx('মাসের রেট', 'Monthly rates')], ['materials', tx('মোট ম্যাটেরিয়াল', 'Total materials')]]} />
        {tab === 'tenders' && <CompanyBoard key={company} company={company} />}
        {tab === 'rates' && <RateTable key={company} tenders={mine} />}
        {tab === 'materials' && <Totals tenders={mine} />}
      </div>
      )}
    </div>
  );
}
