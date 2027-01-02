import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import BoxFields from '../components/BoxFields';
import CalendarFields, { KindPicker } from '../components/CalendarFields';
import CalendarParts from '../components/CalendarParts';
import SizeSheet from '../components/SizeSheet';
import MaterialList from '../components/MaterialList';
import { PictureGrid, PictureInput } from '../components/Pictures';
import TenderCard from '../components/TenderCard';
import { PageHead } from '../components/Bits';
import { TIERS, tierFor } from '../data/tiers';
import { COLORS, FINISHES, JOB_TYPES, PAPERS, PLACES, PROOFS } from '../data/options';
import { useLang } from '../i18n/Lang';
import { useStore } from '../store/Store';
import { BOX_START, boxFrom, boxSize, isBox } from '../lib/box';
import { CALENDAR_START, calendarFrom } from '../lib/calendar';
import { dimsInMm, inDays, num } from '../lib/format';
import { webLink } from '../lib/link';
import { materialsOf } from '../lib/materials';
import { errorText } from '../store/errors';

// এসব কাজে এক কপিতে কত পাতা সেটা না জানলে কাগজের হিসাব হয় না
const LEAVES = ['book', 'calendar', 'cheque', 'stationery'];

// outside: অ্যাডমিন অন্য কোম্পানির সাইটের টেন্ডার তোলে, তাই কোম্পানির নাম আর মূল লিংকও লাগে, আর বাজেট না জানলেও চলে
export default function PostTender({ outside = false }) {
  const { addTender, addPicture, company, companyOf } = useStore();
  const { tx, L, n, list } = useLang();
  const go = useNavigate();
  const [f, setF] = useState({
    type: 'carton', title: '', qty: '', size: '', paper: 'card300', colors: '4/0', finishes: [], leaves: '',
    proof: 'print', min: '', max: '', place: 'dhaka', deadline: inDays(10), note: '', company: '', source: '', ...BOX_START, ...CALENDAR_START,
  });
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const isCalendar = f.type === 'calendar';
  // দেয়াল আর ডেস্ক ক্যালেন্ডারে প্রতিটা অংশ আলাদা করে লিখতে হয়, ডায়েরি বইয়ের মতো
  const parted = isCalendar && f.kind !== 'diary';
  const { kind: _k, pages: _p, top: _t, topPaper: _tp, topColors: _tc, board: _bd, boardSize: _bs, boxLength: _bl, boxWidth: _bw, boxHeight: _bh, boxUnit: _bu, size: typed, ...base } = f;
  // বক্স আর ব্যাগে মাপ তিন ঘরে, এক লাইনের লেখাটা সেখান থেকেই হয়
  const sides = isBox(f.type);
  const box = sides ? boxFrom(f) : null;
  const t = { ...base, ...(!sides ? { size: typed } : box && { box, size: boxSize(box) }), qty: num(f.qty), min: num(f.min) * 100000, max: num(f.max) * 100000, unit: 'piece', buyer: outside ? f.company || tx('কোম্পানি', 'Company') : companyOf(company).name, buyerId: company, source: webLink(f.source), leaves: LEAVES.includes(f.type) && !parted ? num(f.leaves) : 0, ...(isCalendar && calendarFrom(f)) };
  const toggle = (x) => setF({ ...f, finishes: f.finishes.includes(x) ? f.finishes.filter((y) => y !== x) : [...f.finishes, x] });

  const [busy, setBusy] = useState(false);
  const [pictures, setPictures] = useState([]);
  const [sending, setSending] = useState(0); // কত নম্বর ছবি যাচ্ছে
  const submit = async (e) => {
    e.preventDefault();
    if (!t.qty) return toast(tx('কত পিস লাগবে লিখুন', 'Enter how many pieces you need'));
    if (sides && !box) return toast(tx(...errorText('box_sides')));
    if (isCalendar && (!t.kind || (parted && !t.parts))) return toast(tx(...errorText('calendar_details')));
    if (t.board && !dimsInMm(t.board.size)) return toast(tx(...errorText('bad_board')));
    const blank = outside && !t.min && !t.max;
    if (outside && !t.source) return toast(tx(...errorText('bad_link')));
    if (!blank && (!t.min || t.max < t.min)) return toast(tx('বাজেটের দুই ঘর ঠিক করে লিখুন', 'Check the two budget fields'));
    setBusy(true);
    // কোন কোম্পানির কাজ সেটা সার্ভার লগইন থেকেই জানে
    const { buyer: _b, buyerId: _i, company: name, source, min, max, size, ...job } = t;
    const id = await addTender({ ...job, ...(!box && { size }), ...(!blank && { min, max }), ...(outside && { company: name, source }) });
    if (!id) return setBusy(false);
    // ছবি যায় টেন্ডার খোলার পর, একটা একটা করে। মাঝপথে আটকালে বাকিগুলো টেন্ডারের পাতা থেকে দেওয়া যায়।
    let sent = 0;
    for (const p of pictures) {
      setSending(sent + 1);
      if (!(await addPicture(id, p))) break;
      sent += 1;
    }
    const left = pictures.length - sent;
    toast(left ? tx(`টেন্ডার খোলা হয়েছে, কিন্তু ${n(left)}টা ছবি যায়নি। এই পাতা থেকে আবার দিন।`, `Your tender is open, but ${left} picture${left === 1 ? '' : 's'} did not go. Add again on this page.`) : tx('টেন্ডার খোলা হয়েছে', 'Your tender is open'));
    go(`/tenders/${id}`);
  };

  const input = (k, label, props) => <div><label className="label" htmlFor={`p-${k}`}>{label}</label><input id={`p-${k}`} className="field" value={f[k]} onChange={on(k)} required {...props} /></div>;
  const select = (k, label, opts) => <div><label className="label" htmlFor={`p-${k}`}>{label}</label><select id={`p-${k}`} className="field" value={f[k]} onChange={on(k)}>{opts.map((o) => <option key={o.id} value={o.id}>{L(o)}</option>)}</select></div>;
  const legend = (text) => <legend className="display mb-4 text-xl">{text}</legend>;

  return (
    <div className="app">
      <PageHead title={outside ? tx('কোম্পানির সাইটের টেন্ডার তুলুন', 'Add a tender from a company’s site') : tx('কী ছাপাতে চান?', 'What do you need printed?')}>{outside ? tx('মূল নোটিশ দেখে ঘরগুলো পূরণ করুন। প্রেস এখান থেকেই দর দেবে।', 'Fill this in from the original notice. Presses will bid on it here.') : tx('যত পরিষ্কার লিখবেন, দর তত ঠিকঠাক আসবে।', 'The clearer the details, the closer the bids.')}</PageHead>
      <div className="wrap grid gap-12 py-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-16">
        <form onSubmit={submit} className="space-y-12">
          {outside && (
            <fieldset>
              {legend(tx('কোথা থেকে', 'Where it comes from'))}
              <div className="grid gap-4 sm:grid-cols-2">
                {input('company', tx('কোম্পানির নাম', 'Company name'), { maxLength: 200 })}
                {input('source', tx('মূল নোটিশের লিংক', 'Link to the original notice'), { inputMode: 'url', placeholder: 'https://', maxLength: 2000 })}
              </div>
            </fieldset>
          )}
          <fieldset>
            {legend(tx('টেন্ডার', 'The tender'))}
            <div className="mb-5 flex flex-wrap gap-2">{JOB_TYPES.map((j) => <button type="button" key={j.id} className="chip" aria-pressed={f.type === j.id} onClick={() => setF({ ...f, type: j.id, ...(j.id === 'calendar' && f.type !== 'calendar' && { paper: 'art150', colors: '4/0' }) })}>{L(j)}</button>)}</div>
            {isCalendar && <KindPicker f={f} setF={setF} />}
            <div className="grid gap-4 sm:grid-cols-2">
              {input('title', tx('টেন্ডারের নাম', 'Tender name'), { placeholder: tx('যেমন: চায়ের প্যাকেট', 'For example: tea boxes') })}
              {input('qty', tx('কত পিস', 'How many pieces'), { inputMode: 'numeric', placeholder: tx('৫০০০০', '50000') })}
            </div>
          </fieldset>
          <fieldset>
            {legend(tx('কাগজ ও ছাপা', 'Paper and printing'))}
            {sides && <BoxFields f={f} setF={setF} />}
            <div className="grid gap-4 sm:grid-cols-2">
              {!sides && input('size', tx('মাপ', 'Size'), { placeholder: tx('৮.৫ × ১১ ইঞ্চি', '8.5 × 11 inch') })}
              {LEAVES.includes(f.type) && !parted && input('leaves', tx('এক কপিতে কত পাতা', 'Sheets in one copy'), { inputMode: 'numeric', placeholder: tx('১০০', '100') })}
              {!parted && select('paper', tx('কাগজ', 'Paper'), PAPERS)}
              {!parted && select('colors', tx('রঙ', 'Colours'), COLORS)}
              {select('proof', tx('আগে কী দেখতে চান', 'What to see first'), PROOFS)}
            </div>
            {parted && <CalendarFields f={f} setF={setF} />}
            <p className="label mt-5">{tx('ফিনিশিং', 'Finishing')}</p>
            <div className="flex flex-wrap gap-2">{FINISHES.map((x) => <button type="button" key={x.id} className="chip" aria-pressed={f.finishes.includes(x.id)} onClick={() => toggle(x.id)}>{L(x)}</button>)}</div>
          </fieldset>
          <fieldset>
            {legend(tx('বাজেট ও সময়', 'Budget and time'))}
            {outside && <p className="mb-4">{tx('নোটিশে বাজেট লেখা না থাকলে দুই ঘরই ফাঁকা রাখুন।', 'Leave both budget fields empty if the notice does not give one.')}</p>}
            <div className="grid grid-cols-2 items-end gap-4">
              {input('min', tx('সবচেয়ে কম (লাখ টাকা)', 'Lowest (lakh taka)'), { inputMode: 'decimal', placeholder: tx('৪', '4'), required: !outside })}
              {input('max', tx('সবচেয়ে বেশি (লাখ টাকা)', 'Highest (lakh taka)'), { inputMode: 'decimal', placeholder: tx('৬', '6'), required: !outside })}
              {select('place', tx('কোথায় পৌঁছাবে', 'Deliver to'), PLACES)}
              {input('deadline', tx('দর নেওয়ার শেষ দিন', 'Last day for bids'), { type: 'date', min: inDays(1) })}
            </div>
            {t.max > 0 && <p className="mt-5 rounded-card bg-accent-2 px-5 py-3">{tx('এই বাজেটে দর দিতে পারবে:', 'Presses that can bid at this budget:')} <strong>{list(TIERS.slice(tierFor(t.max) - 1).map((x) => x.name))}</strong></p>}
            <label className="label mt-5" htmlFor="p-note">{tx('আর কিছু জানানোর আছে?', 'Anything else?')}</label>
            <textarea id="p-note" className="field" rows="3" value={f.note} onChange={on('note')} placeholder={tx('ডেলিভারি কয় ধাপে, ফাইল রেডি কি না, বিশেষ কোনো শর্ত', 'Delivery lots, whether files are ready, special terms')} />
          </fieldset>
          <fieldset>
            {legend(tx('যে ছবিগুলো ছাপা হবে', 'Pictures to print'))}
            <PictureInput have={pictures.length} busy={busy} onAdd={(more) => setPictures((old) => [...old, ...more])} status={pictures.length ? tx(`${n(pictures.length)}টা ছবি ঠিক আছে`, `${pictures.length} picture${pictures.length === 1 ? '' : 's'} ready`) : ''} />
            {pictures.length > 0 && <PictureGrid className="mt-6" pictures={pictures} busy={busy} onRemove={(p) => setPictures((old) => old.filter((x) => x.key !== p.key))} />}
          </fieldset>
          <div className="flex flex-wrap items-center gap-4">
            <button type="submit" className="btn btn-main" disabled={busy}>{tx('টেন্ডার খুলুন', 'Open the tender')}</button>
            <p role="status">{busy && sending > 0 && tx(`${n(pictures.length)}টার মধ্যে ${n(sending)} নম্বর ছবি যাচ্ছে। পাতাটা বন্ধ করবেন না।`, `Sending picture ${sending} of ${pictures.length}. Keep this page open.`)}</p>
          </div>
        </form>
        <aside>
          <div className="lg:sticky lg:top-[100px]">
            <p className="mb-3 font-bold">{tx('প্রেস এভাবে দেখবে', 'How presses will see it')}</p>
            <TenderCard t={t} preview />
            {!sides && <SizeSheet size={f.size} className="mt-8 max-w-[300px]" />}
            {t.parts && <div className="mt-8"><p className="mb-3 font-bold">{tx('ক্যালেন্ডারে কী কী থাকবে', 'What the calendar is made of')}</p><CalendarParts t={t} /></div>}
            {(!isCalendar || t.kind === 'diary' || t.parts) && materialsOf(t).length > 0 && <div className="mt-8"><p className="mb-3 font-bold">{tx('যা যা লাগবে', 'Materials needed')}</p><MaterialList t={t} /></div>}
          </div>
        </aside>
      </div>
    </div>
  );
}
