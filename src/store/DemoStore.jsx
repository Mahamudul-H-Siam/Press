import { useEffect, useMemo, useState } from 'react';
import { seed } from '../data/seed';
import { COMPANIES } from '../data/companies';
import { MY_PRESS, pressOf } from '../data/presses';
import { OUTSIDE } from '../data/online';
import { boxSize } from '../lib/box';
import { inDays, toISO } from '../lib/format';
import { factsOf } from '../lib/standard';
import { Ctx, bidUnit, isOpen } from './context';

// সার্ভার ছাড়া ডেমো (GitHub Pages): সব অবস্থা এই ব্রাউজারেই থাকে। আসল সাইট চলে ApiStore দিয়ে।
const KEY = 'press-demo-v9';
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
const receipt = () => crypto.getRandomValues(new Uint32Array(1))[0].toString(16).toUpperCase().padStart(8, '0');
const stamp = () => `${toISO(new Date())} ${new Date().toTimeString().slice(0, 5)}`;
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
            tenders: [{ ...t, ...(t.box && { size: boxSize(t.box) }), id, source, noBudget: t.max == null, buyer: c.name, buyerId: c.id, verified: !company, status: 'open' }, ...o.tenders],
          };
        });
        return id;
      },
      // ডেমোতে ছবির ছোট কপিটাই শুধু এই ব্রাউজারে থাকে
      addPicture: (id, { key, name, width, height, preview, file }) => {
        const one = { id: key, name, width, height, preview, bytes: file.size };
        patch((o) => ({ tenders: o.tenders.map((t) => (t.id === id ? { ...t, pictures: [...(t.pictures ?? []), one] } : t)) }));
        return true;
      },
      removePicture: (id, picture) => {
        patch((o) => ({ tenders: o.tenders.map((t) => (t.id === id ? { ...t, pictures: t.pictures.filter((x) => x.id !== picture) } : t)) }));
        return true;
      },
      addBid: (bid) => {
        patch((o) => {
          const id = `${bid.tender}-${MY_PRESS}`;
          return { bids: [...o.bids.filter((b) => b.id !== id), { ...bid, similar: 8, id, press: MY_PRESS, status: 'sent', receipt: receipt(), sent: stamp() }] };
        });
        return true;
      },
      // শুধু ডেমোতে: অপেক্ষা না করে দর খোলার পরের ধাপ দেখা
      endBidding: (id) => patch((o) => ({ tenders: o.tenders.map((t) => (t.id === id ? { ...t, deadline: inDays(-1) } : t)) })),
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
      addPaper: ({ kind, detail, expires, work, account }) => {
        patch((o) => ({ papers: [{ id: Date.now(), press: MY_PRESS, kind, detail, expires: expires || null, work, account, status: 'wait', file: false }, ...o.papers] }));
        return true;
      },
      removePaper: (id) => {
        patch((o) => ({ papers: o.papers.filter((x) => x.id !== id) }));
        return true;
      },
      saveSkills: (skills) => {
        patch((o) => ({ skills: { ...o.skills, ...skills } }));
        return true;
      },
      checkPaper: (id, status) => {
        patch((o) => ({ papers: o.papers.map((x) => (x.id === id ? { ...x, status, seen: true } : x)) }));
        return true;
      },
      requestUpgrade: () => {
        patch((o) => ({
          queue: [
            { id: 'upgrade', name: self.name, kind: { bn: 'প্রিমিয়াম ধাপের আবেদন', en: 'Premium level request' }, license: { bn: 'নমুনা-২২৮', en: 'SAMPLE-228' }, doc: { bn: 'মেশিনের তালিকা ও আগের কাজ', en: 'Machine list and past work' }, place: self.place, status: 'wait' },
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
  const seesPictures = (t) => ownsRates(t) || (s.role === 'press' && (isOpen(t) || s.bids.some((b) => b.tender === t.id && b.press === MY_PRESS)));
  const seesMoney = (t) => t.noBudget || seesPictures(t);

  const factsFor = (id) => factsOf(s.papers.filter((x) => x.press === id));
  const me = { ...self, ...s.skills, facts: factsFor(MY_PRESS), tier: s.myTier, status: 'approved', request: s.queue.find((q) => q.id === 'upgrade')?.status };
  // দর চলার সময় প্রেস শুধু নিজের দর দেখে, আর কোম্পানি ও অ্যাডমিন শুধু কয়টা এসেছে সেটা
  const byId = new Map(s.tenders.map((t) => [t.id, t]));
  const bids = s.bids.filter((b) => (s.role === 'press' ? b.press === MY_PRESS : ownsRates(byId.get(b.tender)) && !isOpen(byId.get(b.tender))));
  const bidsOn = (t) => (isOpen(t) && !ownsRates(t) ? null : s.bids.filter((b) => b.tender === t.id).length);
  const questions = s.questions.map((q) => ({ ...q, mine: s.role === 'press' && q.by.en === self.name.en }));
  const papers = s.papers.filter((x) => x.press === MY_PRESS);
  const checks = s.papers.filter((x) => x.status === 'wait' || x.seen).map((x) => ({ ...x, name: pressOf(x.press).name }));
  const profileOf = (id) => {
    const x = id === MY_PRESS ? me : pressOf(id);
    if (!x) return undefined;
    const works = s.bids.filter((b) => b.press === id && b.status === 'won').map((b) => byId.get(b.tender)).sort((a, b) => b.deadline.localeCompare(a.deadline));
    return {
      ...x, facts: factsFor(id), types: x.types ?? [], finishes: x.finishes ?? [], machines: x.machines ?? [x.machine], checked: true, won: works.length,
      papers: s.papers.filter((d) => d.press === id && d.status === 'ok').map((d) => (d.account ? { ...d, account: { holder: d.account.holder, last: d.account.number.slice(-4) } } : d)),
      works: works.slice(0, 30).map((t) => ({ id: t.id, title: t.title, buyer: t.buyer, qty: t.qty, unit: t.unit, on: t.deadline })),
    };
  };

  const companies = [...COMPANIES, ...OUTSIDE, ...s.added];
  const companyOf = (id) => companies.find((c) => c.id === id) ?? companies[0];

  return <Ctx.Provider value={{ ...s, ...api, bids, questions, papers, checks, profileOf, loads, me, companies, companyOf, runs, pressOf: (id) => ({ ...pressOf(id), facts: factsFor(id) }), bidsOn, seesMoney, seesPictures, ownsRates }}>{children}</Ctx.Provider>;
}
