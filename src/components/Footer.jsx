import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useStore } from '../store/Store';
import { Logo } from './Header';

const LINKS = [
  ['/tenders', 'ছাপার কাজ'], ['/about', 'যেভাবে চলে'], ['/pricing', 'প্রেসের ধাপ'],
  ['/register?role=buyer', 'কোম্পানির নিবন্ধন'], ['/register?role=press', 'প্রেসের নিবন্ধন'],
];

export default function Footer() {
  const { reset } = useStore();
  return (
    <footer className="bg-ink text-white">
      <div className="wrap grid gap-8 py-12 md:grid-cols-[1.2fr_2fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-[34ch] text-sky">বাংলাদেশের ছাপার কাজ, কোম্পানি থেকে সরাসরি প্রেসে।</p>
        </div>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3">
          {LINKS.map(([to, l]) => <li key={to}><Link to={to} className="inline-block py-2 underline-offset-4 hover:underline">{l}</Link></li>)}
        </ul>
      </div>
      <div className="border-t border-white/20">
        <div className="wrap flex flex-wrap items-center justify-between gap-3 py-5 text-[15px] text-sky">
          <p>এটা একটা ডেমো। সব কোম্পানি, প্রেস, কাজ আর দর নমুনা হিসেবে বানানো।</p>
          <button onClick={() => { reset(); toast('ডেমো শুরুর অবস্থায় ফিরেছে'); }} className="min-h-11 font-semibold text-white underline underline-offset-4">ডেমো শুরু থেকে দেখুন</button>
        </div>
      </div>
    </footer>
  );
}
