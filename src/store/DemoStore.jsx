import { useEffect, useMemo, useState } from 'react';
import { seed } from '../data/seed';
import { COMPANIES } from '../data/companies';
import { MY_PRESS, pressOf } from '../data/presses';
import { OUTSIDE } from '../data/online';
import { Ctx, bidUnit, isOpen } from './context';

// সার্ভার ছাড়া ডেমো (GitHub Pages): সব অবস্থা এই ব্রাউজারেই থাকে। আসল সাইট চলে ApiStore দিয়ে।
const KEY = 'press-demo-v5';
const MAX_AGE = 3 * 86400000; // পুরোনো ডেমো ডেটার টেন্ডারের সময় শেষ হয়ে যায়, তাই নতুন করে শুরু হয়

const load = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && Date.now() - saved.started < MAX_AGE) return saved;
  } catch {
    // স্টোরেজ বন্ধ বা নষ্ট হলে নমুনা ডেটা দিয়েই চলবে
  }
  return { ...seed(), started: Date.now() };
};

const self = pressOf(MY_PRESS);
// ডেমোতে কিছু আনতে হয় না, তাই সব সময় 'ready'
const loads = new Proxy({}, { get: () => 'ready' });

export function StoreProvider({ children }) {
  const [s, set] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch {
      // সেভ না হলেও ডেমো চলবে
    }
  }, [s]);

  const api = useMemo(() => {
    const patch = (fn) => set((old) => ({ ...old, ...fn(old) }));
    return {
      load: () => {},
      setRole: (role) => patch(() => ({ role })),
      enterCompany: (company) => patch(() => ({ role: 'buyer', company })),
      reset: () => set((old) => ({ ...seed(), role: old.role, company: old.company, started: Date.now() })),
      addTender: ({ company, source, ...t }) => {
        const id = `PR-${Date.now().toString().slice(-5)}`;
        patch((o) => {
          const all = [...COMPANIES, ...OUTSIDE, ...o.added];
          // অ্যাডমিন অন্য কোম্পানির টেন্ডার তুললে কোম্পানিটাও তালিকায় আসে
          const c = !company ? all.find((x) => x.id === o.company)
            : all.find((x) => x.managed && x.name.en.toLowerCase() === company.trim().toLowerCase()) ?? { id: `out-${id}`, name: { bn: company.trim(), en: company.trim() }, does: '', place: t.place, managed: true };
          return {
            added: all.includes(c) ? o.added : [...o.added, c],
            tenders: [{ ...t, id, source, noBudget: t.max == null, buyer: c.name, buyerId: c.id, verified: !company, status: 'open' }, ...o.tenders],
          };
        });
        return id;
      },
      addBid: (bid) => {
        patch((o) => {
          const id = `${bid.tender}-${MY_PRESS}`;
          return { bids: [...o.bids.filter((b) => b.id !== id), { ...bid, similar: 8, id, press: MY_PRESS, status: 'sent' }] };
        });
        return true;
      },
      shortlist: ({ id }) =>
        patch((o) => ({ bids: o.bids.map((b) => (b.id === id ? { ...b, status: b.status === 'short' ? 'sent' : 'short' } : b)) })),
      pickTop: (tender, count) =>
        patch((o) => {
          const top = new Set(o.bids.filter((b) => b.tender === tender).sort((a, b) => bidUnit(a) - bidUnit(b) || a.days - b.days).slice(0, count).map((b) => b.id));
          return { bids: o.bids.map((b) => (b.tender === tender ? { ...b, status: top.has(b.id) ? 'short' : 'sent' } : b)) };
        }),
      callFinal: (id, final) => {
        patch((o) => ({ tenders: o.tenders.map((t) => (t.id === id ? { ...t, called: true, final } : t)) }));
        return true;
      },
      award: ({ tender, id }) =>
        patch((o) => ({
          tenders: o.tenders.map((t) => (t.id === tender ? { ...t, status: 'awarded' } : t)),
          bids: o.bids.map((b) => (b.tender !== tender ? b : { ...b, status: b.id === id ? 'won' : 'lost' })),
        })),
      ask: (tender, q) => {
        patch((o) => ({ questions: [...o.questions, { id: Date.now(), tender, by: self.name, q, a: '' }] }));
        return true;
      },
      answer: (id, a) => patch((o) => ({ questions: o.questions.map((x) => (x.id === id ? { ...x, a } : x)) })),
      decide: (id, status) => {
        patch((o) => ({
          queue: o.queue.map((x) => (x.id === id ? { ...x, status } : x)),
          myTier: id === 'upgrade' && status === 'ok' ? 3 : o.myTier,
        }));
        return true;
      },
      requestUpgrade: () => {
        patch((o) => ({
          queue: [
            { id: 'upgrade', name: self.name, kind: { bn: 'প্রিমিয়াম ধাপের আবেদন', en: 'Premium level request' }, license: { bn: 'নমুনা-২২৮', en: 'SAMPLE-228' }, doc: { bn: 'মেশিনের তালিকা ও আগের কাজ', en: 'Machine list and past jobs' }, place: self.place, status: 'wait' },
            ...o.queue.filter((x) => x.id !== 'upgrade'),
          ],
        }));
        return true;
      },
    };
  }, []);

  // রেট শুধু কাজটা যে কোম্পানির সে আর যাচাই দল দেখে। প্রেস দেখে খোলা কাজের বাজেট, আর যেখানে নিজে দর দিয়েছে।
  const ownsRates = (t) => s.role === 'admin' || (s.role === 'buyer' && t.buyerId === s.company);
  const runs = (t) => (s.role === 'buyer' && t.buyerId === s.company) || (s.role === 'admin' && !!t.source);
  const seesMoney = (t) => t.noBudget || ownsRates(t) || (s.role === 'press' && (isOpen(t) || s.bids.some((b) => b.tender === t.id && b.press === MY_PRESS)));

  const me = { ...self, tier: s.myTier, status: 'approved', request: s.queue.find((q) => q.id === 'upgrade')?.status };
  const bidsOn = (t) => s.bids.filter((b) => b.tender === t.id).length;

  const companies = [...COMPANIES, ...OUTSIDE, ...s.added];
  const companyOf = (id) => companies.find((c) => c.id === id) ?? companies[0];

  return <Ctx.Provider value={{ ...s, ...api, loads, me, companies, companyOf, runs, pressOf, bidsOn, seesMoney, ownsRates }}>{children}</Ctx.Provider>;
}
