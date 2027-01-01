import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import AuthShell from '../components/AuthShell';
import { PLACES } from '../data/options';
import { ROLES } from '../data/roles';
import { useLang } from '../i18n/Lang';
import { useStore } from '../store/Store';

export default function Register() {
  const [params] = useSearchParams();
  const [role, pick] = useState(params.get('role') === 'buyer' ? 'buyer' : 'press');
  const { setRole } = useStore();
  const { tx, L } = useLang();
  const go = useNavigate();
  const press = role === 'press';

  const submit = (e) => {
    e.preventDefault();
    setRole(role);
    toast(tx('ডেমোতে নমুনা অ্যাকাউন্ট দিয়ে ঢোকানো হলো', 'This is a demo, so you are in a sample account'));
    go(ROLES[role].home);
  };
  const input = (id, label, props) => (
    <div><label className="label" htmlFor={id}>{label}</label><input id={id} name={id} className="field" required {...props} /></div>
  );

  return (
    <AuthShell title={tx('নিবন্ধন', 'Register')}
      lead={press ? tx('লাইসেন্স আর মেশিন যাচাইয়ের পর আপনার প্রেসের ধাপ ঠিক হবে।', 'We set your press level after checking your licence and machines.') : tx('লাইসেন্স যাচাইয়ের পর আপনার নামের পাশে যাচাই করা চিহ্ন বসবে।', 'Once your licence is checked, your name gets a verified mark.')}>
      <div className="flex flex-wrap gap-2">
        {[['press', 'আমার প্রেস আছে', 'I run a press'], ['buyer', 'আমার ছাপার কাজ আছে', 'I need printing']].map(([k, bn, en]) => (
          <button key={k} type="button" className="chip" aria-pressed={role === k} onClick={() => pick(k)}>{tx(bn, en)}</button>
        ))}
      </div>
      <form onSubmit={submit} className="mt-6 space-y-4">
        {input('r-name', press ? tx('প্রেসের নাম', 'Press name') : tx('কোম্পানির নাম', 'Company name'), { autoComplete: 'organization' })}
        <div className="grid gap-4 sm:grid-cols-2">
          {input('r-lic', tx('ট্রেড লাইসেন্স নম্বর', 'Trade licence number'))}
          <div><label className="label" htmlFor="r-place">{tx('জেলা', 'District')}</label><select id="r-place" name="r-place" className="field">{PLACES.map((p) => <option key={p.id} value={p.id}>{L(p)}</option>)}</select></div>
        </div>
        {press && input('r-machine', tx('প্রধান মেশিন', 'Main machine'), { placeholder: tx('যেমন: ৪ রঙের অফসেট, ২৮ × ৪০ ইঞ্চি', 'For example: 4-colour offset, 28 × 40 inch') })}
        {input('r-phone', tx('মোবাইল নম্বর', 'Mobile number'), { type: 'tel', autoComplete: 'tel', placeholder: tx('০১XXX XXXXXX', '01XXX XXXXXX') })}
        <button type="submit" className="btn btn-solid w-full">{tx('নিবন্ধন করুন', 'Register')}</button>
      </form>
      <p className="mt-5">{tx('আগে থেকেই আছেন?', 'Already registered?')} <Link to="/login" className="link">{tx('লগইন করুন', 'Log in')}</Link></p>
    </AuthShell>
  );
}
