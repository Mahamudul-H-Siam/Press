// নমুনা কোম্পানি, প্রেস, টেন্ডার আর দর। ডেমো সাইট যে ডেটা দেখায় হুবহু সেটাই। সব কাল্পনিক।
import { COMPANIES } from '../../src/data/companies.js';
import { OUTSIDE, calendarTenders, closedBids, closedTender, onlineBids, onlineTenders, samplePapers, sampleProofs } from '../../src/data/online.js';
import { CROWD, PRESSES } from '../../src/data/presses.js';
import { seed } from '../../src/data/seed.js';
import { audit, hashPassword } from '../auth.js';
import { materialRows, partRows } from '../routes/tenders.js';

const both = (x) => (x && typeof x === 'object' ? x : { bn: x ?? '', en: x ?? '' });
const DISTRICT = { tinronga: 'dhaka', purbali: 'dhaka', dhansiri: 'gazipur', shital: 'narayanganj', nobanno: 'dhaka', harf: 'chattogram' };

export const isEmpty = async (db) => !(await db.query('select 1 as x from companies limit 1')).length;

// একগাদা সারি একবারে বসানো
const putAll = (t) => (sql, list) => t.query(sql, [JSON.stringify(list)]);
const putPresses = (put, presses) => put(
  `insert into presses (slug, name_bn, name_en, address_bn, address_en, district_id, trade_licence, machine_bn, machine_en, tier, jobs_done, since_year, status)
   select slug, name_bn, name_en, address_bn, address_en, district, licence, machine_bn, machine_en, tier, jobs, since, status::org_status
     from jsonb_to_recordset($1::jsonb) as x(slug text, name_bn text, name_en text, address_bn text, address_en text, district text, licence text, machine_bn text, machine_en text, tier smallint, jobs int, since smallint, status text)`,
  presses.map((p) => ({ slug: p.id, name_bn: p.name.bn, name_en: p.name.en, address_bn: p.place.bn, address_en: p.place.en, district: p.district ?? DISTRICT[p.id] ?? 'dhaka', licence: p.licence, machine_bn: p.machine.bn, machine_en: p.machine.en, tier: p.tier, jobs: p.jobs, since: p.since ?? null, status: p.status })));
// ক্যালেন্ডারের অংশ আর ম্যাটেরিয়ালের হিসাব
async function putDetails(put, tenders) {
  await put(
    `insert into tender_parts (tender_id, part, sheets, paper_id, colour_id, position)
     select t.id, x.part, x.sheets, x.paper, x.colors, x.position
       from jsonb_to_recordset($1::jsonb) as x(tender text, part text, sheets smallint, paper text, colors text, position smallint) join tenders t on t.code = x.tender`,
    tenders.flatMap((x) => partRows(x).map((r) => ({ tender: x.id, ...r }))));
  await put(
    `insert into tender_materials
     select t.id, x.position, x.key, x.name_bn, x.name_en, x.spec_bn, x.spec_en, x.amount, x.unit_bn, x.unit_en, x.kg
       from jsonb_to_recordset($1::jsonb) as x(tender text, position smallint, key text, name_bn text, name_en text, spec_bn text, spec_en text, amount numeric, unit_bn text, unit_en text, kg numeric)
       join tenders t on t.code = x.tender`,
    tenders.flatMap((x) => materialRows(x).map((r) => ({ tender: x.id, ...r }))));
}
const boardOf = (x) => ({ kind: x.kind ?? null, mm: x.board?.mm ?? null, board_bn: x.board?.size.bn ?? null, board_en: x.board?.size.en ?? null });
const sidesOf = (x) => ({ box_length: x.box?.length ?? null, box_width: x.box?.width ?? null, box_height: x.box?.height ?? null, box_unit: x.box?.unit ?? null });
async function putTenders(put, tenders, bids) {
  await put(
    `insert into tenders (code, company_id, job_type_id, title_bn, title_en, repeat_key, quantity, unit_id, size_bn, size_en, paper_id, colour_id, proof_id, leaves, same_pages, cover_gsm, cover_bn, cover_en,
                          district_id, budget_min, budget_max, deadline, note_bn, note_en, status, awarded_at, source_url, calendar_kind, board_mm, board_bn, board_en, box_length, box_width, box_height, box_unit)
     select code, c.id, type, title_bn, title_en, item, qty, unit, size_bn, size_en, paper, colors, proof, leaves, same, gsm, cover_bn, cover_en,
            x.place, min, max, deadline, note_bn, note_en, x.status::tender_status, case when x.status = 'awarded' then deadline::timestamptz end, source, kind, mm, board_bn, board_en, box_length, box_width, box_height, box_unit
       from jsonb_to_recordset($1::jsonb) as x(n int, code text, buyer text, type text, title_bn text, title_en text, item text, qty int, unit text, size_bn text, size_en text, paper text, colors text, proof text,
            leaves int, same boolean, gsm smallint, cover_bn text, cover_en text, place text, min numeric, max numeric, deadline date, note_bn text, note_en text, status text, source text, kind text, mm numeric, board_bn text, board_en text, box_length numeric, box_width numeric, box_height numeric, box_unit text)
       join companies c on c.slug = x.buyer order by x.n`,
    tenders.map((x, n) => ({
      n, code: x.id, buyer: x.buyerId, type: x.type, title_bn: x.title.bn, title_en: x.title.en, item: x.item ?? null, qty: x.qty, unit: x.unit, size_bn: both(x.size).bn, size_en: both(x.size).en,
      paper: x.paper, colors: x.colors, proof: x.proof, leaves: x.leaves ?? null, same: !!x.same, gsm: x.cover?.gsm ?? null, cover_bn: x.cover?.name.bn ?? null, cover_en: x.cover?.name.en ?? null,
      place: x.place, min: x.min, max: x.max, deadline: x.deadline, note_bn: both(x.note).bn, note_en: both(x.note).en, status: x.status, source: x.source ?? null, ...boardOf(x), ...sidesOf(x),
    })));
  await put(`insert into tender_finishes select t.id, x.v, x.n from jsonb_to_recordset($1::jsonb) as x(tender text, v text, n smallint) join tenders t on t.code = x.tender`,
    tenders.flatMap((x) => x.finishes.map((v, n) => ({ tender: x.id, v, n }))));
  await putDetails(put, tenders);
  await put(
    `insert into bids (tender_id, press_id, paper, print, finish, delivery, days, similar_jobs, status)
     select t.id, p.id, x.paper, x.print, x.finish, x.delivery, x.days, x.similar, x.status::bid_status
       from jsonb_to_recordset($1::jsonb) as x(tender text, press text, paper numeric, print numeric, finish numeric, delivery numeric, days smallint, "similar" int, status text)
       join tenders t on t.code = x.tender join presses p on p.slug = x.press`, bids);
}

