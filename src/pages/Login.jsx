import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import Field from '../components/Field';
import { ROLES } from '../data/roles';
import { useLang } from '../i18n/Lang';
import { useStore } from '../store/Store';

export default function Login() {
  const { role, login } = useStore();
  const { tx } = useLang();
  const go = useNavigate();
  const [params] = useSearchParams();
  const [f, setF] = useState({ who: '', password: '' });
  const [busy, setBusy] = useState(false);
  // শুধু নিজের সাইটের ভেতরের পাতায় ফেরত যায়
  const next = params.get('next');
  const back = next && /^\/(?![/\\])/.test(next) ? next : null;
  if (role && !busy) return <Navigate to={back ?? ROLES[role].home} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const mine = await login(f.who, f.password);
    if (mine) go(back ?? ROLES[mine].home, { replace: true });
    else setBusy(false);
  };
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <AuthShell title={tx('লগইন', 'Log in')} lead={tx('আপনার টেন্ডার, দর আর রেট শুধু আপনার অ্যাকাউন্টেই দেখা যায়।', 'Your tenders, bids and rates show only inside your account.')}>
      <form onSubmit={submit} className="space-y-4">
        <Field id="l-who" label={tx('মোবাইল নম্বর বা ইমেইল', 'Mobile number or email')} autoComplete="username" value={f.who} onChange={on('who')} />
        <Field id="l-password" label={tx('পাসওয়ার্ড', 'Password')} type="password" autoComplete="current-password" maxLength={128} value={f.password} onChange={on('password')} />
        <button type="submit" className="btn btn-solid w-full" disabled={busy}>{tx('লগইন করুন', 'Log in')}</button>
      </form>
      {import.meta.env.DEV && (
        <div className="mt-6 flex flex-wrap gap-2">
          {[['meghmala', 'কোম্পানি', 'Company'], ['tinronga', 'প্রেস', 'Press'], ['admin', 'অ্যাডমিন', 'Admin']].map(([k, bn, en]) => (
            <button key={k} type="button" className="chip" onClick={() => setF({ who: `${k}@example.com`, password: 'press-sample' })}>{tx(`নমুনা ${bn}`, `Sample ${en.toLowerCase()}`)}</button>
          ))}
        </div>
      )}
      <p className="mt-6">{tx('নতুন হলে', 'New here?')} <Link to="/register" className="link">{tx('নিবন্ধন করুন', 'Register')}</Link></p>
    </AuthShell>
  );
}
