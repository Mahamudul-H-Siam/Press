import toast from 'react-hot-toast';
import { PageHead } from '../components/Bits';
import { useLang } from '../i18n/Lang';
import { useStore } from '../store/Store';

export default function Admin() {
  const { queue, decide } = useStore();
  const { tx, L, n } = useLang();
  const wait = queue.filter((q) => q.status === 'wait').length;
  const act = (q, status) => {
    decide(q.id, status);
    toast(status === 'ok' ? tx(`${L(q.name)} অনুমোদন পেয়েছে`, `${L(q.name)} is approved`) : tx(`${L(q.name)} ফেরত গেছে`, `${L(q.name)} was sent back`));
  };
  return (
    <div className="app">
      <PageHead title={tx('যাচাইয়ের তালিকা', 'Waiting to be checked')}>{wait ? tx(`${n(wait)}টা আবেদন অপেক্ষায় আছে।`, `${wait} request${wait === 1 ? ' is' : 's are'} waiting.`) : tx('সব আবেদন দেখা শেষ।', 'Every request has been handled.')}</PageHead>
      <ul className="wrap py-6">
        {queue.map((q) => (
          <li key={q.id} className="grid items-center gap-x-8 gap-y-3 border-b border-rule py-6 md:grid-cols-[4fr_4fr_minmax(290px,auto)]">
            <div>
              <h2>{L(q.name)}</h2>
              <p>{L(q.place)}</p>
            </div>
            <div>
              <p className="font-bold">{L(q.kind)}</p>
              <p className="text-sm text-muted">{L(q.doc)}, {L(q.license)}</p>
            </div>
            <div className="flex gap-2 md:justify-end">
              {q.status === 'wait' ? (
                <>
                  <button type="button" className="btn btn-sm" onClick={() => act(q, 'no')}>{tx('ফেরত দিন', 'Send back')}</button>
                  <button type="button" className="btn btn-sm btn-solid" onClick={() => act(q, 'ok')}>{tx('অনুমোদন দিন', 'Approve')}</button>
                </>
              ) : <span className={`tag ${q.status === 'ok' ? 'bg-accent-2' : 'bg-ink text-paper'}`}>{q.status === 'ok' ? tx('অনুমোদিত', 'Approved') : tx('ফেরত গেছে', 'Sent back')}</span>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
