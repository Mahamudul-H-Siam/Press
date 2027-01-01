import { Link, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import { BUYER, MY_PRESS, pressOf } from '../data/seed';
import { ROLES } from '../data/roles';
import { useLang } from '../i18n/Lang';
import { useStore } from '../store/Store';

const WHO = {
  buyer: [BUYER.name, { bn: 'টেন্ডার দিন, দর মেলান, কাজ দিন', en: 'Post tenders, compare bids, give the job' }],
  press: [pressOf(MY_PRESS).name, { bn: 'কাজ খুঁজুন, দর দিন, ফল দেখুন', en: 'Find jobs, send bids, see the result' }],
  admin: [{ bn: 'যাচাই দল', en: 'Checking team' }, { bn: 'নতুন প্রেস আর কোম্পানি যাচাই করুন', en: 'Check new presses and companies' }],
};

export default function Login() {
  const { setRole } = useStore();
  const { tx, L } = useLang();
  const go = useNavigate();
  return (
    <AuthShell title={tx('কোন দিক থেকে দেখবেন?', 'Which side are you on?')} lead={tx('ডেমোতে পাসওয়ার্ড লাগে না। একটা নমুনা অ্যাকাউন্ট বেছে নিন।', 'The demo needs no password. Pick a sample account.')}>
      <ul>
        {Object.entries(WHO).map(([k, [name, what]]) => (
          <li key={k} className="border-b-2 border-dashed border-rule">
            <button type="button" onClick={() => { setRole(k); go(ROLES[k].home); }} className="w-full rounded-card px-4 py-5 text-left hover:bg-accent-2">
              <span className="display block text-title">{L(ROLES[k].label)}</span>
              <span className="mt-1 block font-bold">{L(name)}</span>
              <span className="block">{L(what)}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-6 px-4">{tx('নতুন হলে', 'New here?')} <Link to="/register" className="link">{tx('নিবন্ধন করুন', 'Register')}</Link></p>
    </AuthShell>
  );
}
