import toast from 'react-hot-toast';
import { PageHead } from '../components/Bits';
import { useStore } from '../store/Store';
import { bn } from '../lib/format';

export default function Admin() {
  const { queue, decide } = useStore();
  const wait = queue.filter((q) => q.status === 'wait').length;
  const act = (q, status) => { decide(q.id, status); toast(status === 'ok' ? `${q.name} অনুমোদন পেয়েছে` : `${q.name} ফেরত গেছে`); };
  return (
    <>
      <PageHead title="যাচাইয়ের তালিকা" bg="bg-yellow">{wait ? `${bn(wait)}টা আবেদন অপেক্ষায় আছে।` : 'সব আবেদন দেখা শেষ।'}</PageHead>
      <div className="wrap py-10">
        <ul className="sheet divide-y divide-line">
          {queue.map((q) => (
            <li key={q.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <p className="font-display text-[22px] leading-tight font-bold">{q.name}</p>
                <p>{q.kind}, {q.place}</p>
                <p className="text-[15px] text-soft">{q.doc}, লাইসেন্স {q.license}</p>
              </div>
              {q.status === 'wait' ? (
                <div className="flex gap-2"><button className="btn btn-sm btn-line" onClick={() => act(q, 'no')}>ফেরত দিন</button><button className="btn btn-sm" onClick={() => act(q, 'ok')}>অনুমোদন দিন</button></div>
              ) : <span className={`tag ${q.status === 'ok' ? 'bg-blue text-white' : 'bg-[#e6e6ef]'}`}>{q.status === 'ok' ? 'অনুমোদিত' : 'ফেরত গেছে'}</span>}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
