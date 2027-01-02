// একটা টেন্ডারের মাপ, কাগজ, রঙ আর ফিনিশিং থেকে কী কী ম্যাটেরিয়াল লাগবে তার আনুমানিক হিসাব।
import { paperOf } from '../data/options.js';
import { boxInMm } from './box.js';
import { dimsInMm } from './format.js';

const p = (bn, en) => ({ bn, en });
const SHEET = [711, 1016]; // ২৮ × ৪০ ইঞ্চি
const SHEET_M2 = (SHEET[0] * SHEET[1]) / 1e6;
const WASTE = 1.05;
const U = {
  sheet: p('শিট', 'sheets'), m2: p('বর্গমিটার', 'sq m'), piece: p('পিস', 'pieces'), set: p('সেট', 'set'), plate: p('প্লেট', 'plates'), none: null,
};

const inkName = (n) => (n === 4 ? p('৪ রঙ (সায়ান, ম্যাজেন্টা, হলুদ, কালো)', '4 colours (cyan, magenta, yellow, black)') : n === 2 ? p('২ রঙ', '2 colours') : p('১ রঙ', '1 colour'));
const gsmOf = (paper) => Number(paper.replace(/\D/g, ''));
const sidesIn = (colors) => colors.split('/').map(Number);

const ups = ([w, h]) => {
  const fit = (a, b) => Math.floor(SHEET[0] / a) * Math.floor(SHEET[1] / b);
  return Math.max(fit(w, h), fit(h, w));
};
// বক্স আর ব্যাগ খুলে সমান করলে যত বড়: চার পাশ, উপর নিচের ভাঁজ আর জোড়ার জায়গা
// c ছোট দিক, সেখানেই ভাঁজ পড়ে
const flat = (t, [a, b, c]) => (c && (t.type === 'carton' || t.type === 'bag') ? [2 * (a + c) + 15, b + 2 * c + 30] : [a, b]);

// তিন মাপের নাম জানা থাকলে: সবচেয়ে ছোট দিকটা পাশ, বাকি দুটোর মধ্যে উচ্চতা থাকলে সেটা খাড়া।
// তাই একই বক্স শুইয়ে বা দাঁড় করিয়ে মাপলেও কাগজের হিসাব একই আসে।
const sidesOfBox = (box) => {
  const [l, w, h] = boxInMm(box);
  const c = Math.min(l, w, h);
  return c === h ? [l, w, h] : c === w ? [l, h, w] : [w, h, l];
};

const sheetsFor = (size, count) => {
  const n = ups(size);
  // বড় কাজ একাধিক শিটে জোড়া দিয়ে হয়
  return Math.ceil(count * WASTE * (n ? 1 / n : Math.ceil((size[0] * size[1]) / (SHEET[0] * SHEET[1]))));
};

