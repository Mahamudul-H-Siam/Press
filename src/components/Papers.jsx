import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { DOCS, docOf } from '../data/options';
import { useLang } from '../i18n/Lang';
import { inDays, num } from '../lib/format';
import { takaFrom, tidyPaper } from '../lib/standard';
import { useLoad, useStore } from '../store/Store';
import { errorText } from '../store/errors';
import { PaperLine, PaperStatus, Wait } from './Bits';
import Field from './Field';
import StandardCard from './StandardCard';

const EMPTY = { kind: 'trade', detail: '', expires: '', client: '', year: '', amount: '', holder: '', number: '' };

// কোন সাল থেকে চলছে। এটা প্রেসের নিজের কথা, তাই স্ট্যান্ডার্ডের হিসাবে ধরা হয় না।
function Since({ me }) {
  const { saveSkills } = useStore();
  const { tx } = useLang();
  const [year, setYear] = useState(me.since ? String(me.since) : '');
  const submit = async (e) => {
    e.preventDefault();
    const since = num(year);
    if (!(since >= 1900 && since <= new Date().getFullYear())) toast(tx(...errorText('bad_year')));
    else if (await saveSkills({ since })) toast(tx('সেভ হয়েছে', 'Saved'));
  };
  return (
    <form onSubmit={submit} className="mt-6 flex flex-wrap items-end gap-3">
      <div className="w-full max-w-[300px]"><Field id="p-since" inputMode="numeric" label={tx('কোন সাল থেকে প্রেস চলছে', 'Year your press started')} value={year} onChange={(e) => setYear(e.target.value)} /></div>
      <button type="submit" className="btn">{tx('সেভ করুন', 'Save')}</button>
    </form>
  );
}

// প্রেস কাগজ একবার দেয়। যাচাই হলে যে কোম্পানিতে দর দেয় সে এখান থেকেই দেখে।
export default function Papers({ me }) {
  const { papers, addPaper, removePaper, load } = useStore();
  const state = useLoad('papers');
  const { tx, L, lakh } = useLang();
  const [f, setF] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [round, setRound] = useState(0); // ফাইলের ঘর খালি করতে
  const on = (k) => ({ id: `p-${k}`, value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });

  const doc = docOf(f.kind);
  const amount = takaFrom(f.amount);

  const submit = async (e) => {
    e.preventDefault();
    const { kind, detail, expires } = f;
    const d = tidyPaper({
      kind, detail: detail.trim(), expires: doc.until ? expires : '',
      work: { client: f.client.trim(), year: num(f.year), amount: takaFrom(f.amount) },
      account: { holder: f.holder.trim(), number: f.number },
    });
    if (d.error) {
      toast(tx(...errorText(d.error)));
      return;
    }
    setBusy(true);
    const ok = await addPaper({ kind, detail: d.detail, expires: d.expires, ...(d.work && { work: d.work }), ...(d.account && { account: d.account }), file });
    setBusy(false);
    if (!ok) return;
    setF(EMPTY);
    setFile(null);
    setRound(round + 1);
    toast(tx('কাগজ যাচাইয়ে গেছে', 'Sent to be checked'));
  };
  const remove = async (d) => {
    if (await removePaper(d.id)) toast(tx(`${L(docOf(d.kind))} মুছে গেছে`, `${L(docOf(d.kind))} removed`));
  };

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2>{tx('কাগজপত্র', 'Your papers')}</h2>
          <p className="mt-2 max-w-[60ch]">{tx('একবার দিলেই হয়। যাচাইয়ের পর যে কোম্পানিতে দর দেবেন, দর খোলার সময় সে এগুলো দেখতে পাবে।', 'Give each paper once. After it is checked, a company you bid to can open it when the bids open.')}</p>
        </div>
        <Link to={`/presses/${me.id}`} className="link py-2">{tx('কোম্পানি যা দেখে', 'See what companies see')}</Link>
      </div>
      <div className="mt-6"><StandardCard facts={me.facts} mine /></div>
      <Since me={me} />
      <div className="mt-8 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
        {state !== 'ready' ? <Wait state={state} retry={() => load('papers', '')} /> : (
          <ul className="divide-y divide-rule border-y border-rule">
            {papers.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
                <PaperLine d={d} />
                <div className="flex items-center gap-3"><PaperStatus d={d} /><button type="button" className="btn btn-sm" aria-label={tx(`${L(docOf(d.kind))} মুছুন`, `Remove ${L(docOf(d.kind))}`)} onClick={() => remove(d)}>{tx('মুছুন', 'Remove')}</button></div>
              </li>
            ))}
            {!papers.length && <li className="py-5">{tx('এখনো কোনো কাগজ দেননি।', 'No papers yet.')}</li>}
          </ul>
        )}
        <form onSubmit={submit} className="space-y-4 rounded-card bg-paper-2 p-5 sm:p-6">
          <h3>{tx('কাগজ যোগ করুন', 'Add a paper')}</h3>
          <div><label className="label" htmlFor="p-kind">{tx('কোন কাগজ', 'Which paper')}</label><select className="field" {...on('kind')}>{DOCS.map((d) => <option key={d.id} value={d.id}>{L(d)}</option>)}</select></div>
          <Field label={L(doc.hint)} maxLength="300" {...on('detail')} />
          {f.kind === 'work' && (
            <>
              <Field label={tx('কোন কোম্পানির কাজ', 'Which company it was for')} maxLength="200" {...on('client')} />
              <Field label={tx('কোন বছর', 'Which year')} inputMode="numeric" maxLength="4" {...on('year')} />
              <div>
                <Field label={tx('মোট কত টাকার কাজ', 'Total amount in taka')} placeholder={tx('যেমন ২ কোটি ৫০ লাখ', 'For example 2 crore 50 lakh')} maxLength="40" {...on('amount')} />
                {amount > 0 && <p className="mt-1 text-sm font-bold" aria-live="polite">{lakh(amount)}</p>}
              </div>
            </>
          )}
          {f.kind === 'bank' && (
            <>
              <Field label={tx('অ্যাকাউন্ট কার নামে', 'Account name')} maxLength="200" autoComplete="off" {...on('holder')} />
              <Field label={tx('অ্যাকাউন্ট নম্বর', 'Account number')} inputMode="numeric" maxLength="30" autoComplete="off" {...on('number')} />
              <p className="text-sm">{tx('পুরো নম্বর শুধু আপনি আর Press-এর যাচাই দল দেখে। কোম্পানি দেখে শেষ চার সংখ্যা।', 'Only you and the Press checking team see the full number. Companies see the last four digits.')}</p>
            </>
          )}
          {doc.until && <Field type="date" required={doc.until === 'must'} min={inDays(0)} label={doc.until === 'must' ? tx('মেয়াদ শেষ কবে', 'Valid until') : tx('মেয়াদ শেষ কবে, না থাকলে খালি রাখুন', 'Valid until, or leave empty')} {...on('expires')} />}
          {__DEMO__ ? <p className="text-sm">{tx('ডেমোতে ফাইল নেওয়া হয় না।', 'The demo does not take files.')}</p>
            : <Field key={round} id="p-file" type="file" accept="application/pdf,image/jpeg,image/png" label={tx('পিডিএফ বা ছবি', 'PDF or photo')} onChange={(e) => setFile(e.target.files[0])} />}
          <button type="submit" className="btn btn-solid" disabled={busy}>{busy ? tx('পাঠানো হচ্ছে', 'Sending') : tx('যাচাইয়ে পাঠান', 'Send to be checked')}</button>
        </form>
      </div>
    </section>
  );
}
