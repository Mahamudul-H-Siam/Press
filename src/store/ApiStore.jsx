import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useLang } from '../i18n/Lang';
import { TIERS } from '../data/tiers';
import { packFile } from '../lib/file';
import { factsOf } from '../lib/standard';
import { Ctx } from './context';
import { errorText } from './errors';

// আসল সাইট: সব ডেটা সার্ভারের ডাটাবেজ থেকে আসে। রেট দেখার অনুমতি না থাকলে সার্ভার সেটা পাঠায়ই না।
// body সাধারণত JSON, আর ছবি হলে ফাইলটা যেমন আছে তেমনই যায়
async function call(method, path, body) {
  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers: body && { 'content-type': body instanceof Blob ? body.type : 'application/json' }, body: body instanceof Blob ? body : body && JSON.stringify(body) });
  } catch {
    throw new Error('offline');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error ?? (res.status >= 502 ? 'offline' : 'server'));
  return data;
}
// সার্ভার একসাথে অল্প কয়টা ছবি নেয়, তাই ব্যস্ত থাকলে একটু পরে আবার
async function patiently(fn) {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (e) {
      if (e.message !== 'busy' || i === 5) throw e;
      await new Promise((done) => { setTimeout(done, i * 2000); });
    }
  }
}
async function allPages(query) {
  const out = [];
  let next = '';
  do {
    const page = await call('GET', `/tenders?limit=200${query}${next && `&cursor=${next}`}`);
    out.push(...page.tenders);
    next = page.next;
  } while (next);
  return out;
}

const merge = (old, list) => [...new Map([...old, ...list].map((x) => [x.id, x])).values()];
// এক টেন্ডারের সব নতুন করে এলে পুরোনোগুলোর জায়গায় বসে
const swap = (old, list, tender) => [...old.filter((x) => x.tender !== tender), ...list];

const p = (bn, en) => ({ bn, en });
const LICENCE = p('ট্রেড লাইসেন্স', 'Trade licence');
const toQueue = (a) => ({
  ...a,
  kind: a.kind === 'company_signup' ? p('নতুন কোম্পানি', 'New company') : a.kind === 'press_signup' ? p('নতুন প্রেস', 'New press')
    : p(`আবেদন: ${TIERS[a.tier - 1].name.bn}`, `Wants to be: ${TIERS[a.tier - 1].name.en}`),
  doc: LICENCE,
});

const START = { role: null, myCompany: null, me: null, companies: [], tenders: [], bids: [], questions: [], queue: [], papers: [], checks: [], profiles: {}, loads: {} };