// অনলাইন দরের নমুনা পরে এসেছে, তাই আগে থেকে নমুনা ডেটা থাকা সাইটেও একবার বসে
export const addOnlineSample = (db) => db.tx(async (t) => {
  await t.query('select pg_advisory_xact_lock(7038)');
  const [go] = await t.query(`select 1 as x where exists (select 1 from companies where trade_licence = 'SAMPLE-C1') and not exists (select 1 from audit_log where action = 'sample.online')`);
  if (!go) return false;
  const put = putAll(t);
  await put(
    `insert into companies (slug, name_bn, name_en, about_bn, about_en, district_id, trade_licence, managed)
     select slug, name_bn, name_en, about_bn, about_en, place, 'SAMPLE', true from jsonb_to_recordset($1::jsonb) as x(slug text, name_bn text, name_en text, about_bn text, about_en text, place text)
     on conflict do nothing`,
    OUTSIDE.map((c) => ({ slug: c.id, name_bn: c.name.bn, name_en: c.name.en, about_bn: c.does.bn, about_en: c.does.en, place: c.place })));
  await putPresses(put, CROWD.map((p, n) => ({ ...p, licence: `SAMPLE-Q${n + 1}`, status: 'approved' })));
  await putTenders(put, onlineTenders(), onlineBids());
  await audit(t, null, 'sample.online', 'tender', 'all');
  return true;
});

// দর খোলার নমুনা: দর নেওয়া শেষ এমন দুটো কাজ, আর প্রেসের যাচাই করা কাগজ। এটাও একবারই বসে।
export const addFairSample = (db) => db.tx(async (t) => {
  await t.query('select pg_advisory_xact_lock(7038)');
  const [go] = await t.query(`select 1 as x where exists (select 1 from audit_log where action = 'sample.online') and not exists (select 1 from audit_log where action = 'sample.fair')`);
  if (!go) return false;
  const put = putAll(t);
  await t.query(`update tenders set deadline = bd_today() - 1 where code = 'PR-121' and status = 'open' and deadline >= bd_today() and source_url like 'https://example.com/#%'`);
  await putTenders(put, [closedTender()], closedBids());
  await put(
    `insert into press_papers (press_id, kind_id, detail, expires_on, status, decided_at)
     select p.id, x.kind, x.detail, x.expires, 'ok', now() from jsonb_to_recordset($1::jsonb) as x(id int, press text, kind text, detail text, expires date) join presses p on p.slug = x.press order by x.id`, samplePapers());
  await audit(t, null, 'sample.fair', 'tender', 'all');
  return true;
});

