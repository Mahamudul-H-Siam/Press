import { useState } from 'react';
import toast from 'react-hot-toast';
import { JOB_TYPES, PLACES } from '../data/options';
import { useLang } from '../i18n/Lang';
import { inDays } from '../lib/format';
import { siteOf, webLink } from '../lib/link';
import { useLoad, useStore } from '../store/Store';
import { Wait } from './Bits';
import Field from './Field';

const EMPTY = { url: '', company: '', title: '', type: 'carton', place: '', deadline: '', detail: '' };

// যাচাই দল এখান থেকে অন্য কোম্পানির সাইটের টেন্ডার তালিকায় তোলে বা সরায়
export default function ListingDesk() {
  const { listings, addListing, removeListing, load } = useStore();
  const state = useLoad('listings');
  const { tx, L, n, left } = useLang();
  const [f, setF] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const on = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });

  const submit = async (e) => {
    e.preventDefault();
    const url = webLink(f.url);
    if (!url) return toast(tx('লিংকটা ঠিক নেই। কোম্পানির পাতার পুরো ঠিকানা দিন।', 'Check the link. Paste the full address of the company’s page.'));
    setBusy(true);
    const ok = await addListing({ ...f, url });
    setBusy(false);
    if (!ok) return;
    // একই কোম্পানির পরেরটা তাড়াতাড়ি তোলার জন্য নাম আর লিংক থেকে যায়
    setF({ ...EMPTY, url: f.url, company: f.company, place: f.place });
    toast(tx('তালিকায় উঠেছে', 'Added to the list'));
  };
  const remove = async (l) => {
    if (await removeListing(l.id)) toast(tx(`${L(l.title)} সরানো হয়েছে`, `${L(l.title)} was removed`));
  };
  const select = (k, label, opts) => <div><label className="label" htmlFor={`l-${k}`}>{label}</label><select id={`l-${k}`} className="field" {...on(k)}>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></div>;

  return (
    <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
      <form onSubmit={submit} className="space-y-4 rounded-card bg-paper-2 p-5 sm:p-8">
        <h2>{tx('টেন্ডার যোগ করুন', 'Add a tender')}</h2>
        <p>{tx('কোম্পানির ওয়েবসাইটে যে ছাপার টেন্ডার পেয়েছেন তার লিংক দিন। প্রেস চাপলে ওই পাতাতেই যাবে।', 'Give the link to a print tender you found on a company’s website. Presses go to that page when they press it.')}</p>
        <Field id="l-url" label={tx('মূল টেন্ডারের লিংক', 'Link to the original tender')} inputMode="url" placeholder="https://" maxLength="2000" {...on('url')} />
        <Field id="l-company" label={tx('কোম্পানির নাম', 'Company name')} maxLength="200" {...on('company')} />
        <Field id="l-title" label={tx('কাজের নাম', 'Job name')} maxLength="200" {...on('title')} />
        <div className="grid items-end gap-4 sm:grid-cols-2">
          {select('type', tx('কাজের ধরন', 'Kind of job'), JOB_TYPES.map((j) => [j.id, L(j)]))}
          {select('place', tx('ডেলিভারির জায়গা', 'Deliver to'), [['', tx('লেখা নেই', 'Not stated')], ...PLACES.map((p) => [p.id, L(p)])])}
        </div>
        <Field id="l-deadline" label={tx('শেষ দিন', 'Last day')} type="date" min={inDays(0)} max={inDays(365)} {...on('deadline')} />
        <Field id="l-detail" label={tx('ছোট করে কাজটা কী (না দিলেও চলে)', 'The job in a few words (optional)')} required={false} maxLength="600" {...on('detail')} />
        <button type="submit" className="btn btn-main" disabled={busy}>{tx('তালিকায় তুলুন', 'Add to the list')}</button>
      </form>
      <section>
        <h2>{tx('এখন তালিকায় আছে', 'On the list now')} {state === 'ready' && <span className="text-muted">{n(listings.length)}</span>}</h2>
        {state !== 'ready' ? <div className="mt-5"><Wait state={state} retry={() => load('listings', '')} /></div> : (
          <ul className="mt-5 divide-y divide-rule border-y border-rule">
            {listings.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5">
                <div className="min-w-0 flex-1 basis-60">
                  <p className="text-lg font-bold">{L(l.title)}</p>
                  <p className="text-sm">{L(l.company)}, {left(l.deadline)}</p>
                  <a href={l.url} target="_blank" rel="noopener noreferrer" className="link text-sm break-all">{siteOf(l.url)}</a>
                </div>
                <button type="button" className="btn btn-sm" aria-label={tx(`${L(l.title)} সরান`, `Remove ${L(l.title)}`)} onClick={() => remove(l)}>{tx('সরান', 'Remove')}</button>
              </li>
            ))}
            {!listings.length && <li className="py-5">{tx('এখনো কিছু যোগ করা হয়নি।', 'Nothing added yet.')}</li>}
          </ul>
        )}
      </section>
    </div>
  );
}