export function StoreProvider({ children }) {
  const { tx } = useLang();
  const [s, set] = useState({ ...START, boot: 'loading', visit: 0 });
  const say = useRef();
  useEffect(() => {
    say.current = (e) => toast(tx(...errorText(e.message)));
  }, [tx]);
  // লগইন বা লগআউটের আগে চাওয়া উত্তর পরে এলে সেটা আর বসানো হয় না
  const visit = useRef(0);

  // কে ঢুকেছে সেটা বদলালে আগের সব ডেটা ফেলে দিয়ে নতুন করে আনা হয়, কারণ কী দেখা যাবে সেটাও বদলায়
  const enter = useCallback(async () => {
    const at = ++visit.current;
    const [who, companies] = await Promise.all([call('GET', '/auth/me'), call('GET', '/companies')]);
    if (at === visit.current) set({ ...START, role: who.role, myCompany: who.company, me: who.press, companies, boot: 'ready', visit: at });
    return who.role;
  }, []);
  const boot = useCallback(() => {
    set((o) => ({ ...o, boot: 'loading' }));
    enter().catch(() => set((o) => ({ ...o, boot: 'error' })));
  }, [enter]);
  useEffect(boot, [boot]);

  const load = useMemo(() => {
    const putTender = (o, { tender, bids, questions }) => ({
      tenders: merge(o.tenders, [tender]), bids: swap(o.bids, bids, tender.id), questions: swap(o.questions, questions, tender.id),
    });
    const GET = {
      open: async () => { const list = await allPages(''); return (o) => ({ tenders: merge(o.tenders, list) }); },
      company: async (id) => { const list = id ? await allPages(`&company=${encodeURIComponent(id)}`) : []; return (o) => ({ tenders: merge(o.tenders, list) }); },
      tender: async (id) => { const one = await call('GET', `/tenders/${encodeURIComponent(id)}`); return (o) => putTender(o, one); },
      work: async () => { const w = await call('GET', '/me/work'); return (o) => ({ tenders: merge(o.tenders, w.tenders), bids: w.bids, questions: w.questions }); },
      queue: async () => { const q = (await call('GET', '/admin/applications')).map(toQueue); return () => ({ queue: q }); },
      papers: async () => { const papers = await call('GET', '/press/papers'); return () => ({ papers }); },
      checks: async () => { const checks = await call('GET', '/admin/papers'); return () => ({ checks }); },
      profile: async (id) => { const one = await call('GET', `/presses/${encodeURIComponent(id)}`); return (o) => ({ profiles: { ...o.profiles, [id]: one } }); },
    };
    const run = async (kind, id) => {
      const at = visit.current;
      const key = `${kind}:${id}`;
      const done = (state, patch) => at === visit.current && set((o) => ({ ...o, ...patch?.(o), loads: { ...o.loads, [key]: state } }));
      try {
        done('ready', await GET[kind](id));
      } catch (e) {
        // আগে একবার এসে থাকলে সেটাই দেখানো চলে
        if (at === visit.current) set((o) => ({ ...o, loads: { ...o.loads, [key]: e.message === 'not_found' ? 'missing' : o.loads[key] === 'ready' ? 'ready' : 'error' } }));
      }
    };
    return { run, putTender };
  }, []);

  const api = useMemo(() => {
    // ঠিকমতো হলে ফল (বা true) ফেরত দেয়, ভুল হলে বার্তা দেখিয়ে false
    const act = (fn) => async (...args) => {
      try {
        return (await fn(...args)) ?? true;
      } catch (e) {
        if (e.message === 'login_needed') boot();
        say.current(e);
        return false;
      }
    };
    const save = async (method, path, body) => {
      const at = visit.current;
      const one = await call(method, path, body);
      if (at === visit.current) set((o) => ({ ...o, ...load.putTender(o, one) }));
    };
    // কাগজ বদলালে স্ট্যান্ডার্ডও সাথে সাথে বদলায়
    const putPapers = (papers) => set((o) => ({ ...o, papers, me: o.me && { ...o.me, facts: factsOf(papers) } }));
    const at = (id) => `/tenders/${encodeURIComponent(id)}`;
    return {
      login: act(async (who, password) => { await call('POST', '/auth/login', { who, password }); return enter(); }),
      register: act(async (f) => { await call('POST', '/auth/register', f); return enter(); }),
      logout: act(async () => { await call('POST', '/auth/logout'); await enter(); }),
      changePassword: act((old, password) => call('POST', '/auth/password', { old, password })),
      addTender: act(async (t) => {
        const { id } = await call('POST', '/tenders', t);
        // প্রথম টেন্ডারের পর কোম্পানিটা সবার তালিকায় আসে
        call('GET', '/companies').then((companies) => set((o) => ({ ...o, companies })), () => {});
        return id;
      }),
      addPicture: act((id, { file, name }) => patiently(() => save('POST', `${at(id)}/pictures?name=${encodeURIComponent(name.slice(-200))}`, file))),
      removePicture: act((id, picture) => save('DELETE', `${at(id)}/pictures/${picture}`)),
      addBid: act(({ tender, ...bid }) => save('PUT', `${at(tender)}/bid`, bid)),
      shortlist: act((b) => save('PUT', `${at(b.tender)}/shortlist`, { press: b.press, on: b.status !== 'short' })),
      pickTop: act((id, count) => save('PUT', `${at(id)}/top`, { count })),
      callFinal: act((id, final) => save('PUT', `${at(id)}/final`, final)),
      award: act((b) => save('POST', `${at(b.tender)}/award`, { press: b.press })),
      ask: act((tender, text) => save('POST', `${at(tender)}/questions`, { text })),
      answer: act((id, text) => save('PUT', `/questions/${id}/answer`, { text })),
      decide: act(async (id, status) => { const q = await call('POST', `/admin/applications/${id}/decision`, { status }); set((o) => ({ ...o, queue: q.map(toQueue) })); }),
      addPaper: act(async ({ file, ...x }) => { const papers = await call('POST', '/press/papers', { ...x, file: await packFile(file) }); putPapers(papers); }),
      removePaper: act(async (id) => { const papers = await call('DELETE', `/press/papers/${id}`); putPapers(papers); }),
      checkPaper: act(async (id, status) => { const checks = await call('POST', `/admin/papers/${id}/decision`, { status }); set((o) => ({ ...o, checks })); }),
      requestUpgrade: act(async () => { const who = await call('POST', '/press/application'); set((o) => ({ ...o, me: who.press })); }),
      saveSkills: act(async (skills) => { const who = await call('PATCH', '/press', skills); set((o) => ({ ...o, me: who.press })); }),
    };
  }, [boot, enter, load]);

  // visit বদলালে load নতুন হয়, তাই খোলা পাতা নিজে থেকেই আবার ডেটা আনে
  const ask = useMemo(() => (s.visit ? (kind, id) => load.run(kind, id) : () => {}), [load, s.visit]);

  const value = useMemo(() => {
    const company = s.myCompany?.id ?? null;
    const companyOf = (id) => s.companies.find((c) => c.id === id) ?? (company && id === company ? s.myCompany : s.companies[0]);
    const pressOf = (id) => s.bids.find((b) => b.press === id)?.by ?? s.me;
    const ownsRates = (t) => s.role === 'admin' || (s.role === 'buyer' && t.buyerId === company);
    const runs = (t) => (s.role === 'buyer' && t.buyerId === company) || (s.role === 'admin' && !!t.source);
    return {
      ...s, ...api, load: ask, company, companyOf, pressOf, ownsRates, runs,
      profileOf: (id) => s.profiles[id], myTier: s.me?.tier, bidsOn: (t) => t.bidCount, seesMoney: (t) => t.noBudget || t.max != null, seesPictures: (t) => t.pictures.length === t.pictureCount,
    };
  }, [s, api, ask]);

  if (s.boot !== 'ready') {
    return (
      <div className="wrap grid min-h-screen place-content-center gap-6 text-center" role="status">
        {s.boot === 'loading' ? <p className="text-lg">{tx('খুলছে', 'Loading')}</p> : (
          <>
            <p className="text-lg">{tx(...errorText('offline'))}</p>
            <div><button type="button" className="btn btn-solid" onClick={boot}>{tx('আবার চেষ্টা করুন', 'Try again')}</button></div>
          </>
        )}
      </div>
    );
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
