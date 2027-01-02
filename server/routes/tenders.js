import { COLORS, FINISHES, JOB_TYPES, PAPERS, PLACES, PROOFS, UNITS } from '../../src/data/options.js';
import { materialsOf } from '../../src/lib/materials.js';
import { audit, only } from '../auth.js';
import { Oops } from '../errors.js';
import { listCompanies, listTenders, myWork, oneTender } from '../queries.js';
import { clean, ids, obj, text } from '../schema.js';

const one = (list) => ({ enum: list.map((x) => x.id) });
const code = { params: obj({ code: { type: 'string', pattern: '^PR-\\d{1,12}$' } }) };
const money = { type: 'number', minimum: 0, maximum: 1e9 };
const taka = (v) => Math.round(v * 100) / 100;

// হিসাব করা ম্যাটেরিয়াল টেন্ডারের সাথে সেভ হয়। নমুনা ডেটাও এটাই ব্যবহার করে।
export const materialRows = (t) => materialsOf(t).map((r, position) => ({
  position, key: r.key, name_bn: r.name.bn, name_en: r.name.en, spec_bn: r.spec.bn, spec_en: r.spec.en, amount: r.amount, unit_bn: r.unit?.bn ?? null, unit_en: r.unit?.en ?? null, kg: r.kg ?? null,
}));

const owned = async (t, v, tender) => {
  const [row] = await t.query(`select id, status::text as status from tenders where code = $1 and company_id = $2 for update`, [tender, v.companyId]);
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
    if (!req.viewer.companyId && !req.viewer.pressId) throw new Oops(403, 'not_allowed');
    return myWork(db, req.viewer);
  });

  app.post('/api/tenders', {
    preHandler: only('buyer'),
    schema: {
      body: obj({
        type: one(JOB_TYPES), title: text(200), qty: { type: 'integer', minimum: 1, maximum: 1e9 }, unit: { enum: Object.keys(UNITS) }, size: text(60), paper: one(PAPERS), colors: one(COLORS),
        finishes: ids(FINISHES), leaves: { type: 'integer', minimum: 0, maximum: 5000 }, proof: one(PROOFS), min: { type: 'number', minimum: 1, maximum: 1e11 }, max: { type: 'number', minimum: 1, maximum: 1e11 },
        place: one(PLACES), deadline: { type: 'string', format: 'date' }, note: text(3000, 0),
      }, ['leaves', 'note']),
    },
  }, async (req, reply) => {
    const v = req.viewer;
    const b = { note: '', ...clean(req.body) };
    if (v.status === 'rejected') throw new Oops(403, 'sent_back');
    if (!b.title || !b.size) throw new Oops(400, 'invalid');
    if (b.max < b.min) throw new Oops(400, 'bad_budget');
    const rows = materialRows(b);
    if (rows.some((r) => !(r.amount < 1e12) || (r.kg ?? 0) >= 1e12)) throw new Oops(400, 'bad_size');
    const id = await db.tx(async (t) => {
      const [day] = await t.query(`select $1::date > bd_today() and $1::date <= bd_today() + 365 as ok`, [b.deadline]);
      if (!day.ok) throw new Oops(400, 'bad_deadline');
      const [n] = await t.query(
        `insert into tenders (company_id, created_by, job_type_id, title_bn, title_en, quantity, unit_id, size_bn, size_en, paper_id, colour_id, proof_id, leaves, district_id, budget_min, budget_max, deadline, note_bn, note_en)
         values ($1, $2, $3, $4, $4, $5, $6, $7, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $16) returning id::text as id, code`,
        [v.companyId, v.userId, b.type, b.title, b.qty, b.unit, b.size, b.paper, b.colors, b.proof, b.leaves || null, b.place, b.min, b.max, b.deadline, b.note]);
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
      const [x] = await t.query(`select id::text as id, tier, job_type_id as type, status = 'open' and deadline >= bd_today() as open from tenders where code = $1 for share`, [req.params.code]);
      if (!x) throw new Oops(404, 'not_found');
      if (!x.open) throw new Oops(409, 'closed');
      if (x.tier > v.tier) throw new Oops(403, 'level_too_low');
      await t.query(
        `insert into bids (tender_id, press_id, created_by, paper, print, finish, delivery, days, note, similar_jobs)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9,
                 (select count(*) from bids b join tenders o on o.id = b.tender_id where b.press_id = $2 and b.status = 'won' and o.job_type_id = $10))
         on conflict (tender_id, press_id) do update set created_by = excluded.created_by, paper = excluded.paper, print = excluded.print, finish = excluded.finish,
                 delivery = excluded.delivery, days = excluded.days, note = excluded.note, similar_jobs = greatest(bids.similar_jobs, excluded.similar_jobs), status = 'sent'`,
        [x.id, v.pressId, v.userId, ...cost, b.days, b.note ?? '', x.type]);
      await audit(t, v.userId, 'bid.save', 'tender', req.params.code, { cost, days: b.days });
    });
    return oneTender(db, v, req.params.code);
  });

  app.put('/api/tenders/:code/shortlist', { preHandler: only('buyer'), schema: { ...code, body: obj({ press: text(60), on: { type: 'boolean' } }) } }, async (req) => {
    await db.tx(async (t) => {
      const x = await owned(t, req.viewer, req.params.code);
      if (x.status !== 'open') throw new Oops(409, 'closed');
      const done = await t.query(`update bids set status = $1::bid_status where tender_id = $2 and press_id = (select id from presses where slug = $3) returning id`, [req.body.on ? 'short' : 'sent', x.id, req.body.press]);
      if (!done.length) throw new Oops(404, 'not_found');
      await audit(t, req.viewer.userId, 'bid.shortlist', 'tender', req.params.code, req.body);
    });
    return oneTender(db, req.viewer, req.params.code);
  });

  app.post('/api/tenders/:code/award', { preHandler: only('buyer'), schema: { ...code, body: obj({ press: text(60) }) } }, async (req) => {
    await db.tx(async (t) => {
      const x = await owned(t, req.viewer, req.params.code);
      if (x.status !== 'open') throw new Oops(409, 'closed');
      const won = await t.query(`update bids set status = 'won' where tender_id = $1 and press_id = (select id from presses where slug = $2) returning id`, [x.id, req.body.press]);
      if (!won.length) throw new Oops(404, 'not_found');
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
      `insert into questions (tender_id, press_id, body_bn, body_en) select id, $2, $3, $3 from tenders where code = $1 and status = 'open' and deadline >= bd_today() returning id`, [req.params.code, v.pressId, q]);
    if (!done.length) throw new Oops(409, 'closed');
    await audit(db, v.userId, 'question.ask', 'tender', req.params.code);
    return oneTender(db, v, req.params.code);
  });

  app.put('/api/questions/:id/answer', { preHandler: only('buyer'), schema: { params: obj({ id: { type: 'integer', minimum: 1, maximum: Number.MAX_SAFE_INTEGER } }), body: obj({ text: text(2000) }) } }, async (req) => {
    const a = clean(req.body).text;
    if (!a) throw new Oops(400, 'invalid');
    const [q] = await db.query(
      `update questions q set answer_bn = $1, answer_en = $1, answered_at = now() from tenders t where q.id = $2 and t.id = q.tender_id and t.company_id = $3 returning t.code`, [a, req.params.id, req.viewer.companyId]);
    if (!q) throw new Oops(404, 'not_found');
    await audit(db, req.viewer.userId, 'question.answer', 'question', req.params.id);
    return oneTender(db, req.viewer, q.code);
  });
}