// সার্ভার থেকে আসা টেন্ডারে হিসাবটা সেভ করা থাকে, না থাকলে এখানেই করা হয়।
// প্রতিটা সারি: key (যোগফলের জন্য), name, spec, amount, unit, kg
export function materialsOf(t) {
  if (t.materials) return t.materials;
  const size = t.box ? sidesOfBox(t.box) : dimsInMm(t.size?.en ?? t.size);
  if (!size || !t.qty) return [];
  const open = flat(t, size);
  const leaves = t.leaves || 1;
  const gsm = gsmOf(t.paper);
  const [front, back] = sidesIn(t.colors);
  const has = (f) => t.finishes.includes(f);
  const rows = [];
  const add = (key, name, spec, amount, unit, kg) => rows.push({ key, name, spec, amount, unit: U[unit], kg });
  const m2 = (size2) => Math.ceil(((size2[0] * size2[1]) / 1e6) * t.qty * WASTE);

  if (t.paper === 'flex') {
    add('flex', p('ফ্লেক্স', 'Flex'), paperOf('flex'), m2(open), 'm2');
    add('ink-flex', p('কালি', 'Ink'), p('ফ্লেক্স প্রিন্টারের কালি, ৪ রঙ', 'Flex printer ink, 4 colours'), 0, 'none');
  } else if (t.parts?.length) {
    // ক্যালেন্ডার: প্রতিটা অংশের কাগজ আর প্লেট আলাদা করে
    let plates = 0;
    for (const x of t.parts) {
      const sheets = sheetsFor(open, t.qty * x.sheets);
      const [a, b] = sidesIn(x.colors);
      add(`${x.part === 'top' ? 'top' : 'paper'}-${x.paper}`, x.part === 'top' ? p('টপ শিটের কাগজ', 'Top sheet paper') : p('তারিখের পাতার কাগজ', 'Date sheet paper'), paperOf(x.paper), sheets, 'sheet', (sheets * SHEET_M2 * gsmOf(x.paper)) / 1000);
      plates += (a + b) * Math.ceil(x.sheets / Math.max(1, ups(open)));
    }
    add('plate', p('প্লেট', 'Printing plates'), p('২৮ × ৪০ ইঞ্চি', '28 × 40 inch'), plates, 'plate');
    const most = Math.max(...t.parts.flatMap((x) => sidesIn(x.colors)));
    add(`ink-${most}`, p('কালি', 'Ink'), inkName(most), 0, 'none');
  } else {
    const sheets = sheetsFor(open, t.qty * leaves);
    add(`paper-${t.paper}`, leaves > 1 ? p('ভেতরের কাগজ', 'Inside paper') : p('কাগজ', 'Paper'), paperOf(t.paper), sheets, 'sheet', (sheets * SHEET_M2 * gsm) / 1000);
    let plates = (front + back) * (leaves > 1 && !t.same ? Math.ceil(leaves / Math.max(1, ups(open))) : 1);
    if (t.cover) {
      const wrap = has('hardcover') ? 40 : 10;
      const n = sheetsFor([2 * size[0] + wrap, size[1] + (has('hardcover') ? 40 : 0)], t.qty);
      add(`cover-${t.cover.gsm}`, p('কভারের কাগজ', 'Cover paper'), t.cover.name, n, 'sheet', (n * SHEET_M2 * t.cover.gsm) / 1000);
      plates += 4;
    }
    add('plate', p('প্লেট', 'Printing plates'), p('২৮ × ৪০ ইঞ্চি', '28 × 40 inch'), plates, 'plate');
    const most = t.cover ? 4 : Math.max(front, back);
    add(`ink-${most}`, p('কালি', 'Ink'), inkName(most), 0, 'none');
  }

  // বইয়ের ল্যামিনেশন আর ইউভি শুধু কভারে বসে
  const skin = t.cover || t.type === 'book' ? [2 * size[0], size[1]] : leaves > 1 ? [size[0] * leaves, size[1]] : open;
  if (has('matt')) add('matt', p('ল্যামিনেশন ফিল্ম', 'Lamination film'), p('ম্যাট', 'Matt'), m2(skin), 'm2');
  if (has('gloss')) add('gloss', p('ল্যামিনেশন ফিল্ম', 'Lamination film'), p('গ্লস', 'Gloss'), m2(skin), 'm2');
  if (has('uv')) add('uv', p('ইউভি কোটিং', 'UV coating'), p('ডিজাইনের বাছাই করা জায়গায়', 'On selected areas'), 0, 'none');
  if (has('foil')) add('foil', p('ফয়েল', 'Foil'), p('ডিজাইনের বাছাই করা জায়গায়', 'On selected areas'), 0, 'none');
  if (has('diecut')) add('die', p('ডাই', 'Cutting die'), p('এই মাপে বানানো', 'Made to this size'), 1, 'set');
  if (has('hardcover')) add('board', p('বোর্ড', 'Binding board'), p('২ মিমি', '2 mm'), m2([2 * size[0], size[1]]), 'm2');
  const stand = t.board && dimsInMm(t.board.size?.en ?? t.board.size);
  if (stand) add(`board-${t.board.mm}`, p('বোর্ড', 'Binding board'), p(`${Number(t.board.mm).toLocaleString('bn-BD')} মিমি`, `${t.board.mm} mm`), m2(stand), 'm2');
  if (has('paste') || has('pad') || has('perfect') || has('hardcover')) add('glue', p('আঠা', 'Glue'), has('paste') ? p('জোড়া লাগানোর', 'For pasting') : p('বাঁধাইয়ের', 'For binding'), 0, 'none');
  if (has('sewn')) add('thread', p('সুতা', 'Thread'), p('বই সেলাইয়ের', 'For book sewing'), 0, 'none');
  if (has('wireo')) add('wireo', p('ওয়্যার-ও', 'Wire-O'), p('প্রতিটায় একটা', 'One each'), t.qty, 'piece');
  if (has('eyelet')) add('eyelet', p('আইলেট', 'Eyelets'), p('চার কোনায়', 'Four corners'), t.qty * 4, 'piece');
  if (has('handle')) add('handle', p('হাতল', 'Handles'), p('প্রতি ব্যাগে দুইটা', 'Two per bag'), t.qty * 2, 'piece');
  return rows;
}

// অনেকগুলো টেন্ডারের একই ম্যাটেরিয়াল যোগ করে এক তালিকা
export function totalMaterials(tenders) {
  const sum = new Map();
  for (const t of tenders) {
    for (const row of materialsOf(t)) {
      if (!row.amount || row.key === 'die') continue;
      // টপ শিটও একই কাগজ হলে এক সারিতে যোগ হয়
      const r = { ...row, key: row.key.replace(/^top-/, 'paper-').replace(/^board-2$/, 'board') };
      // একই GSM-এর ভেতরের কাগজ আর সাধারণ কাগজ এক সারিতে
      const name = r.key.startsWith('paper-') ? p('কাগজ', 'Paper') : r.name;
      const old = sum.get(r.key) ?? { ...r, name, amount: 0, kg: r.kg && 0, jobs: 0 };
      sum.set(r.key, { ...old, amount: old.amount + r.amount, kg: r.kg ? old.kg + r.kg : undefined, jobs: old.jobs + 1 });
    }
  }
  return [...sum.values()].sort((a, b) => (b.kg ?? 0) - (a.kg ?? 0));
}

// নমুনা দর বানাতে: কেজি প্রতি কাগজের আনুমানিক দাম, আর ফ্লেক্স বর্গমিটারে
const PER_KG = { offset: 125, art: 150, card: 150, duplex: 95, kraft: 105, security: 260 };
export function paperCost(t, rows) {
  const each = rows.reduce((c, r) => c + (r.key === 'flex' ? r.amount * 120 : r.kg ? r.kg * (r.key.startsWith('cover') ? 150 : PER_KG[r.key.replace(/^\w+-|\d/g, '')]) : 0), 0);
  return each / t.qty;
}
