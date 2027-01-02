import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useLang } from '../i18n/Lang';
import { useStore } from '../store/Store';
import { ROLES } from '../data/roles';

const NAV = [
  ['/tenders', 'ছাপার কাজ', 'Print jobs'],
  ['/companies', 'কোম্পানি', 'Companies'],
  ['/about', 'যেভাবে চলে', 'How it works'],
  ['/pricing', 'প্রেসের ধাপ', 'Press levels'],
];

export function Logo() {
  return <span className="display inline-block -rotate-3 rounded-[10px] border-4 border-white bg-accent px-3 py-2.5 text-xl leading-[1.2]! text-accent-ink">Press</span>;
}

function LangSwitch() {
  const { lang, setLang } = useLang();
  return (
    <div role="group" aria-label="Language / ভাষা" className="flex rounded-pill bg-ink-2 p-1">
      {[['en', 'English'], ['bn', 'বাংলা']].map(([k, label]) => (
        <button key={k} type="button" lang={k} aria-pressed={lang === k} onClick={() => setLang(k)}
          className={`min-h-9 rounded-pill px-3 text-sm font-bold whitespace-nowrap ${lang === k ? 'bg-accent-2 text-ink' : 'text-paper hover:text-accent-2'}`}>
          {label}
        </button>
      ))}
    </div>
  );
}

function RoleSelect({ id, onDone }) {
  const { role, setRole } = useStore();
  const { tx, L } = useLang();
  const go = useNavigate();
  return (
    <label htmlFor={id} className="flex items-center gap-2 text-sm whitespace-nowrap">
      {tx('ডেমো দেখুন', 'View demo as')}
      <select
        id={id}
        value={role ?? ''}
        onChange={(e) => {
          const r = e.target.value || null;
          setRole(r);
          go(r ? ROLES[r].home : '/');
          onDone?.();
        }}
        className="min-h-11 rounded-pill bg-paper px-3 font-bold text-ink"
      >
        <option value="">{tx('অতিথি', 'Guest')}</option>
        {Object.entries(ROLES).map(([k, r]) => <option key={k} value={k}>{L(r.label)}</option>)}
      </select>
    </label>
  );
}

export default function Header() {
  const [open, setOpen] = useState(false);
  const { role, logout } = useStore();
  const { tx } = useLang();
  const go = useNavigate();
  const close = () => setOpen(false);
  const cta = role ? [ROLES[role].home, tx('আমার ড্যাশবোর্ড', 'My dashboard')] : ['/login', tx('লগইন', 'Log in')];
  const leave = (cls) => <button type="button" className={cls} onClick={async () => { close(); if (await logout()) go('/'); }}>{tx('লগআউট', 'Log out')}</button>;
  const link = ({ isActive }) => `py-2 font-bold whitespace-nowrap hover:text-accent-2 ${isActive ? 'text-accent-2' : ''}`;

  return (
    <header className="sticky top-0 bg-ink text-paper" style={{ zIndex: 'var(--z-sticky-nav)' }}>
      <div className="wrap flex h-[76px] items-center gap-4 xl:gap-8">
        <Link to="/" onClick={close} aria-label={tx('Press, প্রথম পাতা', 'Press, home')}><Logo /></Link>
        <nav className="hidden items-center gap-6 lg:flex">
          {NAV.map(([to, bn, en]) => <NavLink key={to} to={to} className={link}>{tx(bn, en)}</NavLink>)}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <LangSwitch />
          <div className="hidden items-center gap-3 lg:flex">
            {__DEMO__ ? <RoleSelect id="role-top" /> : role && leave('btn btn-sm')}
            <Link to={cta[0]} className="btn btn-sm btn-light">{cta[1]}</Link>
          </div>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? tx('মেনু বন্ধ করুন', 'Close menu') : tx('মেনু খুলুন', 'Open menu')} className="grid size-11 place-items-center lg:hidden">
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
      </div>
      {open && (
        <div className="wrap flex flex-col gap-2 pb-6 text-lg lg:hidden">
          {NAV.map(([to, bn, en]) => <NavLink key={to} to={to} onClick={close} className={link}>{tx(bn, en)}</NavLink>)}
          {__DEMO__ && <div className="my-2"><RoleSelect id="role-menu" onDone={close} /></div>}
          <Link to={cta[0]} onClick={close} className="btn btn-light">{cta[1]}</Link>
          {!__DEMO__ && role && leave('btn')}
        </div>
      )}
    </header>
  );
}
