import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import AuthShell from '../components/AuthShell';
import Field from '../components/Field';
import { FINISHES, JOB_TYPES, PLACES } from '../data/options';
import { ROLES } from '../data/roles';
import { useLang } from '../i18n/Lang';
import { useStore } from '../store/Store';

export default function Register() {
  const [params] = useSearchParams();
  const [role, pick] = useState(params.get('role') === 'buyer' ? 'buyer' : 'press');
  const [skills, setSkills] = useState({ types: [], finishes: [] });
  const [busy, setBusy] = useState(false);
  const { setRole, register } = useStore();
  const { tx, L } = useLang();
  const go = useNavigate();
  const press = role === 'press';

  const submit = async (e) => {
    e.preventDefault();
    if (__DEMO__) {
      setRole(role);
      toast(tx('ডেমোতে নমুনা অ্যাকাউন্ট দিয়ে ঢোকানো হলো', 'This is a demo, so you are in a sample account'));
      return go(ROLES[role].home);
    }
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    const mine = await register({
      role, name: f['r-name'], license: f['r-lic'], place: f['r-place'], phone: f['r-phone'], email: f['r-email'], password: f['r-password'],
      ...(press && { machine: f['r-machine'], ...skills }),
    });
    setBusy(false);
    if (mine) {
      toast(tx('অ্যাকাউন্ট খোলা হয়েছে', 'Your account is ready'));
      go(ROLES[mine].home);
    }
  };
  const chips = (k, label, all) => (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {all.map((x) => <button key={x.id} type="button" className="chip" aria-pressed={skills[k].includes(x.id)} onClick={() => setSkills({ ...skills, [k]: skills[k].includes(x.id) ? skills[k].filter((y) => y !== x.id) : [...skills[k], x.id] })}>{L(x)}</button>)}
      </div>
    </fieldset>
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
        <Field id="r-name" label={press ? tx('প্রেসের নাম', 'Press name') : tx('কোম্পানির নাম', 'Company name')} autoComplete="organization" maxLength={200} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="r-lic" label={tx('ট্রেড লাইসেন্স নম্বর', 'Trade licence number')} maxLength={100} />
          <div><label className="label" htmlFor="r-place">{tx('জেলা', 'District')}</label><select id="r-place" name="r-place" className="field">{PLACES.map((p) => <option key={p.id} value={p.id}>{L(p)}</option>)}</select></div>
        </div>
        {press && <Field id="r-machine" label={tx('প্রধান মেশিন', 'Main machine')} maxLength={200} placeholder={tx('যেমন: ৪ রঙের অফসেট, ২৮ × ৪০ ইঞ্চি', 'For example: 4-colour offset, 28 × 40 inch')} />}
        {!__DEMO__ && press && chips('types', tx('কী কী ছাপেন', 'What you print'), JOB_TYPES)}
        {!__DEMO__ && press && chips('finishes', tx('কী কী ফিনিশিং পারেন', 'Finishing you can do'), FINISHES)}
        <Field id="r-phone" label={tx('মোবাইল নম্বর', 'Mobile number')} type="tel" autoComplete="tel" maxLength={30} placeholder={tx('০১XXX XXXXXX', '01XXX XXXXXX')} />
        {!__DEMO__ && (
          <>
            <Field id="r-email" label={tx('ইমেইল, না থাকলে ফাঁকা রাখুন', 'Email, if you have one')} type="email" autoComplete="email" required={false} maxLength={200} />
            <Field id="r-password" label={tx('পাসওয়ার্ড, কমপক্ষে ৮ অক্ষর', 'Password, at least 8 characters')} type="password" autoComplete="new-password" minLength={8} maxLength={128} />
          </>
        )}
        <button type="submit" className="btn btn-solid w-full" disabled={busy}>{tx('নিবন্ধন করুন', 'Register')}</button>
      </form>
      <p className="mt-5">{tx('আগে থেকেই আছেন?', 'Already registered?')} <Link to="/login" className="link">{tx('লগইন করুন', 'Log in')}</Link></p>
    </AuthShell>
  );
}
