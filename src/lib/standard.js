// প্রেসের স্ট্যান্ডার্ড: যাচাই করা কাগজ আর আগের কাজ থেকে নিজে নিজে হিসাব হয়, কেউ হাতে বসায় না।
// সংখ্যাগুলো সরকারি কেনাকাটার নিয়মের কাছাকাছি (BPPA-র e-PG3): আগের একটা কাজ নতুন কাজের ৬০ থেকে ৮০ শতাংশ টাকার হতে হয়, আর অভিজ্ঞতা অন্তত ৩ বছর।
import { docOf } from '../data/options.js';
import { daysLeft, latin } from './format.js';

export const CORE = ['trade', 'tin', 'bin', 'vat', 'bgpress', 'fire', 'bank'];
const SHARE = 0.8; // আগের সবচেয়ে বড় কাজ নতুন কাজের অন্তত কত অংশ হতে হবে
const RECENT = 5; // কত বছরের মধ্যের কাজ ধরা হয়। server/queries.js-এর FACTS-এও একই সংখ্যা।
const GRADES = [
  { grade: 'A', papers: CORE, work: 5000000, years: 3 },
  { grade: 'B', papers: ['trade', 'tin', 'bin', 'fire'], work: 1000000, years: 0 },
  { grade: 'C', papers: ['trade', 'tin', 'bin'], work: 0, years: 0 },
];
const thisYear = () => new Date().getFullYear();

// সার্ভার এটা SQL দিয়ে করে (server/queries.js)। এখানকারটা ডেমোর জন্য, আর কাগজ মুছলে সাথে সাথে দেখানোর জন্য।
export function factsOf(papers) {
  const ok = papers.filter((d) => d.status === 'ok' && (!d.expires || daysLeft(d.expires) >= 0));
  const works = ok.map((d) => d.work).filter(Boolean);
  const big = Math.max(0, ...works.filter((w) => w.year >= thisYear() - RECENT).map((w) => w.amount));
  return { kinds: [...new Set(ok.map((d) => d.kind))].sort(), big: big || null, from: works.length ? Math.min(...works.map((w) => w.year)) : null };
}

// grade: A, B, C বা null। fit: কত টাকার কাজ পর্যন্ত প্রমাণ আছে। next: পরের ধাপে যেতে কী কী বাকি।
export function standardOf(facts) {
  const { kinds, big, from } = facts ?? { kinds: [], big: null, from: null };
  const years = from ? thisYear() - from : 0;
  const lack = (g) => ({ grade: g.grade, papers: g.papers.filter((k) => !kinds.includes(k)), work: (big ?? 0) < g.work ? g.work : 0, years: years < g.years ? g.years : 0 });
  const at = GRADES.findIndex((g) => { const l = lack(g); return !l.papers.length && !l.work && !l.years; });
  const next = at === 0 ? null : lack(GRADES[(at < 0 ? GRADES.length : at) - 1]);
  return { grade: at < 0 ? null : GRADES[at].grade, big, fit: big ? big / SHARE : 0, years, have: CORE.filter((k) => kinds.includes(k)), next };
}

// "২ কোটি ৫০ লাখ", "50 lakh" বা "2,00,00,000" থেকে টাকা
export function takaFrom(text) {
  const s = latin(text ?? '').toLowerCase().replaceAll(',', '');
  return Math.round([...s.matchAll(/(\d+(?:\.\d+)?)\s*(কোটি|crore|লাখ|লক্ষ|lakh|lac|হাজার|thousand)?/g)]
    .reduce((sum, [, v, unit]) => sum + v * (!unit ? 1 : /কোটি|crore/.test(unit) ? 1e7 : /হাজার|thousand/.test(unit) ? 1e3 : 1e5), 0));
}

// একটা কাগজের তথ্য মিলিয়ে দেখে আর নম্বর এক রকম করে লেখে। ভুল থাকলে { error }। সার্ভার আর ডেমো দুটোই এটা চালায়।
export function tidyPaper({ kind, detail, expires, work, account }) {
  const out = { kind, detail, expires, work: null, account: null };
  const digits = latin(detail).replace(/[\s-]/g, '');
  if (!detail) return { error: 'invalid' };
  if (docOf(kind).until === 'must' && !expires) return { error: 'need_expiry' };
  if (kind === 'tin') {
    if (!/^\d{12}$/.test(digits)) return { error: 'bad_tin' };
    out.detail = digits;
  }
  if (kind === 'bin') {
    if (!/^\d{13}$/.test(digits)) return { error: 'bad_bin' };
    out.detail = `${digits.slice(0, 9)}-${digits.slice(9)}`;
  }
  if (kind === 'work') {
    if (!work?.client || !(work.year >= 1950 && work.year <= thisYear()) || !(work.amount >= 1000 && work.amount <= 1e11)) return { error: 'bad_work' };
    out.work = work;
  }
  if (kind === 'bank') {
    const number = latin(account?.number ?? '').replace(/[\s-]/g, '');
    if (!account?.holder || !/^\d{8,20}$/.test(number)) return { error: 'bad_account' };
    out.account = { holder: account.holder, number };
  }
  return out;
}
