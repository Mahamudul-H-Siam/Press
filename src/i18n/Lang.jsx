import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { makeFormat } from '../lib/format';

const KEY = 'press-lang';
const first = () => {
  const asked = new URLSearchParams(window.location.search).get('lang');
  if (asked === 'en' || asked === 'bn') return asked;
  try {
    return localStorage.getItem(KEY) === 'en' ? 'en' : 'bn';
  } catch {
    return 'bn';
  }
};

const Ctx = createContext(null);

// tx('বাংলা', 'English') পাতার লেখার জন্য। L({ bn, en }) ডেটার জন্য, সাধারণ লেখা হলে যেমন আছে তেমনই থাকে।
export function LangProvider({ children }) {
  const [lang, setLang] = useState(first);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = lang === 'en' ? 'Press: print tenders in Bangladesh' : 'Press: ছাপার কাজের টেন্ডার';
    try {
      localStorage.setItem(KEY, lang);
    } catch {
      // মনে রাখা না গেলেও ভাষা বদলাবে
    }
  }, [lang]);

  const api = useMemo(() => {
    const L = (x) => (x && typeof x === 'object' ? x[lang] : x);
    return { lang, setLang, L, tx: (bn, en) => (lang === 'en' ? en : bn), list: (xs) => xs.map(L).join(', '), ...makeFormat(lang) };
  }, [lang]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);
