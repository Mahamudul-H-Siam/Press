// ওয়ার্ক অর্ডার, ব্যাংক অ্যাকাউন্ট আর নিজে নিজে হিসাব হওয়া স্ট্যান্ডার্ড
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { addStandardSample } from '../server/db/sample.js';
import { factsOf, standardOf, takaFrom } from '../src/lib/standard.js';
import { BID, JOB, inDays, start } from './helpers.js';

let s, admin, buyer, press;
const YEAR = new Date().getFullYear();
const FILE = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from('scan')]).toString('base64');
const NUMBER = '0000123456789';
const WORK = { kind: 'work', detail: '100000 boxes', work: { client: 'Test Foods', year: YEAR - 3, amount: 20000000 } };
const BANK = { kind: 'bank', detail: 'Test Bank, Motijheel', account: { holder: 'Nobanno', number: '0000-1234 56789' } };
const add = (body) => press('POST', '/press/papers', { file: FILE, ...body });
const check = (id, status = 'ok') => admin('POST', `/admin/papers/${id}/decision`, { status });
const mine = async () => (await press('GET', '/auth/me')).body.press;

before(async () => {
  s = await start();
  [admin, buyer, press] = await Promise.all(['admin', 'meghmala', 'nobanno'].map(s.as));
  await s.db.query(`delete from press_papers where press_id = (select id from presses where slug = 'nobanno')`);
});
after(() => s.stop());

test('the standard grows only from checked papers, and drops when one runs out', async () => {
  assert.equal(standardOf((await mine()).facts).grade, null);
  for (const d of [{ kind: 'trade', detail: 'T-1', expires: inDays(90) }, { kind: 'tin', detail: '১২৩৪ ৫৬৭৮ ৯০১২' }, { kind: 'bin', detail: '0012345670101' }]) {
    const res = await add(d);
    assert.equal(res.status, 201, JSON.stringify(res.body));
  }
  let list = (await press('GET', '/press/papers')).body;
  assert.deepEqual(list.map((d) => d.detail), ['001234567-0101', '123456789012', 'T-1']);
  assert.equal(standardOf((await mine()).facts).grade, null);
  for (const d of list) await check(d.id);
  assert.equal(standardOf((await mine()).facts).grade, 'C');

  for (const d of [WORK, BANK, { kind: 'vat', detail: 'V-1' }, { kind: 'bgpress', detail: 'G-1' }, { kind: 'fire', detail: 'F-1', expires: inDays(90) }]) assert.equal((await add(d)).status, 201);
  list = (await press('GET', '/press/papers')).body;
  const work = list.find((d) => d.kind === 'work');
  assert.deepEqual(work.work, WORK.work);
  for (const d of list.filter((x) => x.status === 'wait' && x !== work)) await check(d.id);
  let now = standardOf((await mine()).facts);
  assert.deepEqual([now.grade, now.fit, now.next.grade, now.next.papers, now.next.work], ['C', 0, 'B', [], 1000000]);
  await check(work.id);
  now = standardOf((await mine()).facts);
  assert.deepEqual([now.grade, now.big, now.fit, now.years, now.next], ['A', 20000000, 25000000, 3, null]);

  // সাইট আর ডাটাবেজ একই হিসাব করে
  list = (await press('GET', '/press/papers')).body;
  assert.deepEqual(factsOf(list), (await mine()).facts);
  await s.db.query(`update press_papers set expires_on = bd_today() - 1 where id = $1`, [list.find((d) => d.kind === 'fire').id]);
  assert.equal(standardOf((await mine()).facts).grade, 'C');
  assert.deepEqual(factsOf((await press('GET', '/press/papers')).body), (await mine()).facts);
});

test('a job older than five years proves experience, not size', async () => {
  const old = (await add({ ...WORK, work: { client: 'Old Client', year: YEAR - 9, amount: 90000000 } })).body[0];
  await check(old.id);
  const now = standardOf((await mine()).facts);
  assert.deepEqual([now.big, now.years], [20000000, 9]);
  assert.deepEqual(factsOf((await press('GET', '/press/papers')).body), (await mine()).facts);
});

test('only the press and the checking team ever get the full account number', async () => {
  const code = (await buyer('POST', '/tenders', JOB)).body.id;
  assert.equal((await press('PUT', `/tenders/${code}/bid`, BID)).status, 200);
  await s.db.query('update tenders set deadline = bd_today() - 1 where code = $1', [code]);

  const own = (await press('GET', '/press/papers')).body.find((d) => d.kind === 'bank');
  assert.deepEqual(own.account, { holder: 'Nobanno', last: '6789', number: NUMBER });
  assert.equal((await admin('GET', '/admin/papers')).body.find((d) => d.id === own.id).account.number, NUMBER);

  const seen = (await buyer('GET', '/presses/nobanno')).body;
  const bank = seen.papers.find((d) => d.kind === 'bank');
  assert.deepEqual([bank.account, bank.file, bank.status], [{ holder: 'Nobanno', last: '6789' }, false, 'ok']);
  assert.equal(seen.papers.find((d) => d.kind === 'work').file, true);
  assert.equal((await buyer('GET', `/papers/${own.id}/file`)).status, 404);
  const { bids } = (await buyer('GET', `/tenders/${code}`)).body;
  assert.equal(bids[0].by.facts.big, 20000000);
  for (const body of [seen, bids]) assert.ok(!JSON.stringify(body).includes(NUMBER));

  await press('DELETE', `/press/papers/${own.id}`);
  const log = await s.db.query('select * from audit_log');
  assert.ok(!JSON.stringify(log, (k, v) => (typeof v === 'bigint' ? String(v) : v)).includes(NUMBER));
  assert.equal((await s.db.query('select count(*)::int as n from press_accounts where number = $1', [NUMBER]))[0].n, 0);
});

test('bad numbers and unfinished work orders are refused', async () => {
  const error = async (body) => (await add(body)).body.error;
  assert.equal(await error({ kind: 'tin', detail: '12345' }), 'bad_tin');
  assert.equal(await error({ kind: 'bin', detail: '123456789012' }), 'bad_bin');
  assert.equal(await error({ kind: 'trade', detail: 'T-2' }), 'need_expiry');
  assert.equal(await error({ kind: 'work', detail: 'x' }), 'bad_work');
  for (const w of [{ year: YEAR + 1 }, { amount: 2 }, { amount: -5 }, { client: ' ' }]) assert.equal(await error({ ...WORK, work: { ...WORK.work, ...w } }), 'bad_work');
  assert.equal(await error({ ...BANK, account: { holder: 'x', number: '123' } }), 'bad_account');
  assert.equal(await error({ kind: 'bank', detail: 'x' }), 'bad_account');
  assert.equal((await press('PATCH', '/press', { since: YEAR + 1 })).body.error, 'bad_year');
  assert.equal((await press('PATCH', '/press', { since: 2011 })).body.press.since, 2011);
});

test('amounts can be typed the way people say them', () => {
  for (const [text, taka] of [['২ কোটি ৫০ লাখ', 25000000], ['2.5 crore', 25000000], ['2,00,00,000', 20000000], ['৫০ হাজার', 50000], ['৳ 750000', 750000], ['', 0]]) assert.equal(takaFrom(text), taka, text);
});

test('the standard sample is added once, with every work order filled in', async () => {
  assert.equal(await addStandardSample(s.db), false);
  const [x] = await s.db.query(`select count(*)::int as n, count(w.paper_id)::int as done from press_papers d left join press_works w on w.paper_id = d.id where d.kind_id = 'work'`);
  assert.ok(x.n > 30 && x.n === x.done);
});
