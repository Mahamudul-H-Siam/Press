import { useState } from 'react';
import { Link } from 'react-router-dom';
import PressMachine from '../art/PressMachine';
import TenderCard from '../components/TenderCard';
import CommissionCut from '../components/CommissionCut';
import BidTable from '../components/BidTable';
import TierStacks from '../components/TierStacks';
import Steps from '../components/Steps';
import { JOB_TYPES } from '../data/seed';
import { isOpen, useStore } from '../store/Store';

export default function Home() {
  const { tenders, bids } = useStore();
  const [type, setType] = useState('all');
  const open = tenders.filter(isOpen);
  const shown = (type === 'all' ? open : open.filter((t) => t.type === type)).slice(0, 6);
  const sample = tenders.find((t) => t.id === 'PR-101');

  return (
    <>
      <section className="overflow-hidden bg-pink">
        <div className="wrap grid gap-x-12 gap-y-5 pt-10 sm:pt-14 lg:grid-cols-[7fr_5fr] lg:items-end">
          <h1 className="text-[42px] leading-[1.12] sm:text-[62px] xl:text-[72px]">ছাপার কাজ আসুক সরাসরি প্রেসের হাতে</h1>
          <div className="lg:pb-3">
            <p className="max-w-[44ch] text-[18px] sm:text-[20px]">কোম্পানি তাদের ছাপার টেন্ডার এখানে দেয়, প্রেস নিজে দর দিয়ে কাজ ধরে। মাঝখানে কোনো দালাল নেই।</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/tenders" className="btn">ছাপার কাজ দেখুন</Link>
              <Link to="/buyer/post-tender" className="btn btn-line">টেন্ডার দিন</Link>
            </div>
          </div>
        </div>
        <PressMachine className="mt-6 block h-[270px] w-full sm:h-[360px] lg:mt-2 lg:h-[440px]" />
      </section>

      <section className="wrap py-14 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="h-sec">এখন দর চলছে</h2>
          <Link to="/tenders" className="font-semibold text-blue underline underline-offset-4">সব কাজ দেখুন</Link>
        </div>
        <div className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
          {[{ id: 'all', label: 'সব' }, ...JOB_TYPES].map((j) => (
            <button key={j.id} className="chip flex-none" aria-pressed={type === j.id} onClick={() => setType(j.id)}>{j.label}</button>
          ))}
        </div>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((t) => <TenderCard key={t.id} t={t} />)}
        </div>
        {!shown.length && <p className="sheet p-8 text-center">এই ধরনের খোলা কাজ এখন নেই।</p>}
      </section>

      <CommissionCut />
      <Steps />

      <section className="bg-blue text-white">
        <div className="wrap py-14 sm:py-20">
          <h2 className="h-sec">সব দর এক ছকে, খরচ ভেঙে দেখা যায়</h2>
          <p className="mt-3 max-w-[62ch] text-[18px]">কাগজ, ছাপা, ফিনিশিং আর ডেলিভারির দাম আলাদা করে আসে। তাই কোম্পানি বোঝে কোথায় কত লাগছে, আর প্রেস ন্যায্য দাম পায়।</p>
          <div className="mt-8"><BidTable tender={sample} bids={bids.filter((b) => b.tender === sample.id)} /></div>
          <p className="mt-3 text-[15px]">উদাহরণ: {sample.title}। আসল কাজে দর শুধু কোম্পানিই দেখে।</p>
        </div>
      </section>

      <TierStacks />

      <section className="grid md:grid-cols-2">
        {[
          ['bg-hot', 'আপনার প্রেস আছে?', 'মেশিন আর আগের কাজের তথ্য দিন। যাচাই হলেই দর দেওয়া শুরু।', '/register?role=press', 'প্রেস নিবন্ধন করুন'],
          ['bg-yellow', 'আপনার ছাপার কাজ আছে?', 'মাপ, কাগজ আর পরিমাণ লিখে দিন। দর আসবে সরাসরি প্রেস থেকে।', '/register?role=buyer', 'কোম্পানি নিবন্ধন করুন'],
        ].map(([bg, h, p, to, cta]) => (
          <div key={to} className={`${bg} px-4 py-14 sm:px-8 sm:py-20 lg:px-[max(32px,calc((100vw-1176px)/2))]`}>
            <h2 className="h-sec">{h}</h2>
            <p className="mt-3 max-w-[38ch] text-[18px]">{p}</p>
            <Link to={to} className="btn mt-6">{cta}</Link>
          </div>
        ))}
      </section>
    </>
  );
}
