import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import TenderCard from '../components/TenderCard';
import { PageHead } from '../components/Bits';
import { BUYER, COLORS, FINISHES, JOB_TYPES, PAPERS, PLACES, PROOFS, TIERS, tierFor } from '../data/seed';
import { useStore } from '../store/Store';
import { inDays, num } from '../lib/format';

export default function PostTender() {
  const { addTender } = useStore();
  const go = useNavigate();
  const [f, setF] = useState({
    type: 'carton', title: '', qty: '', size: '', paper: PAPERS[5], colors: '৪ রঙ, এক পিঠ', finishes: [],
    proof: PROOFS[0], min: '', max: '', place: 'ঢাকা', deadline: inDays(10), note: '',
  });
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const t = { ...f, qty: num(f.qty), min: num(f.min) * 100000, max: num(f.max) * 100000, unit: 'পিস', buyer: BUYER.name };
  const toggle = (x) => setF({ ...f, finishes: f.finishes.includes(x) ? f.finishes.filter((y) => y !== x) : [...f.finishes, x] });

  const submit = (e) => {
    e.preventDefault();
    if (!t.qty) return toast('কত পিস লাগবে লিখুন');
    if (!t.min || t.max < t.min) return toast('বাজেটের দুই ঘর ঠিক করে লিখুন');
    const id = addTender(t);
    toast('টেন্ডার খোলা হয়েছে');
    go(`/tenders/${id}`);
  };

  const input = (k, label, props) => <div><label className="label" htmlFor={`p-${k}`}>{label}</label><input id={`p-${k}`} className="field" value={f[k]} onChange={on(k)} required {...props} /></div>;
  const select = (k, label, opts) => <div><label className="label" htmlFor={`p-${k}`}>{label}</label><select id={`p-${k}`} className="field" value={f[k]} onChange={on(k)}>{opts.map((o) => <option key={o}>{o}</option>)}</select></div>;

  return (
    <>
      <PageHead title="কী ছাপাতে চান?" bg="bg-sky">যত পরিষ্কার লিখবেন, দর তত ঠিকঠাক আসবে।</PageHead>
      <div className="wrap grid gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_360px]">
        <form onSubmit={submit} className="space-y-10">
          <fieldset>
            <legend className="mb-3 font-display text-[24px] font-extrabold">কাজ</legend>
            <div className="mb-5 flex flex-wrap gap-2">{JOB_TYPES.map((j) => <button type="button" key={j.id} className="chip" aria-pressed={f.type === j.id} onClick={() => setF({ ...f, type: j.id })}>{j.label}</button>)}</div>
            <div className="grid gap-4 sm:grid-cols-2">
              {input('title', 'কাজের নাম', { placeholder: 'যেমন: চায়ের প্যাকেট' })}
              {input('qty', 'কত পিস', { inputMode: 'numeric', placeholder: '৫০০০০' })}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-3 font-display text-[24px] font-extrabold">কাগজ ও ছাপা</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              {input('size', 'মাপ', { placeholder: '১০ × ৭ × ৪ সেমি' })}
              {select('paper', 'কাগজ', PAPERS)}
              {select('colors', 'রঙ', COLORS)}
              {select('proof', 'আগে কী দেখতে চান', PROOFS)}
            </div>
            <p className="label mt-5">ফিনিশিং</p>
            <div className="flex flex-wrap gap-2">{FINISHES.map((x) => <button type="button" key={x} className="chip" aria-pressed={f.finishes.includes(x)} onClick={() => toggle(x)}>{x}</button>)}</div>
          </fieldset>
          <fieldset>
            <legend className="mb-3 font-display text-[24px] font-extrabold">বাজেট ও সময়</legend>
            <div className="grid grid-cols-2 gap-4">
              {input('min', 'সবচেয়ে কম (লাখ টাকা)', { inputMode: 'decimal', placeholder: '৪' })}
              {input('max', 'সবচেয়ে বেশি (লাখ টাকা)', { inputMode: 'decimal', placeholder: '৬' })}
              {select('place', 'কোথায় পৌঁছাবে', PLACES)}
              {input('deadline', 'দর নেওয়ার শেষ দিন', { type: 'date', min: inDays(1) })}
            </div>
            {t.max > 0 && <p className="mt-4 bg-yellow px-4 py-3">এই বাজেটে দর দিতে পারবে: <strong>{TIERS.slice(tierFor(t.max) - 1).map((x) => x.name).join(', ')}</strong></p>}
            <label className="label mt-4" htmlFor="p-note">আর কিছু জানানোর আছে?</label>
            <textarea id="p-note" className="field" rows="3" value={f.note} onChange={on('note')} placeholder="ডেলিভারি কয় ধাপে, ফাইল রেডি কি না, বিশেষ কোনো শর্ত" />
          </fieldset>
          <button className="btn btn-hot w-full sm:w-auto">টেন্ডার খুলুন</button>
        </form>
        <aside>
          <div className="lg:sticky lg:top-[92px]">
            <p className="mb-3 font-semibold">প্রেস এভাবে দেখবে</p>
            <TenderCard t={t} preview />
          </div>
        </aside>
      </div>
    </>
  );
}
