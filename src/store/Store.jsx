import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { seed, MY_PRESS, BUYER, pressOf } from '../data/seed';
import { daysLeft } from '../lib/format';

// ব্যাকএন্ড আসার আগে পর্যন্ত সব অবস্থা ব্রাউজারেই থাকে।
const KEY = 'press-demo-v2';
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

const me = pressOf(MY_PRESS);
const Ctx = createContext(null);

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
      setRole: (role) => patch(() => ({ role })),
      reset: () => set((old) => ({ ...seed(), role: old.role, started: Date.now() })),
      addTender: (t) => {
        const id = `PR-${Date.now().toString().slice(-5)}`;
        patch((o) => ({
          tenders: [{ ...t, id, buyer: BUYER.name, buyerId: BUYER.id, verified: true, status: 'open' }, ...o.tenders],
        }));
        return id;
      },
      addBid: (bid) =>
        patch((o) => {
          const id = `${bid.tender}-${MY_PRESS}`;
          return { bids: [...o.bids.filter((b) => b.id !== id), { ...bid, id, press: MY_PRESS, status: 'sent' }] };
        }),
      shortlist: (id) =>
        patch((o) => ({ bids: o.bids.map((b) => (b.id === id ? { ...b, status: b.status === 'short' ? 'sent' : 'short' } : b)) })),
      award: (tender, id) =>
        patch((o) => ({
          tenders: o.tenders.map((t) => (t.id === tender ? { ...t, status: 'awarded' } : t)),
          bids: o.bids.map((b) => (b.tender !== tender ? b : { ...b, status: b.id === id ? 'won' : 'lost' })),
        })),
      ask: (tender, by, q) => patch((o) => ({ questions: [...o.questions, { id: Date.now(), tender, by, q, a: '' }] })),
      answer: (id, a) => patch((o) => ({ questions: o.questions.map((x) => (x.id === id ? { ...x, a } : x)) })),
      decide: (id, status) =>
        patch((o) => ({
          queue: o.queue.map((x) => (x.id === id ? { ...x, status } : x)),
          myTier: id === 'upgrade' && status === 'ok' ? 3 : o.myTier,
        })),
      requestUpgrade: () =>
        patch((o) => ({
          queue: [
            { id: 'upgrade', name: me.name, kind: { bn: 'প্রিমিয়াম ধাপের আবেদন', en: 'Premium level request' }, license: { bn: 'নমুনা-২২৮', en: 'SAMPLE-228' }, doc: { bn: 'মেশিনের তালিকা ও আগের কাজ', en: 'Machine list and past jobs' }, place: me.place, status: 'wait' },
            ...o.queue.filter((x) => x.id !== 'upgrade'),
          ],
        })),
    };
  }, []);

  return <Ctx.Provider value={{ ...s, ...api }}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);

export const bidUnit = (b) => b.paper + b.print + b.finish + b.delivery;
export const isOpen = (t) => t.status === 'open' && daysLeft(t.deadline) >= 0;