// ক্যালেন্ডারের পুরো বিবরণ: আগে বসানো নমুনা ক্যালেন্ডারে পাতা আর অংশ বসে, আর তিন ও বারো পাতার দুটো নতুন নমুনা আসে। একবারই চলে।
export const addCalendarSample = (db) => db.tx(async (t) => {
  await t.query('select pg_advisory_xact_lock(7038)');
  const [go] = await t.query(`select 1 as x where exists (select 1 from audit_log where action = 'sample.online') and not exists (select 1 from audit_log where action = 'sample.calendar')`);
  if (!go) return false;
  const put = putAll(t);
  const all = seed().tenders.filter((x) => x.kind);
  const old = await put(
    `update tenders t set calendar_kind = x.kind, leaves = x.leaves, board_mm = x.mm, board_bn = x.board_bn, board_en = x.board_en
       from jsonb_to_recordset($1::jsonb) as x(code text, kind text, leaves int, mm numeric, board_bn text, board_en text), companies c
      where t.code = x.code and c.id = t.company_id and c.trade_licence like 'SAMPLE%' and t.job_type_id = 'calendar' and t.calendar_kind is null returning t.code`,
    all.map((x) => ({ code: x.id, leaves: x.leaves, ...boardOf(x) })));
  const codes = old.map((x) => x.code);
  await t.query('delete from tender_materials m using tenders t where t.id = m.tender_id and t.code in (select jsonb_array_elements_text($1::jsonb))', [JSON.stringify(codes)]);
  await putDetails(put, all.filter((x) => codes.includes(x.id)));
  await putTenders(put, calendarTenders(), []);
  await audit(t, null, 'sample.calendar', 'tender', 'all');
  return true;
});

// প্রেসের স্ট্যান্ডার্ড: বাকি কাগজ, আগের ওয়ার্ক অর্ডার আর ব্যাংক অ্যাকাউন্ট। একবারই বসে।
export const addStandardSample = (db) => db.tx(async (t) => {
  await t.query('select pg_advisory_xact_lock(7038)');
  const [go] = await t.query(`select 1 as x where exists (select 1 from audit_log where action = 'sample.fair') and not exists (select 1 from audit_log where action = 'sample.standard')`);
  if (!go) return false;
  const put = putAll(t);
  await put(
    `insert into press_papers (press_id, kind_id, detail, status, decided_at)
     select p.id, x.kind, x.detail, 'ok', now() from jsonb_to_recordset($1::jsonb) as x(id int, press text, kind text, detail text) join presses p on p.slug = x.press and p.trade_licence like 'SAMPLE%' order by x.id`, sampleProofs());
  const mine = `join presses p on p.slug = x.press and p.trade_licence like 'SAMPLE%' join press_papers d on d.press_id = p.id and d.kind_id = x.kind and d.detail = x.detail`;
  const rows = [...sampleProofs(), ...samplePapers()];
  await put(
    `insert into press_works (paper_id, client, year, amount) select d.id, x.client, x.year, x.amount
       from jsonb_to_recordset($1::jsonb) as x(press text, kind text, detail text, client text, year smallint, amount numeric) ${mine}`,
    rows.filter((x) => x.work).map(({ press, kind, detail, work }) => ({ press, kind, detail, ...work })));
  await put(
    `insert into press_accounts (paper_id, holder, number) select d.id, x.holder, x.number
       from jsonb_to_recordset($1::jsonb) as x(press text, kind text, detail text, holder text, number text) ${mine}`,
    rows.filter((x) => x.account).map(({ press, kind, detail, account }) => ({ press, kind, detail, ...account })));
  await audit(t, null, 'sample.standard', 'press', 'all');
  return true;
});

// বক্স আর ব্যাগের তিন মাপ: আগে বসানো নমুনায় দৈর্ঘ্য, প্রস্থ আর উচ্চতা আলাদা হয়ে বসে। একবারই চলে।
export const addBoxSample = (db) => db.tx(async (t) => {
  await t.query('select pg_advisory_xact_lock(7038)');
  const [go] = await t.query(`select 1 as x where exists (select 1 from audit_log where action = 'sample.online') and not exists (select 1 from audit_log where action = 'sample.box')`);
  if (!go) return false;
  const put = putAll(t);
  const all = seed().tenders.filter((x) => x.box);
  const old = await put(
    `update tenders t set size_bn = x.size_bn, size_en = x.size_en, box_length = x.box_length, box_width = x.box_width, box_height = x.box_height, box_unit = x.box_unit
       from jsonb_to_recordset($1::jsonb) as x(code text, type text, title_en text, size_bn text, size_en text, box_length numeric, box_width numeric, box_height numeric, box_unit text), companies c
      where t.code = x.code and t.job_type_id = x.type and t.title_en = x.title_en and c.id = t.company_id and c.trade_licence like 'SAMPLE%' and t.box_unit is null returning t.code`,
    all.map((x) => ({ code: x.id, type: x.type, title_en: x.title.en, size_bn: x.size.bn, size_en: x.size.en, ...sidesOf(x) })));
  const codes = old.map((x) => x.code);
  await t.query('delete from tender_materials m using tenders t where t.id = m.tender_id and t.code in (select jsonb_array_elements_text($1::jsonb))', [JSON.stringify(codes)]);
  await putDetails(put, all.filter((x) => codes.includes(x.id)));
  await audit(t, null, 'sample.box', 'tender', 'all');
  return true;
});

