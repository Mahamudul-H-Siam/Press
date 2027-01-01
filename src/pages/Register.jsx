import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import AuthShell from '../components/AuthShell';
import { ROLES } from '../components/Header';
import { PLACES } from '../data/seed';
import { useStore } from '../store/Store';

export default function Register() {
  const [params] = useSearchParams();
  const [role, pick] = useState(params.get('role') === 'buyer' ? 'buyer' : 'press');
  const { setRole } = useStore();
  const go = useNavigate();
  const press = role === 'press';

  const submit = (e) => {
    e.preventDefault();
    setRole(role);
    toast('ডেমোতে নমুনা অ্যাকাউন্ট দিয়ে ঢোকানো হলো');
    go(ROLES[role].home);
  };
  const input = (id, label, props) => (
    <div><label className="label" htmlFor={id}>{label}</label><input id={id} className="field" required {...props} /></div>
  );

  return (
    <AuthShell title="নিবন্ধন">
      <div className="mt-5 grid grid-cols-2 gap-2">
        {[['press', 'আমার প্রেস আছে'], ['buyer', 'আমার ছাপার কাজ আছে']].map(([k, l]) => (
          <button key={k} type="button" className="chip justify-center px-2 text-center" aria-pressed={role === k} onClick={() => pick(k)}>{l}</button>
        ))}
      </div>
      <form onSubmit={submit} className="mt-6 space-y-4">
        {input('r-name', press ? 'প্রেসের নাম' : 'কোম্পানির নাম')}
        <div className="grid gap-4 sm:grid-cols-2">
          {input('r-lic', 'ট্রেড লাইসেন্স নম্বর')}
          <div><label className="label" htmlFor="r-place">জেলা</label><select id="r-place" className="field">{PLACES.map((p) => <option key={p}>{p}</option>)}</select></div>
        </div>
        {press && input('r-machine', 'প্রধান মেশিন', { placeholder: 'যেমন: ৪ রঙের অফসেট, ২৮ × ৪০ ইঞ্চি' })}
        {input('r-phone', 'মোবাইল নম্বর', { type: 'tel', placeholder: '০১XXX XXXXXX' })}
        <p className="bg-sky px-4 py-3 text-[16px]">{press ? 'লাইসেন্স আর মেশিন যাচাইয়ের পর আপনার প্রেসের ধাপ ঠিক হবে।' : 'লাইসেন্স যাচাইয়ের পর আপনার নামের পাশে যাচাই করা চিহ্ন বসবে।'}</p>
        <button className="btn w-full">নিবন্ধন করুন</button>
      </form>
      <p className="mt-5">আগে থেকেই আছেন? <Link to="/login" className="font-semibold text-blue underline underline-offset-4">লগইন করুন</Link></p>
    </AuthShell>
  );
}
