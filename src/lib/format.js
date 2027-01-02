const DAY = 86400000;

export const toISO = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const inDays = (n) => {
  const d = startOfDay(new Date());
  d.setDate(d.getDate() + n);
  return toISO(d);
};
const parse = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const daysLeft = (iso) => Math.round((parse(iso) - startOfDay(new Date())) / DAY);

export const latin = (s) => String(s).replace(/[০-৯]/g, (c) => '০১২৩৪৫৬৭৮৯'.indexOf(c));
// ইংরেজি বা বাংলা, দুই রকম সংখ্যাই ইনপুটে নেওয়া যায়।
export const num = (s) => {
  const v = parseFloat(latin(s).replace(/[^\d.]/g, ''));
  return Number.isFinite(v) ? v : 0;
};

// "১৮ × ১২ × ৫ সেমি", "8 x 4 ft" বা "A5" থেকে মিলিমিটারে চওড়া আর লম্বা। না বুঝলে null।
const A = { 3: [297, 420], 4: [210, 297], 5: [148, 210], 6: [105, 148] };
// তিন মাপ দেওয়া থাকলে (বক্স, ব্যাগ) তৃতীয়টা গভীরতা।
export const dimsInMm = (text) => {
  const s = latin(text ?? '').toLowerCase();
  const a = s.match(/\ba([3-6])\b/);
  if (a) return A[a[1]];
  const [w, h, d] = (s.split(',')[0].match(/\d+(\.\d+)?/g) ?? []).map(Number);
  const k = /ফুট|ft|feet|foot/.test(s) ? 304.8 : /ইঞ্চি|inch|in\b|"/.test(s) ? 25.4 : /মিমি|mm/.test(s) ? 1 : /সেমি|cm/.test(s) ? 10 : 0;
  return w && h && k ? [w * k, h * k, ...(d ? [d * k] : [])] : null;
};
export const sizeInMm = (text) => dimsInMm(text)?.slice(0, 2) ?? null;

export const makeFormat = (lang) => {
  const en = lang === 'en';
  const locale = en ? 'en-IN' : 'bn-BD';
  const n = (v) => Number(v).toLocaleString(locale, { maximumFractionDigits: 2 });
  const taka = (v) => `৳${Math.round(v).toLocaleString(locale)}`;
  const big = (v) => (v >= 1e7 ? [n(v / 1e7), en ? 'crore' : 'কোটি'] : v >= 1e5 ? [n(v / 1e5), en ? 'lakh' : 'লাখ'] : [Math.round(v).toLocaleString(locale), '']);
  const lakh = (v) => `৳${big(v).join(' ')}`.trim();
  return {
    n,
    taka,
    lakh,
    // প্রতি পিসের দাম
    rate: (v) => {
      const d = v < 20 ? 2 : 0;
      return `৳${Number(v).toLocaleString(locale, { minimumFractionDigits: d, maximumFractionDigits: d })}`;
    },
    qty: (v) => (v >= 1e5 ? big(v).join(' ') : en ? n(v) : v >= 1000 ? `${n(v / 1000)} হাজার` : n(v)),
    budget: (t) => {
      if (t.max == null) return en ? 'Budget not stated' : 'বাজেট লেখা নেই';
      const [a, ua] = big(t.min);
      const [b, ub] = big(t.max);
      const to = en ? 'to' : 'থেকে';
      return `৳${a}${ua === ub ? '' : ` ${ua}`} ${to} ${b} ${ub}`.trim();
    },
    date: (iso) => parse(iso).toLocaleDateString(en ? 'en-GB' : 'bn-BD', { day: 'numeric', month: 'long', year: 'numeric' }),
    // '2027-01' থেকে মাসের নাম
    month: (ym) => parse(`${ym}-01`).toLocaleDateString(en ? 'en-GB' : 'bn-BD', { month: 'long' }),
    left: (iso) => {
      const d = daysLeft(iso);
      if (d < 0) return en ? 'Closed' : 'সময় শেষ';
      if (d === 0) return en ? 'Last day' : 'আজ শেষ দিন';
      return en ? `${d} day${d === 1 ? '' : 's'} left` : `${n(d)} দিন বাকি`;
    },
    days: (d) => (en ? `${d} day${d === 1 ? '' : 's'}` : `${n(d)} দিন`),
    // null মানে দর নেওয়া চলছে আর এই মানুষের কাছে সংখ্যাটা গোপন
    bidCount: (c) => (c === null ? (en ? 'Sealed bids' : 'গোপন দর') : en ? (c ? `${c} bid${c === 1 ? '' : 's'}` : 'No bids yet') : c ? `${n(c)}টা দর` : 'এখনো দর নেই'),
  };
};
