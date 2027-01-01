import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useStore } from '../store/Store';

export const ROLES = {
  buyer: { label: 'কোম্পানি', home: '/buyer' },
  press: { label: 'প্রেস', home: '/supplier' },
  admin: { label: 'অ্যাডমিন', home: '/admin' },
};
const NAV = [
  ['/tenders', 'ছাপার কাজ'],
  ['/about', 'যেভাবে চলে'],
  ['/pricing', 'প্রেসের ধাপ'],
];

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2 font-display text-[28px] leading-none font-extrabold">
      <svg viewBox="0 0 44 30" className="h-7" aria-hidden="true">
        <circle cx="15" cy="15" r="14" fill="var(--color-blue)" />
        <circle cx="29" cy="15" r="14" fill="var(--color-hot)" />
        <path d="M22 2.900a14 14 0 0 1 0 24.200 14 14 0 0 1 0-24.200Z" fill="var(--color-yellow)" />
      </svg>
      Press
    </span>
  );
}

function RoleSelect({ id, onDone }) {
  const { role, setRole } = useStore();
  const go = useNavigate();
  return (
    <label htmlFor={id} className="flex items-center gap-2 text-[15px] font-medium">
      ডেমো দেখুন
      <select
        id={id}
        value={role ?? ''}
        onChange={(e) => {
          const r = e.target.value || null;
          setRole(r);
          go(r ? ROLES[r].home : '/');
          onDone?.();
        }}
        className="min-h-11 rounded-md border border-[#a9abd0] bg-white px-2 text-[16px] font-semibold"
      >
        <option value="">অতিথি হয়ে</option>
        {Object.entries(ROLES).map(([k, r]) => <option key={k} value={k}>{r.label} হয়ে</option>)}
      </select>
    </label>
  );
}

export default function Header() {
  const [open, setOpen] = useState(false);
  const { role } = useStore();
  const close = () => setOpen(false);
  const cta = role ? [ROLES[role].home, 'আমার ড্যাশবোর্ড'] : ['/login', 'লগইন'];
  const link = ({ isActive }) => `py-2 font-medium underline-offset-8 hover:underline ${isActive ? 'underline decoration-hot decoration-[3px]' : ''}`;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white">
      <div className="wrap flex h-[68px] items-center justify-between gap-6">
        <Link to="/" onClick={close} aria-label="Press, প্রথম পাতা"><Logo /></Link>
        <nav className="hidden items-center gap-7 lg:flex">
          {NAV.map(([to, label]) => <NavLink key={to} to={to} className={link}>{label}</NavLink>)}
        </nav>
        <div className="hidden items-center gap-4 lg:flex">
          <RoleSelect id="role-top" />
          <Link to={cta[0]} className="btn btn-sm">{cta[1]}</Link>
        </div>
        <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? 'মেনু বন্ধ করুন' : 'মেনু খুলুন'} className="grid size-11 place-items-center lg:hidden">
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <div className="wrap flex flex-col gap-2 border-t border-line pt-3 pb-6 lg:hidden">
          {NAV.map(([to, label]) => <NavLink key={to} to={to} onClick={close} className={link}>{label}</NavLink>)}
          <div className="my-2"><RoleSelect id="role-menu" onDone={close} /></div>
          <Link to={cta[0]} onClick={close} className="btn">{cta[1]}</Link>
        </div>
      )}
    </header>
  );
}
