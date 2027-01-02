import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import AuthShell from '../components/AuthShell';
import Field from '../components/Field';
import { ROLES } from '../data/roles';
import { useLang } from '../i18n/Lang';
import { useStore } from '../store/Store';

export default function Account() {
  const { role, changePassword } = useStore();
  const { tx } = useLang();
  const go = useNavigate();
  const [old, setOld] = useState('');
  const [fresh, setFresh] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    if (!(await changePassword(old, fresh))) return;
    toast(tx('পাসওয়ার্ড বদলেছে', 'Password changed'));
    go(ROLES[role].home);
  };
  return (
    <AuthShell title={tx('পাসওয়ার্ড বদলান', 'Change password')} lead={tx('বদলালে অন্য সব ফোন আর কম্পিউটার থেকে লগআউট হয়ে যাবে।', 'This logs you out on every other phone and computer.')}>
      <form onSubmit={submit} className="space-y-4">
        <Field id="a-old" label={tx('এখনকার পাসওয়ার্ড', 'Current password')} type="password" autoComplete="current-password" maxLength={128} value={old} onChange={(e) => setOld(e.target.value)} />
        <Field id="a-new" label={tx('নতুন পাসওয়ার্ড, কমপক্ষে ৮ অক্ষর', 'New password, at least 8 characters')} type="password" autoComplete="new-password" minLength={8} maxLength={128} value={fresh} onChange={(e) => setFresh(e.target.value)} />
        <button type="submit" className="btn btn-solid w-full">{tx('পাসওয়ার্ড বদলান', 'Change password')}</button>
      </form>
    </AuthShell>
  );
}
