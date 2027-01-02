import { Link, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import { ROLES } from '../data/roles';
import { useLang } from '../i18n/Lang';
import { useStore } from '../store/Store';

const WHO = {
  press: [null, { bn: 'টেন্ডার খুঁজুন, দর দিন, ফল দেখুন', en: 'Find tenders, send bids, see the result' }],
  admin: [{ bn: 'যাচাই দল', en: 'Checking team' }, { bn: 'নতুন প্রেস আর কোম্পানি যাচাই করুন', en: 'Check new presses and companies' }],
};

// সার্ভার ছাড়া ডেমোর লগইন: পাসওয়ার্ড নেই, নমুনা অ্যাকাউন্ট বাছলেই হয়
export default function DemoLogin() {
  const { me, companies, setRole, enterCompany } = useStore();
  const { tx, L } = useLang();
  const go = useNavigate();
  return (
    <AuthShell title={tx('কোন দিক থেকে দেখবেন?', 'Which side are you on?')} lead={tx('ডেমোতে পাসওয়ার্ড লাগে না। একটা নমুনা অ্যাকাউন্ট বেছে নিন।', 'The demo needs no password. Pick a sample account.')}>
      <section className="border-b-2 border-dashed border-rule px-4 pb-6">
        <h2 className="text-title">{L(ROLES.buyer.label)}</h2>
        <p className="mt-1">{tx('নিজের কোম্পানি বাছুন। ভেতরে আপনার সব টেন্ডার, ম্যাটেরিয়াল আর রেট আছে।', 'Pick your company. Inside are all your tenders, materials and rates.')}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {companies.filter((c) => !c.managed).map((c) => <button key={c.id} type="button" className="chip" onClick={() => { enterCompany(c.id); go(ROLES.buyer.home); }}>{L(c.name)}</button>)}
        </div>
      </section>
      <ul>
        {Object.entries(WHO).map(([k, [name, what]]) => (
          <li key={k} className="border-b-2 border-dashed border-rule">
            <button type="button" onClick={() => { setRole(k); go(ROLES[k].home); }} className="w-full rounded-card px-4 py-5 text-left hover:bg-accent-2">
              <span className="display block text-title">{L(ROLES[k].label)}</span>
              <span className="mt-1 block font-bold">{L(name ?? me.name)}</span>
              <span className="block">{L(what)}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-6 px-4">{tx('নতুন হলে', 'New here?')} <Link to="/register" className="link">{tx('নিবন্ধন করুন', 'Register')}</Link></p>
    </AuthShell>
  );
}
