const DAY = 86400000;

export const bn = (n) => Number(n).toLocaleString('bn-BD', { maximumFractionDigits: 2 });
export const taka = (n) => `৳${Math.round(n).toLocaleString('bn-BD')}`;
export const unitTaka = (n) =>
  `৳${Number(n).toLocaleString('bn-BD', { minimumFractionDigits: n < 20 ? 2 : 0, maximumFractionDigits: n < 20 ? 2 : 0 })}`;

export const lakh = (n) => {
  if (n >= 1e7) return `৳${bn(n / 1e7)} কোটি`;
  if (n >= 1e5) return `৳${bn(n / 1e5)} লাখ`;
  return taka(n);
};
export const budgetText = (t) => {
  const [a, ua] = lakh(t.min).split(' ');
  const [b, ub] = lakh(t.max).replace('৳', '').split(' ');
  return ua === ub ? `${a} থেকে ${b} ${ub ?? ''}`.trim() : `${lakh(t.min)} থেকে ${b} ${ub ?? ''}`.trim();
};

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const inDays = (n) => {
  const d = startOfDay(new Date());
  d.setDate(d.getDate() + n);
  return toISO(d);
};
export const toISO = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const parse = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const daysLeft = (iso) => Math.round((parse(iso) - startOfDay(new Date())) / DAY);
export const dateText = (iso) =>
  parse(iso).toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', year: 'numeric' });
export const leftText = (iso) => {
  const n = daysLeft(iso);
  if (n < 0) return 'সময় শেষ';
  if (n === 0) return 'আজ শেষ দিন';
  return `${bn(n)} দিন বাকি`;
};

// ইংরেজি বা বাংলা, দুই রকম সংখ্যাই ইনপুটে নেওয়া যায়।
export const num = (s) => {
  const v = parseFloat(String(s).replace(/[০-৯]/g, (c) => '০১২৩৪৫৬৭৮৯'.indexOf(c)).replace(/[^\d.]/g, ''));
  return Number.isFinite(v) ? v : 0;
};
