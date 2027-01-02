import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import PaperDesk from '../components/PaperDesk';
import OutsideDesk from '../components/OutsideDesk';
import { PageHead, Tabs, Wait } from '../components/Bits';
import { useLang } from '../i18n/Lang';
import { useLoad, useStore } from '../store/Store';

export default function Admin() {
  const { queue, decide, load } = useStore();
  const state = useLoad('queue');
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'queue';
  const { tx, L, n } = useLang();
  const wait = queue.filter((q) => q.status === 'wait').length;
  const act = async (q, status) => {
    if (!(await decide(q.id, status))) return;
    toast(status === 'ok' ? tx(`${L(q.name)} অনুমোদন পেয়েছে`, `${L(q.name)} is approved`) : tx(`${L(q.name)} ফেরত গেছে`, `${L(q.name)} was sent back`));
  };
  return (
    <div className="app">
      <PageHead title={tx('যাচাই দলের টেবিল', 'Admin desk')}>{state !== 'ready' ? null : wait ? tx(`${n(wait)}টা আবেদন অপেক্ষায় আছে।`, `${wait} request${wait === 1 ? ' is' : 's are'} waiting.`) : tx('সব আবেদন দেখা শেষ।', 'Every request has been handled.')}</PageHead>
      <div className="wrap pt-8">
        <Tabs value={tab} onChange={(k) => setParams({ tab: k }, { replace: true })} items={[['queue', tx('যাচাইয়ের তালিকা', 'Waiting to be checked')], ['papers', tx('প্রেসের কাগজ', 'Press papers')], ['outside', tx('কোম্পানির সাইটের টেন্ডার', 'Tenders on company sites')]]} />
      </div>
      {tab === 'papers' ? <div className="wrap py-10"><PaperDesk /></div> : tab === 'outside' ? <div className="wrap py-10"><OutsideDesk /></div> : state !== 'ready' ? <div className="wrap py-10"><Wait state={state} retry={() => load('queue', '')} /></div> : <ul className="wrap py-6">
        {queue.map((q) => (
          <li key={q.id} className="grid items-center gap-x-8 gap-y-3 border-b border-rule py-6 md:grid-cols-[4fr_4fr_minmax(290px,auto)]">
            <div>
              <h2>{L(q.name)}</h2>
              <p>{L(q.place)}</p>
            </div>
            <div>
              <p className="font-bold">{L(q.kind)}</p>
              <p className="text-sm text-muted">{L(q.doc)}, {L(q.license)}</p>
              {q.machine && <p className="text-sm">{L(q.machine)}</p>}
              {q.contact && <p className="text-sm">{q.contact}</p>}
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
      </ul>}
    </div>
  );
}
