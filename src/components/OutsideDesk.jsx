import { Link } from 'react-router-dom';
import { useLang } from '../i18n/Lang';
import { siteOf } from '../lib/link';
import { isOpen, useLoad, useStore } from '../store/Store';
import { Wait } from './Bits';

// অন্য কোম্পানির সাইটের যে টেন্ডারগুলো Press-এর দল চালায়
export default function OutsideDesk() {
  const { tenders, questions, bidsOn, load } = useStore();
  const state = useLoad('work');
  const { tx, L, left, bidCount } = useLang();
  const list = tenders.filter((t) => t.source).sort((a, b) => isOpen(b) - isOpen(a) || a.deadline.localeCompare(b.deadline));
  const where = (t) => (t.status === 'awarded' ? tx('কাজ দেওয়া হয়েছে', 'Awarded') : t.called ? tx('বাছাই করা প্রেসকে ডাকা হয়েছে', 'Presses called in') : left(t.deadline));
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <p className="max-w-[60ch]">{tx('কোম্পানির ওয়েবসাইটে পাওয়া ছাপার টেন্ডার এখানে তুলুন। প্রেস Press থেকেই দর দেবে, আর আপনি সেরা কয়েকজনকে বেছে কোম্পানির অফিসে ডাকবেন।', 'Add print tenders you find on company websites. Presses bid on them here, and you pick the best few to call to the company’s office.')}</p>
        <Link to="/admin/add-tender" className="btn btn-main">{tx('টেন্ডার যোগ করুন', 'Add a tender')}</Link>
      </div>
      {state !== 'ready' ? <div className="mt-8"><Wait state={state} retry={() => load('work', '')} /></div> : (
        <ul className="mt-8 divide-y divide-rule border-y border-rule">
          {list.map((t) => {
            const ask = questions.filter((q) => q.tender === t.id && !q.a).length;
            return (
              <li key={t.id} className="grid items-center gap-x-8 gap-y-2 py-5 sm:grid-cols-[5fr_3fr_auto]">
                <div className="min-w-0"><Link to={`/tenders/${t.id}`} className="link text-lg">{L(t.title)}</Link><p>{L(t.buyer)}, <span className="text-muted">{siteOf(t.source)}</span></p></div>
                <p>{where(t)}{ask > 0 && <span className="block font-bold">{tx('প্রশ্নের উত্তর বাকি', 'Questions to answer')}</span>}</p>
                <p className="display text-xl">{bidCount(bidsOn(t))}</p>
              </li>
            );
          })}
          {!list.length && <li className="py-5">{tx('এখনো কিছু যোগ করা হয়নি।', 'Nothing added yet.')}</li>}
        </ul>
      )}
    </section>
  );
}
