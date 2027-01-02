import { useState } from 'react';
import { Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import { useLang } from '../i18n/Lang';
import { inDays } from '../lib/format';
import { isOpen, useStore } from '../store/Store';
import BidTable from './BidTable';
import FinalCall from './FinalCall';

const COUNTS = [5, 6, 7];

// দর শেষে সেরা কয়েকজনকে বেছে কাগজপত্র নিয়ে অফিসে ডাকা
function CallForm({ t, picked, onDone }) {
  const { callFinal } = useStore();
  const { tx, n } = useLang();
  const [f, setF] = useState({
    on: t.final?.on ?? '', place: t.final?.place ?? '',
    papers: t.final?.papers ?? tx('ট্রেড লাইসেন্স, টিআইএন ও ভ্যাটের কাগজ, মেশিনের তালিকা, আগের কাজের নমুনা', 'Trade licence, TIN and VAT papers, machine list, samples of past work'),
  });
  const [busy, setBusy] = useState(false);
  const on = (k) => ({ id: `c-${k}`, className: 'field', required: true, value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const ok = await callFinal(t.id, f);
    setBusy(false);
    if (!ok) return;
    toast(tx('বাছাই করা প্রেস এখন দিন আর ঠিকানা দেখতে পাচ্ছে', 'The picked presses can now see the day and address'));
    onDone?.();
  };
  return (
    <form onSubmit={submit} className="dash mt-5 pt-5">
      <div className="grid items-end gap-4 sm:grid-cols-[1fr_2fr]">
        <div><label className="label" htmlFor="c-on">{tx('কোন দিন আসবে', 'Day to come')}</label><input type="date" min={inDays(0)} max={inDays(180)} {...on('on')} /></div>
        <div><label className="label" htmlFor="c-place">{tx('অফিসের ঠিকানা', 'Office address')}</label><input maxLength="300" {...on('place')} /></div>
      </div>
      <label className="label mt-4" htmlFor="c-papers">{tx('কী কী কাগজ আনবে', 'Papers to bring')}</label>
      <textarea rows="2" maxLength="600" {...on('papers')} />
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button type="submit" className="btn btn-main" disabled={busy || !picked}>{t.called ? tx('নতুন তথ্য পাঠান', 'Send the change') : picked ? tx(`${n(picked)}টা প্রেসকে ডাকুন`, `Call ${picked} press${picked === 1 ? '' : 'es'}`) : tx('আগে প্রেস বাছুন', 'Pick presses first')}</button>
      </div>
    </form>
  );
}

export default function Decide({ t, bids }) {
  const { shortlist, award, pickTop, bidsOn, endBidding } = useStore();
  const { tx, n, date, bidCount } = useLang();
  const [edit, setEdit] = useState(false);
  const picked = bids.filter((b) => b.status === 'short').length;
  const counts = COUNTS.filter((c) => c < bids.length);
  if (isOpen(t)) {
    return (
      <div className="fill fill-lime p-5 sm:p-6">
        <h3 className="flex items-center gap-3"><Lock className="size-6 flex-none" aria-hidden="true" />{tx(`${bidCount(bidsOn(t))}, সব বন্ধ খামে`, `${bidCount(bidsOn(t))}, all sealed`)}</h3>
        <p className="mt-2 max-w-[60ch]">{tx(`${date(t.deadline)} পার হলে সব দর একসাথে খুলবে। তার আগে সাইট কাউকে দর দেখায় না: আপনাকে না, অন্য প্রেসকে না, Press-এর দলকেও না।`, `All bids open together after ${date(t.deadline)}. Until then the site shows the prices to nobody: not you, not other presses, not the Press team.`)}</p>
        {__DEMO__ && <button type="button" className="btn btn-sm mt-4" onClick={() => endBidding(t.id)}>{tx('ডেমো: শেষ দিন পার করে দিন', 'Demo: skip past the last day')}</button>}
      </div>
    );
  }
  return (
    <div className="space-y-6">
      {t.called && t.final && <FinalCall t={t}>{t.status === 'open' && !edit && <button type="button" className="btn btn-sm mt-4" onClick={() => setEdit(true)}>{tx('দিন বা ঠিকানা বদলান', 'Change the day or address')}</button>}</FinalCall>}
      {t.status === 'open' && bids.length > 0 && (!t.called || edit) && (
        <div className="fill fill-lime p-5 sm:p-6">
          <h3>{t.called ? tx('দিন বা ঠিকানা বদলান', 'Change the day or address') : tx('সেরা প্রেসগুলোকে অফিসে ডাকুন', 'Call the best presses to the office')}</h3>
          {!t.called && (
            <>
              <p className="mt-2 max-w-[60ch]">{tx('শুধু বাছাই করা প্রেস কাগজপত্র নিয়ে আসবে। সবচেয়ে কম দর থেকে বাছুন, তারপর নিচের তালিকায় একটা একটা করে বদলাতে পারেন।', 'Only the presses you pick come in with their papers. Start from the lowest bids, then change single picks in the list below.')}</p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {(counts.length ? counts : [bids.length]).map((c) => <button key={c} type="button" className="chip" aria-pressed={picked === c} onClick={() => pickTop(t.id, c)}>{tx(`কম দরের ${n(c)}টা`, `Lowest ${c}`)}</button>)}
                <p className="ml-1 font-bold" aria-live="polite">{tx(`${n(picked)}টা বাছা হয়েছে`, `${picked} picked`)}</p>
              </div>
            </>
          )}
          <CallForm key={t.final?.on} t={t} picked={picked} onDone={() => setEdit(false)} />
        </div>
      )}
      <BidTable tender={t} bids={bids} onShortlist={shortlist} onAward={award} />
    </div>
  );
}
