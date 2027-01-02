import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useLang } from '../i18n/Lang';
import { useLoad, useStore } from '../store/Store';
import { PaperLine, PaperStatus, Wait } from './Bits';

// যাচাই দল এখানে প্রেসের কাগজ মিলিয়ে দেখে
export default function PaperDesk() {
  const { checks, checkPaper, load } = useStore();
  const state = useLoad('checks');
  const { tx, L } = useLang();
  if (state !== 'ready') return <Wait state={state} retry={() => load('checks', '')} />;
  const act = async (d, status) => {
    if (await checkPaper(d.id, status)) toast(status === 'ok' ? tx('কাগজটা এখন প্রোফাইলে দেখা যাবে', 'The paper now shows on the profile') : tx('কাগজটা ফেরত গেছে', 'The paper was sent back'));
  };
  return (
    <section>
      <p className="max-w-[60ch]">{tx('নম্বরটা যে অফিস দিয়েছে তাদের তালিকায় মিলিয়ে দেখুন। অনুমোদন দিলে কোম্পানি এটাকে যাচাই করা কাগজ হিসেবে দেখবে।', 'Match the number with the office that issued it. Once you approve a paper, companies see it as checked.')} {tx('ওয়ার্ক অর্ডার হলে যে কোম্পানি কাজ দিয়েছিল তাদের কাছে টাকা আর বছর মিলিয়ে নিন, কারণ এটা থেকেই প্রেসের স্ট্যান্ডার্ড হয়।', 'For a work order, confirm the amount and year with the company that gave the job, because the press’s standard comes from it.')}</p>
      <ul className="mt-6 divide-y divide-rule border-y border-rule">
        {checks.map((d) => (
          <li key={d.id} className="grid items-center gap-x-8 gap-y-3 py-5 md:grid-cols-[3fr_5fr_minmax(290px,auto)]">
            <Link to={`/presses/${d.press}`} className="link text-lg">{L(d.name)}</Link>
            <PaperLine d={d} />
            <div className="flex gap-2 md:justify-end">
              {d.status === 'wait' ? (
                <>
                  <button type="button" className="btn btn-sm" onClick={() => act(d, 'no')}>{tx('ফেরত দিন', 'Send back')}</button>
                  <button type="button" className="btn btn-sm btn-solid" onClick={() => act(d, 'ok')}>{tx('অনুমোদন দিন', 'Approve')}</button>
                </>
              ) : <PaperStatus d={d} />}
            </div>
          </li>
        ))}
        {!checks.length && <li className="py-5">{tx('যাচাইয়ের জন্য কোনো কাগজ নেই।', 'No papers to check.')}</li>}
      </ul>
    </section>
  );
}
