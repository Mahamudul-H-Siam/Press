import { Link, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import { ROLES } from '../components/Header';
import { useStore } from '../store/Store';

const WHO = {
  buyer: ['মেঘমালা ফুডস', 'টেন্ডার দিন, দর মেলান, কাজ দিন'],
  press: ['তিনরঙা অফসেট', 'কাজ খুঁজুন, দর দিন, ফল দেখুন'],
  admin: ['যাচাই দল', 'নতুন প্রেস আর কোম্পানি যাচাই করুন'],
};

export default function Login() {
  const { setRole } = useStore();
  const go = useNavigate();
  return (
    <AuthShell title="কোন দিক থেকে দেখবেন?">
      <p className="mt-2">ডেমোতে পাসওয়ার্ড লাগে না। একটা নমুনা অ্যাকাউন্ট বেছে নিন।</p>
      <div className="mt-6 space-y-3">
        {Object.entries(WHO).map(([k, [name, what]]) => (
          <button key={k} onClick={() => { setRole(k); go(ROLES[k].home); }} className="flex w-full items-center justify-between gap-4 rounded-md border-2 border-ink p-4 text-left transition-colors hover:bg-yellow">
            <span><span className="block font-display text-[22px] leading-tight font-bold">{ROLES[k].label}: {name}</span><span>{what}</span></span>
          </button>
        ))}
      </div>
      <p className="mt-6">নতুন হলে <Link to="/register" className="font-semibold text-blue underline underline-offset-4">নিবন্ধন করুন</Link></p>
    </AuthShell>
  );
}
