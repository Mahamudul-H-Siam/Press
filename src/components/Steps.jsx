import JobArt from '../art/JobArt';

const STEPS = [
  ['leaflet', 'কোম্পানি কাজ দেয়', 'কী ছাপা হবে, কত পিস, কোন কাগজ, কত রঙ, কোথায় পৌঁছাবে। সব এক ফর্মে।', 'bg-sky'],
  ['cheque', 'প্রেস দর দেয়', 'মেশিন আর ধাপ মিললে প্রেস নিজেই খরচ ভেঙে দর পাঠায়। অন্য প্রেস সেই দর দেখে না।', 'bg-yellow'],
  ['carton', 'স্যাম্পল মেলে', 'বাছাই করা প্রেস ছাপা স্যাম্পল বা ডামি দেখায়। কাগজের GSM আর রঙ তখনই মেলানো হয়।', 'bg-pink'],
  ['bag', 'কাজ শুরু', 'কোম্পানি একটা প্রেসকে কাজ দেয়। পুরো টাকার হিসাব দুজনের সামনেই থাকে।', 'bg-sky'],
];

export default function Steps() {
  return (
    <section className="wrap py-14 sm:py-20">
      <h2 className="h-sec max-w-[20ch]">টেন্ডার থেকে ছাপা, চার ধাপে</h2>
      <ol className="mt-8 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(([art, h, p, bg]) => (
          <li key={h}>
            <div className={bg}><JobArt type={art} className="mx-auto h-[150px]" /></div>
            <h3 className="mt-4 text-[22px]">{h}</h3>
            <p className="mt-1">{p}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
