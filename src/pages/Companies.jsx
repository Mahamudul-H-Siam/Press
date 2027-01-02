import { useNavigate, useSearchParams } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { Wait } from '../components/Bits';
import CompanyBoard, { CompanyTabs } from '../components/CompanyBoard';
import { placeOf } from '../data/options';
import { useLang } from '../i18n/Lang';
import { useLoad, useStore } from '../store/Store';

export default function Companies() {
  const { role, company, companyOf, enterCompany, load } = useStore();
  const { tx, L } = useLang();
  const [params, setParams] = useSearchParams();
  const go = useNavigate();
  const c = companyOf(params.get('c'));
  const inside = role === 'buyer' && company === c?.id;
  const ask = inside ? ['work', ''] : ['company', c?.id ?? ''];
  const state = useLoad(...ask);

  return (
    <div className="app">
      <div className="bg-accent-2">
        <div className="wrap py-10 sm:py-12">
          <h1>{tx('কোম্পানি ধরে দেখুন', 'Browse by company')}</h1>
          <p className="mt-2 max-w-[60ch] text-lg">{tx('একটা কোম্পানি চাপুন, তারপর ক্যাটাগরি বাছুন। টেন্ডারের নামে চাপ দিলে ভেতরে সব বিস্তারিত।', 'Press a company, then pick a category. Open a tender to see everything about it.')}</p>
          <CompanyTabs value={c?.id} onChange={(id) => setParams({ c: id }, { replace: true })} className="mt-7" />
        </div>
      </div>
      {!c ? <div className="wrap py-10"><p className="rounded-card bg-paper-2 p-8">{tx('এখনো কোনো কোম্পানি টেন্ডার দেয়নি।', 'No company has posted a tender yet.')}</p></div> : (
      <div className="wrap py-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-5">
          <div>
            <h2 className="text-2xl!">{L(c.name)}</h2>
            <p className="mt-1">{[L(c.does), L(placeOf(c.place))].filter(Boolean).join(', ')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {!inside && !c.managed && role !== 'press' && <p className="flex items-center gap-2 text-sm"><Lock className="size-4 flex-none" aria-hidden="true" />{tx('রেট শুধু এই কোম্পানির অ্যাকাউন্টে দেখা যায়', 'Rates show only inside this company’s account')}</p>}
            {!c.managed && (__DEMO__ || inside || !role) && <button type="button" className="btn btn-solid" onClick={() => { if (__DEMO__) enterCompany(c.id); go(__DEMO__ || inside ? '/buyer' : '/login'); }}>{inside ? tx('আমার অ্যাকাউন্ট', 'My account') : tx('এই অ্যাকাউন্টে ঢুকুন', 'Enter this account')}</button>}
          </div>
        </div>
        {state === 'ready' ? <CompanyBoard key={c.id} company={c.id} totals /> : <Wait state={state} retry={() => load(...ask)} />}
      </div>
      )}
    </div>
  );
}
