import { useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { useLang } from '../i18n/Lang';
import { LONG_SIDE, MOST, TYPES, readPicture } from '../lib/picture';
import { errorText } from '../store/errors';
import { isOpen, useStore } from '../store/Store';

const mb = (bytes) => Math.max(0.1, Math.round(bytes / 104857.6) / 10);

function useSize() {
  const { tx, n } = useLang();
  return (p) => `${n(p.width)} × ${n(p.height)} ${tx('পিক্সেল', 'pixels')}`;
}

// ছবির তালিকা। আসল ফাইল থাকলে ছবিতে চাপলে সেটা নতুন ট্যাবে খোলে।
export function PictureGrid({ pictures, onRemove, busy, className = '' }) {
  const { tx, n } = useLang();
  const size = useSize();
  return (
    <ul className={`grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 ${className}`}>
      {pictures.map((p) => {
        const img = <img src={p.preview ?? `/api/pictures/${p.id}/preview`} alt={p.name} loading="lazy" className="aspect-[4/3] w-full rounded-card bg-paper-2 object-contain" />;
        return (
          <li key={p.key ?? p.id} className="min-w-0">
            {p.preview ? img : <a href={`/api/pictures/${p.id}/file`} target="_blank" rel="noopener noreferrer" aria-label={tx(`${p.name}, আসল মাপে খুলুন, নতুন ট্যাবে`, `Open ${p.name} at full size in a new tab`)}>{img}</a>}
            <p className="mt-2 truncate font-bold" title={p.name}>{p.name}</p>
            <p className="text-sm text-muted">{size(p)}, {n(mb(p.bytes ?? p.file.size))} {tx('এমবি', 'MB')}</p>
            {onRemove && <button type="button" className="btn btn-sm mt-2" disabled={busy} aria-label={tx(`${p.name} বাদ দিন`, `Remove ${p.name}`)} onClick={() => onRemove(p)}>{tx('বাদ দিন', 'Remove')}</button>}
          </li>
        );
      })}
    </ul>
  );
}

// ছবি বাছার ঘর। 5K না হলে সাথে সাথেই জানায়, আর যেগুলো ঠিক আছে শুধু সেগুলো onAdd-এ পাঠায়।
export function PictureInput({ have, onAdd, busy, status }) {
  const { tx, n } = useLang();
  const size = useSize();
  const input = useRef(null);
  const [refused, setRefused] = useState([]);
  const [reading, setReading] = useState(false);

  const pick = async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    setReading(true);
    const good = [];
    const bad = [];
    // একটা একটা করে, কারণ একসাথে অনেক 5K ছবি খুললে ফোন আটকে যায়
    for (const file of files) {
      const p = have + good.length >= MOST ? { key: crypto.randomUUID(), name: file.name, problem: 'many_pictures' } : await readPicture(file);
      (p.problem ? bad : good).push(p);
    }
    setReading(false);
    setRefused(bad);
    if (good.length) onAdd(good);
  };

  return (
    <div>
      <p id="pictures-rule">{tx(`প্রতিটা ছবি 5K হতে হবে: লম্বা দিকে অন্তত ${n(LONG_SIDE)} পিক্সেল। জেপিজি বা পিএনজি, একেকটা ৪০ এমবি পর্যন্ত।`, `Every picture must be 5K: at least ${n(LONG_SIDE)} pixels on the long side. JPG or PNG, up to 40 MB each.`)}</p>
      <input ref={input} type="file" multiple hidden accept={TYPES.join(',')} onChange={pick} data-testid="pictures" />
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button type="button" className="btn" aria-describedby="pictures-rule" disabled={busy || reading || have >= MOST} onClick={() => input.current.click()}><ImagePlus className="size-5" aria-hidden="true" />{tx('ছবি দিন', 'Add pictures')}</button>
        <p role="status">{reading ? tx('মাপ দেখা হচ্ছে', 'Checking the size') : status}</p>
      </div>
      {refused.length > 0 && (
        <div role="alert" className="mt-4 rounded-card bg-ink p-5 text-paper">
          <p className="font-bold">{tx('এগুলো নেওয়া হয়নি', 'These were not added')}</p>
          <ul className="mt-2 space-y-2">
            {refused.map((p) => <li key={p.key} className="break-words"><span className="font-bold">{p.name}</span>{p.width ? ` (${size(p)})` : ''}: {tx(...errorText(p.problem))}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

// টেন্ডারের পাতায়: প্রেস ছবি দেখে, আর যার টেন্ডার সে দর চলার সময় ছবি দিতে বা বাদ দিতে পারে
export default function TenderPictures({ t }) {
  const { runs, seesPictures, addPicture, removePicture } = useStore();
  const { tx, n } = useLang();
  const [sending, setSending] = useState(null);
  const pictures = t.pictures ?? [];
  const count = t.pictureCount ?? pictures.length;
  const edits = runs(t) && isOpen(t);
  if (!count && !edits) return null;

  const add = async (list) => {
    for (const [i, p] of list.entries()) {
      setSending([i + 1, list.length]);
      if (!(await addPicture(t.id, p))) break;
    }
    setSending(null);
  };
  const remove = async (p) => {
    setSending([0, 0]);
    await removePicture(t.id, p.id);
    setSending(null);
  };

  return (
    <section>
      <h2>{tx('যে ছবিগুলো ছাপা হবে', 'Pictures to print')}</h2>
      {!seesPictures(t) ? (
        <p className="mt-3 rounded-card bg-paper-2 px-5 py-4">{tx(`কোম্পানি ${n(count)}টা 5K ছবি দিয়েছে। যাচাই করা প্রেস লগইন করলে দেখতে পায়।`, `The company gave ${n(count)} picture${count === 1 ? '' : 's'} in 5K. Checked presses can see ${count === 1 ? 'it' : 'them'} after logging in.`)}</p>
      ) : (
        <>
          {count > 0 && <p className="mt-1 text-muted">{__DEMO__ ? tx('ডেমোতে শুধু ছোট কপি থাকে।', 'The demo only keeps a small copy.') : tx('ছবিতে চাপলে আসল 5K ফাইল খোলে।', 'Press a picture to open the full 5K file.')}</p>}
          {pictures.length > 0 && <PictureGrid className="mt-5" pictures={pictures} busy={!!sending} onRemove={edits ? remove : undefined} />}
          {edits && <div className="mt-6"><PictureInput have={count} onAdd={add} busy={!!sending} status={sending?.[1] ? tx(`${n(sending[1])}টার মধ্যে ${n(sending[0])} নম্বর ছবি যাচ্ছে`, `Sending picture ${sending[0]} of ${sending[1]}`) : ''} /></div>}
        </>
      )}
    </section>
  );
}
