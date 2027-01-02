import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useLang } from '../i18n/Lang';
import { useStore } from '../store/Store';

const LINKS = [
  ['/tenders', 'টেন্ডার', 'Tenders'], ['/companies', 'কোম্পানি', 'Companies'], ['/about', 'যেভাবে চলে', 'How it works'], ['/pricing', 'প্রেসের ধাপ', 'Press levels'],
  ['/register?role=buyer', 'কোম্পানির নিবন্ধন', 'Register a company'], ['/register?role=press', 'প্রেসের নিবন্ধন', 'Register a press'],
];

export default function Footer() {
  const { role, reset } = useStore();
  const { tx } = useLang();
  return (
    <footer className="bg-ink text-paper">
      <div className="wrap grid gap-10 py-16 lg:grid-cols-[7fr_5fr] lg:items-end">
        <p className="display text-section max-w-[18ch]">{tx('কোম্পানি থেকে সরাসরি প্রেসে', 'From the company straight to the press')}</p>
        <ul className="grid gap-x-8 sm:grid-cols-2">
          {LINKS.map(([to, bn, en]) => <li key={to}><Link to={to} className="inline-block py-2 font-bold hover:text-accent-2">{tx(bn, en)}</Link></li>)}
        </ul>
        {__DEMO__ && <><p className="max-w-[60ch] text-paper-2">{tx('এটা একটা ডেমো। সব কোম্পানি, প্রেস, টেন্ডার আর দর নমুনা হিসেবে বানানো।', 'This is a demo. Every company, press, tender and bid is made-up sample data.')}</p>
        <div><button type="button" onClick={() => { reset(); toast(tx('ডেমো শুরুর অবস্থায় ফিরেছে', 'Demo is back to the start')); }} className="btn btn-sm">{tx('ডেমো শুরু থেকে দেখুন', 'Restart the demo')}</button></div></>}
        {!__DEMO__ && role && <div><Link to="/account" className="btn btn-sm">{tx('পাসওয়ার্ড বদলান', 'Change password')}</Link></div>}
      </div>
    </footer>
  );
}
