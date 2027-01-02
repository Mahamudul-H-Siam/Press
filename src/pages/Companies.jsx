import { useNavigate, useSearchParams } from 'react-router-dom';
import { Lock } from 'lucide-react';
import CompanyBoard, { CompanyTabs } from '../components/CompanyBoard';
import { companyOf } from '../data/companies';
import { placeOf } from '../data/options';
import { useLang } from '../i18n/Lang';
import { useStore } from '../store/Store';

export default function Companies() {
  const { role, company, enterCompany } = useStore();
  const { tx, L } = useLang();
  const [params, setParams] = useSearchParams();
  const go = useNavigate();
  const c = companyOf(params.get('c'));
  const inside = role === 'buyer' && company === c.id;

  return (
    <div className="app">
      <div className="bg-accent-2">
        <div className="wrap py-10 sm:py-12">
          <h1>{tx('কোম্পানি ধরে দেখুন', 'Browse by company')}</h1>
          <p className="mt-2 max-w-[60ch] text-lg">{tx('একটা কোম্পানি চাপুন। তার সব টেন্ডার আর কোনটায় কী ম্যাটেরিয়াল লাগবে, সব এখানে।', 'Press a company to see all its tenders and the materials each one needs.')}</p>
          <CompanyTabs value={c.id} onChange={(id) => setParams({ c: id }, { replace: true })} className="mt-7" />
        </div>
      </div>
      <div className="wrap py-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-5">
          <div>
            <h2 className="text-2xl!">{L(c.name)}</h2>
            <p className="mt-1">{L(c.does)}, {L(placeOf(c.place))}</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {!inside && role !== 'press' && <p className="flex items-center gap-2 text-sm"><Lock className="size-4 flex-none" aria-hidden="true" />{tx('রেট শুধু এই কোম্পানির অ্যাকাউন্টে দেখা যায়', 'Rates show only inside this company’s account')}</p>}
            <button type="button" className="btn btn-solid" onClick={() => { enterCompany(c.id); go('/buyer'); }}>{inside ? tx('আমার অ্যাকাউন্ট', 'My account') : tx('এই অ্যাকাউন্টে ঢুকুন', 'Enter this account')}</button>
          </div>
        </div>
        <CompanyBoard key={c.id} company={c.id} />
      </div>
    </div>
  );
}
