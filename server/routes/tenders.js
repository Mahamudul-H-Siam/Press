import { BOARDS, CALENDAR_KINDS, COLORS, FINISHES, JOB_TYPES, PAPERS, PLACES, PROOFS, SHEET_PAPERS, UNITS } from '../../src/data/options.js';
import { BOX_UNITS, LARGEST, SMALLEST, boxSize, isBox, roundBox } from '../../src/lib/box.js';
import { mainOf } from '../../src/lib/calendar.js';
import { dimsInMm } from '../../src/lib/format.js';
import { webLink } from '../../src/lib/link.js';
import { materialsOf } from '../../src/lib/materials.js';
import { audit, only } from '../auth.js';
import { Oops } from '../errors.js';
import { OPEN, listCompanies, listTenders, myWork, oneTender } from '../queries.js';
import { clean, ids, obj, text } from '../schema.js';
import { slugFor } from './account.js';

const one = (list) => ({ enum: list.map((x) => x.id) });
export const code = { params: obj({ code: { type: 'string', pattern: '^PR-\\d{1,12}$' } }) };
const money = { type: 'number', minimum: 0, maximum: 1e9 };
const taka = (v) => Math.round(v * 100) / 100;

// অ্যাকাউন্ট নেই এমন কোম্পানি: নাম আগে থেকে থাকলে সেটাই, না থাকলে নতুন
async function managedCompany(t, name, place) {
  await t.query('insert into companies (slug, name_bn, name_en, district_id, trade_licence, managed) values ($1, $2, $2, $3, \'\', true) on conflict (lower(name_en)) where managed do nothing', [slugFor(name, 'company'), name, place]);
  const [c] = await t.query('select id from companies where managed and lower(name_en) = lower($1)', [name]);
  return c.id;
}

// হিসাব করা ম্যাটেরিয়াল টেন্ডারের সাথে সেভ হয়। নমুনা ডেটাও এটাই ব্যবহার করে।
export const materialRows = (t) => materialsOf(t).map((r, position) => ({
  position, key: r.key, name_bn: r.name.bn, name_en: r.name.en, spec_bn: r.spec.bn, spec_en: r.spec.en, amount: r.amount, unit_bn: r.unit?.bn ?? null, unit_en: r.unit?.en ?? null, kg: r.kg ?? null,
}));

export const partRows = (t) => (t.parts ?? []).map((x, position) => ({ position, ...x }));

// ক্যালেন্ডার কত পাতার আর কোন অংশ কেমন, সেটা না লিখলে টেন্ডার খোলে না। ডায়েরিতে অংশ নেই।
const PART = obj({ part: { enum: ['top', 'page'] }, sheets: { type: 'integer', minimum: 1, maximum: 400 }, paper: one(SHEET_PAPERS), colors: one(COLORS) });
const BOARD = obj({ mm: { enum: BOARDS.map((x) => Number(x.id)).filter(Boolean) }, size: text(60) });
function checkCalendar(b) {
  const some = b.kind || b.parts?.length || b.board;
  if (b.type !== 'calendar') { if (some) throw new Oops(400, 'invalid'); return b; }
  if (!b.kind) throw new Oops(400, 'calendar_details');
  if (b.kind === 'diary') { if (b.parts?.length || b.board) throw new Oops(400, 'invalid'); return b; }
  const parts = ['top', 'page'].flatMap((k) => (b.parts ?? []).filter((x) => x.part === k));
  const [top, page] = ['top', 'page'].map((k) => parts.filter((x) => x.part === k));
  if (page.length !== 1 || top.length > 1 || (top[0] && top[0].sheets !== 1)) throw new Oops(400, 'calendar_details');
  const board = b.board && clean(b.board);
  if (board && !dimsInMm(board.size)) throw new Oops(400, 'bad_board');
  return { ...b, parts, board, ...mainOf(parts) };
}

// বক্স আর ব্যাগে তিন মাপ আলাদা করে দিতে হয়, আর এক লাইনের মাপটা সেখান থেকেই বসে। অন্য কাজে মাপ যেমন লেখা তেমনই।
const SIDE = { type: 'number', minimum: SMALLEST, maximum: LARGEST };
const BOX = obj({ length: SIDE, width: SIDE, height: SIDE, unit: one(BOX_UNITS) });
function checkSize(b) {
  if (!isBox(b.type)) {
    if (b.box || !b.size) throw new Oops(400, 'invalid');
    return { ...b, size: { bn: b.size, en: b.size } };
  }
  if (!b.box) throw new Oops(400, 'box_sides');
  const box = roundBox(b.box);
  return { ...b, box, size: boxSize(box) };
}

