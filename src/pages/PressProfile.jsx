import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Figures, PageHead, PaperLine, PaperStatus, TierTag, Wait } from '../components/Bits';
import { UNITS, finishOf, typeOf } from '../data/options';
import StandardCard from '../components/StandardCard';
import { useLang } from '../i18n/Lang';
import { useLoad, useStore } from '../store/Store';

// কোম্পানি এখানে একটা প্রেসের যাচাই করা কাগজ আর কাজের ইতিহাস দেখে
export default function PressProfile() {
  const { id } = useParams();
  const { profileOf, load } = useStore();
  const state = useLoad('profile', id);
  const { tx, L, n, date, list } = useLang();
  const [all, setAll] = useState(false);
  const p = profileOf(id);
  if (!p && state !== 'missing' && !__DEMO__) return <div className="wrap py-24"><Wait state={state} retry={() => load('profile', id)} /></div>;
  if (!p) return <div className="wrap py-24"><h1>{tx('এই প্রোফাইল আপনি দেখতে পারবেন না', 'You cannot see this profile')}</h1><p className="mt-4 max-w-[60ch]">{tx('যাচাই করা কোম্পানি, অথবা যে কোম্পানিতে প্রেসটা দর দিয়েছে, শুধু তারাই দেখতে পারে।', 'Only verified companies, or a company the press has bid to, can open it.')}</p></div>;
  return (
    <div className="app">
      <PageHead title={L(p.name)}>
        <span className="flex flex-wrap items-center gap-3">{L(p.place)} <TierTag level={p.tier} />{p.checked && <span className="tag bg-ink text-paper">{tx('নিবন্ধন যাচাই করা', 'Registration checked')}</span>}</span>
      </PageHead>
      <div className="wrap space-y-12 py-10">
        <Figures items={[
          [tx('যাচাই করা কাগজ', 'Checked papers'), n(p.papers.length)],
          [tx('Press-এ পাওয়া টেন্ডার', 'Tenders won on Press'), n(p.won)],
          ...(p.since ? [[tx('কবে থেকে চলছে', 'Running since'), n(p.since).replace(/[,٬]/g, '')]] : []),
        ]} />
        <StandardCard facts={p.facts} />
        <div className="grid gap-12 lg:grid-cols-2">
          <div className="space-y-12">
          <section>
            <h2>{tx('যাচাই করা কাগজ', 'Checked papers')}</h2>
            <ul className="mt-4 divide-y divide-rule border-y border-rule">
              {p.papers.map((d) => <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><PaperLine d={d} /><PaperStatus d={d} /></li>)}
              {!p.papers.length && <li className="py-5">{tx('এখনো কোনো কাগজ যাচাই হয়নি।', 'No papers have been checked yet.')}</li>}
            </ul>
          </section>
        <section>
          <h2>{tx('মেশিন ও কাজের ধরন', 'Machines and kinds of work')}</h2>
          <p className="mt-1 text-sm text-muted">{tx('প্রেসের নিজের দেওয়া তথ্য', 'Listed by the press itself')}</p>
          <ul className="mt-4 divide-y divide-rule border-y border-rule">{p.machines.map((m) => <li key={m.en} className="py-3">{L(m)}</li>)}</ul>
          {p.types.length > 0 && <p className="mt-4">{tx('ছাপে', 'Prints')}: {list(p.types.map(typeOf))}</p>}
          {p.finishes.length > 0 && <p className="mt-1">{tx('ফিনিশিং', 'Finishing')}: {list(p.finishes.map(finishOf))}</p>}
        </section>
          </div>
          <section>
            <h2>{tx('Press-এ পাওয়া টেন্ডার', 'Tenders won on Press')}</h2>
            <p className="mt-1 text-sm text-muted">{tx('এই তালিকা সাইট নিজে রাখে, প্রেস বদলাতে পারে না।', 'The site keeps this list. The press cannot change it.')}</p>
            <ul className="mt-4 divide-y divide-rule border-y border-rule">
              {p.works.slice(0, all ? undefined : 8).map((w) => <li key={w.id} className="py-4"><Link to={`/tenders/${w.id}`} className="link text-lg">{L(w.title)}</Link><p>{L(w.buyer)}</p><p className="text-sm text-muted">{n(w.qty)} {L(UNITS[w.unit])}{w.on && `, ${date(w.on)}`}</p></li>)}
              {!p.works.length && <li className="py-5">{tx('এখনো কোনো টেন্ডার পায়নি।', 'No tenders won yet.')}</li>}
            </ul>
            {!all && p.works.length > 8 && <button type="button" className="btn btn-sm mt-4" onClick={() => setAll(true)}>{tx('আরও টেন্ডার দেখুন', 'Show more tenders')}</button>}
          </section>
        </div>
      </div>
    </div>
  );
}
