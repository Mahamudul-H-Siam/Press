import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { makeFormat } from '../lib/format';

// সাইট প্রতিবার ইংরেজিতে খোলে। বাংলা বেছে নিলে সেটা শুধু ওই বারের জন্য, কোথাও মনে রাখা হয় না।
// শুধু ?lang=bn দেওয়া লিংক সরাসরি বাংলায় খোলে।
const first = () => (new URLSearchParams(window.location.search).get('lang') === 'bn' ? 'bn' : 'en');

const Ctx = createContext(null);

// tx('বাংলা', 'English') পাতার লেখার জন্য। L({ bn, en }) ডেটার জন্য, সাধারণ লেখা হলে যেমন আছে তেমনই থাকে।
export function LangProvider({ children }) {
  const [lang, setLang] = useState(first);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = lang === 'en' ? 'Press: print tenders in Bangladesh' : 'Press: ছাপার কাজের টেন্ডার';
  }, [lang]);

  const api = useMemo(() => {
    const L = (x) => (x && typeof x === 'object' ? x[lang] : x);
    return { lang, setLang, L, tx: (bn, en) => (lang === 'en' ? en : bn), list: (xs) => xs.map(L).join(', '), ...makeFormat(lang) };
  }, [lang]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);
