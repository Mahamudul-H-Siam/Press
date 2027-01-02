import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { DOCS, docOf } from '../data/options';
import { useLang } from '../i18n/Lang';
import { inDays } from '../lib/format';
import { useLoad, useStore } from '../store/Store';
import { PaperLine, PaperStatus, Wait } from './Bits';
import Field from './Field';

const EMPTY = { kind: 'trade', detail: '', expires: '' };

// প্রেস কাগজ একবার দেয়। যাচাই হলে যে কোম্পানিতে দর দেয় সে এখান থেকেই দেখে।
export default function Papers({ me }) {
  const { papers, addPaper, removePaper, load } = useStore();
  const state = useLoad('papers');
  const { tx, L } = useLang();
  const [f, setF] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [round, setRound] = useState(0); // ফাইলের ঘর খালি করতে
  const on = (k) => ({ id: `p-${k}`, value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const ok = await addPaper({ ...f, detail: f.detail.trim(), file });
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
      <div className="mt-6 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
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
          <Field label={L(docOf(f.kind).hint)} maxLength="300" {...on('detail')} />
          <Field type="date" required={false} min={inDays(0)} label={tx('মেয়াদ শেষ কবে, না থাকলে খালি রাখুন', 'Valid until, or leave empty')} {...on('expires')} />
          {__DEMO__ ? <p className="text-sm">{tx('ডেমোতে ফাইল নেওয়া হয় না।', 'The demo does not take files.')}</p>
            : <Field key={round} id="p-file" type="file" accept="application/pdf,image/jpeg,image/png" label={tx('পিডিএফ বা ছবি', 'PDF or photo')} onChange={(e) => setFile(e.target.files[0])} />}
          <button type="submit" className="btn btn-solid" disabled={busy}>{busy ? tx('পাঠানো হচ্ছে', 'Sending') : tx('যাচাইয়ে পাঠান', 'Send to be checked')}</button>
        </form>
      </div>
    </section>
  );
}
