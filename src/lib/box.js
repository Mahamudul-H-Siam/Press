// বক্স আর ব্যাগের তিন মাপ। "৯ × ৫ × ৪" লিখলে কোনটা উচ্চতা বোঝা যায় না, তাই প্রতিটা আলাদা ঘরে নামসহ থাকে।
import { num } from './format.js';

const p = (bn, en) => ({ bn, en });

export const BOX_TYPES = ['carton', 'bag'];
export const isBox = (type) => BOX_TYPES.includes(type);
export const SIDES = [['length', p('দৈর্ঘ্য', 'Length')], ['width', p('প্রস্থ', 'Width')], ['height', p('উচ্চতা', 'Height')]];
export const BOX_UNITS = [{ id: 'cm', ...p('সেমি', 'cm'), mm: 10 }, { id: 'inch', ...p('ইঞ্চি', 'inch'), mm: 25.4 }, { id: 'mm', ...p('মিমি', 'mm'), mm: 1 }];
// ডাটাবেজে দশমিকের পর দুই ঘর থাকে
export const SMALLEST = 0.1;
export const LARGEST = 9999;
const round = (v) => Math.round(v * 100) / 100;

export const unitOf = (id) => BOX_UNITS.find((x) => x.id === id) ?? BOX_UNITS[0];
export const roundBox = (b) => ({ length: round(b.length), width: round(b.width), height: round(b.height), unit: b.unit });
export const boxInMm = (b) => SIDES.map(([k]) => b[k] * unitOf(b.unit).mm);
const write = (v, locale) => v.toLocaleString(locale, { useGrouping: false, maximumFractionDigits: 2 });

// এক লাইনের মাপ, সব সময় দৈর্ঘ্য × প্রস্থ × উচ্চতা। তিন ঘর থেকেই বানানো হয়, তাই দুই জায়গায় দুই রকম হয় না।
export const boxSize = (b) => p(
  `${SIDES.map(([k]) => write(b[k], 'bn-BD')).join(' × ')} ${unitOf(b.unit).bn}`,
  `${SIDES.map(([k]) => write(b[k], 'en-US')).join(' × ')} ${unitOf(b.unit).en}`,
);

// নমুনা ডেটায়: বক্স হলে মাপের লেখাটাও বসে, অন্য কাজে লেখাটাই মাপ
export const box = (length, width, height, unit) => ({ length, width, height, unit });
export const sized = (size) => (size.unit ? { size: boxSize(size), box: size } : { size });

export const BOX_START = { boxLength: '', boxWidth: '', boxHeight: '', boxUnit: 'cm' };
// ফর্মের ঘর থেকে। তিনটাই ঠিকমতো না লেখা পর্যন্ত null।
export function boxFrom(f) {
  const b = roundBox({ length: num(f.boxLength), width: num(f.boxWidth), height: num(f.boxHeight), unit: f.boxUnit });
  return SIDES.every(([k]) => b[k] >= SMALLEST && b[k] <= LARGEST) ? b : null;
}