// কাজটা যার: কোম্পানির নিজের টেন্ডার, আর বাইরের কোম্পানির হলে Press-এর দল
const RUNS = `(t.company_id = $2::uuid or ($3::text = 'admin' and t.source_url is not null))`;
export const owned = async (t, v, tender) => {
  const [row] = await t.query(`select t.id, t.status::text as status, t.final_called_at is not null as called, ${OPEN} as sealed from tenders t where t.code = $1 and ${RUNS} for update`, [tender, v.companyId, v.role]);
  if (!row) throw new Oops(404, 'not_found');
  return row;
};

export default async function tenders(app) {
  const { db } = app;

  app.get('/api/companies', () => listCompanies(db));

  app.get('/api/tenders', {
    schema: { querystring: obj({ company: text(60), cursor: text(40), limit: { type: 'integer', minimum: 1, maximum: 200, default: 100 } }, ['company', 'cursor', 'limit']) },
  }, (req) => listTenders(db, req.viewer, req.query));

  app.get('/api/tenders/:code', { schema: code }, async (req) => {
    const out = await oneTender(db, req.viewer, req.params.code);
    if (!out) throw new Oops(404, 'not_found');
    return out;
  });

  app.get('/api/me/work', (req) => {
    if (!req.viewer.role) throw new Oops(403, 'not_allowed');
    return myWork(db, req.viewer);
  });

  // কোম্পানি নিজের টেন্ডার দেয়। অ্যাডমিন দেয় অন্য কোম্পানির সাইটের টেন্ডার, সাথে মূল লিংক; সেখানে বাজেট না থাকলেও চলে।
  app.post('/api/tenders', {
    preHandler: only('buyer', 'admin'),
    schema: {
      body: obj({
        type: one(JOB_TYPES), title: text(200), qty: { type: 'integer', minimum: 1, maximum: 1e9 }, unit: { enum: Object.keys(UNITS) }, size: text(60), paper: one(PAPERS), colors: one(COLORS),
        finishes: ids(FINISHES), leaves: { type: 'integer', minimum: 0, maximum: 5000 }, proof: one(PROOFS), min: { type: 'number', minimum: 1, maximum: 1e11 }, max: { type: 'number', minimum: 1, maximum: 1e11 },
        place: one(PLACES), deadline: { type: 'string', format: 'date' }, note: text(3000, 0),
        company: text(200), source: text(2000),
        box: BOX, kind: one(CALENDAR_KINDS), parts: { type: 'array', maxItems: 2, items: PART }, board: BOARD,
      }, ['size', 'box', 'kind', 'parts', 'board', 'leaves', 'note', 'min', 'max', 'company', 'source']),
    },
  }, async (req, reply) => {
    const v = req.viewer;
    const b = checkSize(checkCalendar({ note: '', ...clean(req.body) }));
    if (v.status === 'rejected') throw new Oops(403, 'sent_back');
    if (!b.title) throw new Oops(400, 'invalid');
    const outside = v.role === 'admin';
    const source = outside ? webLink(b.source) : null;
    if (outside ? !b.company : b.company || b.source) throw new Oops(400, 'invalid');
    if (outside && !source) throw new Oops(400, 'bad_link');
    const none = b.min === undefined && b.max === undefined;
    if (none ? !outside : !(b.max >= b.min)) throw new Oops(400, 'bad_budget');
    const rows = materialRows(b);
    if (rows.some((r) => !(r.amount < 1e12) || (r.kg ?? 0) >= 1e12)) throw new Oops(400, 'bad_size');
    const id = await db.tx(async (t) => {
      const [day] = await t.query(`select $1::date > bd_today() and $1::date <= bd_today() + 365 as ok`, [b.deadline]);
      if (!day.ok) throw new Oops(400, 'bad_deadline');
      const [n] = await t.query(
        `insert into tenders (company_id, created_by, job_type_id, title_bn, title_en, quantity, unit_id, size_bn, size_en, paper_id, colour_id, proof_id, leaves, district_id, budget_min, budget_max, deadline, note_bn, note_en, source_url, calendar_kind, board_mm, board_bn, board_en, box_length, box_width, box_height, box_unit)
         values ($1, $2, $3, $4, $4, $5, $6, $7, $21, $8, $9, $10, $11, $12, $13, $14, $15, $16, $16, $17, $18, $19, $20, $20, $22, $23, $24, $25) returning id::text as id, code`,
        [outside ? await managedCompany(t, b.company, b.place) : v.companyId, v.userId, b.type, b.title, b.qty, b.unit, b.size.bn, b.paper, b.colors, b.proof, b.leaves || null, b.place, b.min ?? null, b.max ?? null, b.deadline, b.note, source, b.kind ?? null, b.board?.mm ?? null, b.board?.size ?? null,
          b.size.en, b.box?.length ?? null, b.box?.width ?? null, b.box?.height ?? null, b.box?.unit ?? null]);
      await t.query(
        `insert into tender_parts (tender_id, part, sheets, paper_id, colour_id, position)
         select $1::bigint, x.* from jsonb_to_recordset($2::jsonb) as x(part text, sheets smallint, paper text, colors text, position smallint)`, [n.id, JSON.stringify(partRows(b))]);
      await t.query('insert into tender_finishes (tender_id, finish_id, position) select $1::bigint, f, n from jsonb_array_elements_text($2::jsonb) with ordinality as x(f, n)', [n.id, JSON.stringify(b.finishes)]);
      await t.query(
        `insert into tender_materials (tender_id, position, key, name_bn, name_en, spec_bn, spec_en, amount, unit_bn, unit_en, kg)
         select $1::bigint, x.* from jsonb_to_recordset($2::jsonb) as x(position smallint, key text, name_bn text, name_en text, spec_bn text, spec_en text, amount numeric, unit_bn text, unit_en text, kg numeric)`,
        [n.id, JSON.stringify(rows)]);
      await audit(t, v.userId, 'tender.create', 'tender', n.code);
      return n.code;
    });
    reply.code(201);
    return { id };
  });

  // দর দেওয়া, বা আগের দর বদলানো
  app.put('/api/tenders/:code/bid', {
    preHandler: only('press'),
    schema: { ...code, body: obj({ paper: money, print: money, finish: money, delivery: money, days: { type: 'integer', minimum: 1, maximum: 365 }, note: text(2000, 0) }, ['note']) },
  }, async (req) => {
    const v = req.viewer;
    const b = clean(req.body);
    const cost = [b.paper, b.print, b.finish, b.delivery].map(taka);
    if (!cost[0] || !cost[1]) throw new Oops(400, 'bad_price');
    if (!v.pressOk) throw new Oops(403, v.status === 'rejected' ? 'sent_back' : 'not_checked');
    await db.tx(async (t) => {
      // একই সময়ে কাজ দেওয়া হয়ে গেলে যেন দর না ঢোকে
      const [x] = await t.query(`select t.id::text as id, t.tier, t.job_type_id as type, ${OPEN} as open from tenders t where t.code = $1 for share`, [req.params.code]);
      if (!x) throw new Oops(404, 'not_found');
      if (!x.open) throw new Oops(409, 'closed');
      if (x.tier > v.tier) throw new Oops(403, 'level_too_low');
      await t.query(
        `insert into bids (tender_id, press_id, created_by, paper, print, finish, delivery, days, note, similar_jobs)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9,
                 (select count(*) from bids b join tenders o on o.id = b.tender_id where b.press_id = $2 and b.status = 'won' and o.job_type_id = $10))
         on conflict (tender_id, press_id) do update set created_by = excluded.created_by, paper = excluded.paper, print = excluded.print, finish = excluded.finish,
                 delivery = excluded.delivery, days = excluded.days, note = excluded.note, similar_jobs = greatest(bids.similar_jobs, excluded.similar_jobs), status = 'sent', receipt = excluded.receipt, sent_at = now()`,
        [x.id, v.pressId, v.userId, ...cost, b.days, b.note ?? '', x.type]);
      await audit(t, v.userId, 'bid.save', 'tender', req.params.code, { cost, days: b.days });
    });
    return oneTender(db, v, req.params.code);
  });

  app.put('/api/tenders/:code/shortlist', { preHandler: only('buyer', 'admin'), schema: { ...code, body: obj({ press: text(60), on: { type: 'boolean' } }) } }, async (req) => {
    await db.tx(async (t) => {
      const x = await owned(t, req.viewer, req.params.code);
      if (x.status !== 'open' || x.called) throw new Oops(409, 'closed');
      if (x.sealed) throw new Oops(409, 'sealed');
      const done = await t.query(`update bids set status = $1::bid_status where tender_id = $2 and press_id = (select id from presses where slug = $3) returning id`, [req.body.on ? 'short' : 'sent', x.id, req.body.press]);
      if (!done.length) throw new Oops(404, 'not_found');
      await audit(t, req.viewer.userId, 'bid.shortlist', 'tender', req.params.code, req.body);
    });
    return oneTender(db, req.viewer, req.params.code);
  });

  // সবচেয়ে কম দরের কয়েকজনকে একবারে বাছাই। পরে একজন একজন করে বদলানো যায়।
  app.put('/api/tenders/:code/top', { preHandler: only('buyer', 'admin'), schema: { ...code, body: obj({ count: { type: 'integer', minimum: 1, maximum: 10 } }) } }, async (req) => {
    await db.tx(async (t) => {
      const x = await owned(t, req.viewer, req.params.code);
      if (x.status !== 'open' || x.called) throw new Oops(409, 'closed');
      if (x.sealed) throw new Oops(409, 'sealed');
      await t.query(
        `update bids b set status = (case when r.n <= $2 then 'short' else 'sent' end)::bid_status
           from (select id, row_number() over (order by unit_price, days, id) as n from bids where tender_id = $1) r where r.id = b.id`, [x.id, req.body.count]);
      await audit(t, req.viewer.userId, 'bid.top', 'tender', req.params.code, req.body);
    });
    return oneTender(db, req.viewer, req.params.code);
  });

  // বাছাই করা প্রেসকে কাগজপত্র নিয়ে অফিসে ডাকা। এর পর নতুন দর আর বাছাই বদল বন্ধ, তবে তারিখ বা ঠিকানা আবার পাঠিয়ে ঠিক করা যায়।
  app.put('/api/tenders/:code/final', {
    preHandler: only('buyer', 'admin'),
    schema: { ...code, body: obj({ on: { type: 'string', format: 'date' }, place: text(300), papers: text(600) }) },
  }, async (req) => {
    const b = clean(req.body);
    if (!b.place || !b.papers) throw new Oops(400, 'invalid');
    await db.tx(async (t) => {
      const x = await owned(t, req.viewer, req.params.code);
      if (x.status !== 'open') throw new Oops(409, 'closed');
      if (x.sealed) throw new Oops(409, 'sealed');
      const [ok] = await t.query(`select $1::date between bd_today() and bd_today() + 180 as day, exists (select 1 from bids where tender_id = $2 and status = 'short') as picked`, [b.on, x.id]);
      if (!ok.picked) throw new Oops(409, 'none_picked');
      if (!ok.day) throw new Oops(400, 'bad_final_day');
      await t.query('update tenders set final_called_at = coalesce(final_called_at, now()), final_on = $2, final_place = $3, final_papers = $4 where id = $1', [x.id, b.on, b.place, b.papers]);
      await audit(t, req.viewer.userId, 'tender.final', 'tender', req.params.code, b);
    });
    return oneTender(db, req.viewer, req.params.code);
  });

  app.post('/api/tenders/:code/award', { preHandler: only('buyer', 'admin'), schema: { ...code, body: obj({ press: text(60) }) } }, async (req) => {
    await db.tx(async (t) => {
      const x = await owned(t, req.viewer, req.params.code);
      if (x.status !== 'open') throw new Oops(409, 'closed');
      if (x.sealed) throw new Oops(409, 'sealed');
      const won = await t.query(`update bids set status = 'won' where tender_id = $1 and press_id = (select id from presses where slug = $2) and (not $3::boolean or status = 'short') returning id`, [x.id, req.body.press, x.called]);
      if (!won.length) throw new Oops(x.called ? 409 : 404, x.called ? 'not_picked' : 'not_found');
      await t.query(`update bids set status = 'lost' where tender_id = $1 and status <> 'won'`, [x.id]);
      await t.query(`update tenders set status = 'awarded', awarded_at = now() where id = $1`, [x.id]);
      await audit(t, req.viewer.userId, 'tender.award', 'tender', req.params.code, req.body);
    });
    return oneTender(db, req.viewer, req.params.code);
  });

  app.post('/api/tenders/:code/questions', { preHandler: only('press'), schema: { ...code, body: obj({ text: text(1000) }) } }, async (req) => {
    const v = req.viewer;
    const q = clean(req.body).text;
    if (!q) throw new Oops(400, 'invalid');
    if (!v.pressOk) throw new Oops(403, v.status === 'rejected' ? 'sent_back' : 'not_checked');
    const done = await db.query(
      `insert into questions (tender_id, press_id, body_bn, body_en) select t.id, $2, $3, $3 from tenders t where t.code = $1 and ${OPEN} returning id`, [req.params.code, v.pressId, q]);
    if (!done.length) throw new Oops(409, 'closed');
    await audit(db, v.userId, 'question.ask', 'tender', req.params.code);
    return oneTender(db, v, req.params.code);
  });

  app.put('/api/questions/:id/answer', { preHandler: only('buyer', 'admin'), schema: { params: obj({ id: { type: 'integer', minimum: 1, maximum: Number.MAX_SAFE_INTEGER } }), body: obj({ text: text(2000) }) } }, async (req) => {
    const a = clean(req.body).text;
    if (!a) throw new Oops(400, 'invalid');
    const [q] = await db.query(
      `update questions q set answer_bn = $4, answer_en = $4, answered_at = now() from tenders t where q.id = $1 and t.id = q.tender_id and ${RUNS} returning t.code`, [req.params.id, req.viewer.companyId, req.viewer.role, a]);
    if (!q) throw new Oops(404, 'not_found');
    await audit(db, req.viewer.userId, 'question.answer', 'question', req.params.id);
    return oneTender(db, req.viewer, q.code);
  });
}