export async function addLaterSamples(db) {
  const one = await addOnlineSample(db);
  const two = await addFairSample(db);
  const three = await addCalendarSample(db);
  const four = await addBoxSample(db);
  return (await addStandardSample(db)) || one || two || three || four;
}

export async function loadSample(db, password) {
  if (!(await isEmpty(db))) throw new Error('The database already has companies in it, so sample data was not added.');
  const s = seed({ online: false });
  const hash = await hashPassword(password);

  await db.tx(async (t) => {
    const put = putAll(t);

    await put(
      `insert into companies (slug, name_bn, name_en, about_bn, about_en, district_id, trade_licence, status, created_at)
       select slug, name_bn, name_en, about_bn, about_en, place, licence, status::org_status, now() + make_interval(secs => n)
         from jsonb_to_recordset($1::jsonb) as x(slug text, name_bn text, name_en text, about_bn text, about_en text, place text, licence text, status text, n int)`,
      COMPANIES.map((c, n) => ({ slug: c.id, name_bn: c.name.bn, name_en: c.name.en, about_bn: c.does.bn, about_en: c.does.en, place: c.place, licence: `SAMPLE-C${n + 1}`, status: c.id === 'sebaloy' ? 'pending' : 'approved', n })));

    // যাচাইয়ের অপেক্ষায় থাকা নতুন প্রেস
    const waiting = s.queue.filter((q) => q.name.en !== 'Sebaloy Hospital').map((q) => ({ id: `new-${q.id}`, name: q.name, place: q.place, licence: q.license.en, machine: { bn: '১ রঙের অফসেট', en: '1-colour offset' }, tier: 1, jobs: 0, status: 'pending' }));
    const presses = [...PRESSES.map((p, n) => ({ ...p, licence: `SAMPLE-P${n + 1}`, status: 'approved' })), ...waiting];
    await putPresses(put, presses);
    await put(`insert into press_machines select p.id, x.n, x.bn, x.en from jsonb_to_recordset($1::jsonb) as x(press text, n smallint, bn text, en text) join presses p on p.slug = x.press`,
      presses.flatMap((p) => (p.machines ?? [p.machine]).map((m, n) => ({ press: p.id, n, ...m }))));
    await put(`insert into press_job_types select p.id, x.v from jsonb_to_recordset($1::jsonb) as x(press text, v text) join presses p on p.slug = x.press`,
      presses.flatMap((p) => (p.types ?? []).map((v) => ({ press: p.id, v }))));
    await put(`insert into press_finishes select p.id, x.v from jsonb_to_recordset($1::jsonb) as x(press text, v text) join presses p on p.slug = x.press`,
      presses.flatMap((p) => (p.finishes ?? []).map((v) => ({ press: p.id, v }))));

    await t.query(
      `insert into users (role, company_id, press_id, email, password_hash)
       select 'buyer'::user_role, id, null::uuid, slug || '@example.com', $1 from companies
       union all select 'press', null, id, slug || '@example.com', $1 from presses
       union all select 'admin', null, null, 'admin@example.com', $1`, [hash]);
    await t.query(`insert into applications (kind, company_id) select 'company_signup', id from companies where status = 'pending'`);
    await t.query(`insert into applications (kind, press_id) select 'press_signup', id from presses where status = 'pending' order by slug`);

    await putTenders(put, s.tenders, s.bids);
    await put(
      `insert into questions (tender_id, press_id, body_bn, body_en, answer_bn, answer_en, answered_at)
       select t.id, p.id, x.q->>'bn', x.q->>'en', x.a->>'bn', x.a->>'en', now()
         from jsonb_to_recordset($1::jsonb) as x(tender text, name text, q jsonb, a jsonb) join tenders t on t.code = x.tender join presses p on p.name_en = x.name`,
      s.questions.map((x) => ({ tender: x.tender, name: x.by.en, q: x.q, a: x.a })));
  });
  await addLaterSamples(db);
  return { companies: COMPANIES.length, tenders: s.tenders.length, bids: s.bids.length };
}
