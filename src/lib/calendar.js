import { num } from './format.js';

// ক্যালেন্ডারের অংশ: উপরের টপ শিট (থাকতেও পারে, নাও পারে) আর তারিখের পাতা। প্রতিটার পাতা, কাগজ আর রঙ আলাদা।
export const pagesOf = (parts) => parts.find((x) => x.part === 'page');

// টেন্ডারের মোট পাতা, মূল কাগজ আর রঙ অংশগুলো থেকেই আসে, তাই দুই জায়গায় দুই রকম লেখা থাকতে পারে না
export const mainOf = (parts) => {
  const { paper, colors } = pagesOf(parts);
  return { paper, colors, leaves: parts.reduce((n, x) => n + x.sheets, 0) };
};

export const calendar = (kind, pages, paper, colors, { top = null, board = null } = {}) => {
  const parts = [...(top ? [{ part: 'top', sheets: 1, ...top }] : []), { part: 'page', sheets: pages, paper, colors }];
  return { kind, parts, board, ...mainOf(parts) };
};

// দুই পিঠে ছাপা হলে এক পাতায় দুই পৃষ্ঠা
export const sidesOf = (x) => x.sheets * (x.colors.endsWith('/0') ? 1 : 2);

// ফর্মের ঘরগুলোর শুরু
export const CALENDAR_START = { kind: '', pages: '', top: true, topPaper: 'art150', topColors: '1/0', board: '0', boardSize: '' };

// ফর্মের ঘর থেকে টেন্ডারে যা যায়। পাতা না লেখা পর্যন্ত অংশ তৈরি হয় না।
export function calendarFrom(f) {
  const pages = Math.round(num(f.pages));
  if (!f.kind) return {};
  if (f.kind === 'diary' || !pages) return { kind: f.kind };
  return calendar(f.kind, pages, f.paper, f.colors, {
    top: f.top ? { paper: f.topPaper, colors: f.topColors } : null,
    board: Number(f.board) ? { mm: Number(f.board), size: f.boardSize } : null,
  });
}
