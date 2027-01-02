// টেন্ডার দেওয়া থেকে কাজ দেওয়া পর্যন্ত, আর মাঝখানে যা যা আটকানোর কথা
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { materialsOf } from '../src/lib/materials.js';
import { tierFor } from '../src/data/tiers.js';
import { migrate } from '../server/db/migrate.js';
import { addLaterSamples } from '../server/db/sample.js';
import { BID, JOB, inDays, start } from './helpers.js';

let s, buyer, other, press, small, guest;
before(async () => {
  s = await start();
  [buyer, other, press, small] = await Promise.all(['meghmala', 'niramoy', 'tinronga', 'nobanno'].map(s.as));
  guest = s.browser();
});
after(() => s.stop());
const post = async (extra) => (await buyer('POST', '/tenders', { ...JOB, ...extra })).body.id;

test('post, bid, ask, answer, shortlist, award', async () => {
  const made = await buyer('POST', '/tenders', JOB);
  assert.equal(made.status, 201);
  const at = `/tenders/${made.body.id}`;
  const { tender } = (await guest('GET', at)).body;
  assert.equal(tender.title.en, JOB.title);
  assert.deepEqual(tender.finishes, JOB.finishes);
  assert.deepEqual(tender.materials.map((m) => [m.key, m.amount]), materialsOf(JOB).map((m) => [m.key, m.amount]));

  assert.equal((await press('PUT', `${at}/bid`, BID)).status, 200);
  const again = await press('PUT', `${at}/bid`, { ...BID, paper: 3.5 });
  assert.equal(again.body.bids.length, 1);
  assert.equal(again.body.bids[0].paper, 3.5);
  assert.equal((await small('PUT', `${at}/bid`, BID)).status, 200);

  const asked = await press('POST', `${at}/questions`, { text: 'Who makes the die?' });
  const q = asked.body.questions[0];
  assert.equal((await other('PUT', `/questions/${q.id}/answer`, { text: 'me' })).status, 404);
  assert.equal((await buyer('PUT', `/questions/${q.id}/answer`, { text: 'You do' })).body.questions[0].a.en, 'You do');

  await s.db.query('update tenders set deadline = bd_today() - 1 where code = $1', [made.body.id]);
  const short = await buyer('PUT', `${at}/shortlist`, { press: 'tinronga', on: true });
  assert.equal(short.body.bids.find((b) => b.press === 'tinronga').status, 'short');

  assert.equal((await other('POST', `${at}/award`, { press: 'tinronga' })).status, 404);
  assert.equal((await press('POST', `${at}/award`, { press: 'tinronga' })).status, 403);
  // একসাথে দুজনকে দেওয়ার চেষ্টা: একটাই টেকে
  const two = await Promise.all(['tinronga', 'nobanno'].map((p) => buyer('POST', `${at}/award`, { press: p })));
  assert.deepEqual(two.map((r) => r.status).sort(), [200, 409]);
  const { bids, tender: done } = (await buyer('GET', at)).body;
  assert.equal(done.status, 'awarded');
  assert.deepEqual(bids.map((b) => b.status).sort(), ['lost', 'won']);
  assert.equal((await press('PUT', `${at}/bid`, BID)).body.error, 'closed');
  assert.equal((await press('POST', `${at}/questions`, { text: 'late' })).body.error, 'closed');

  const log = await s.db.query('select action from audit_log where entity_id = $1 order by id', [made.body.id]);
  assert.deepEqual(log.map((x) => x.action), ['tender.create', 'bid.save', 'bid.save', 'bid.save', 'question.ask', 'bid.shortlist', 'tender.award']);
});

test('press level limits which jobs it can bid on', async () => {
  const mid = await post({ max: 1000001 });
  assert.equal((await small('PUT', `/tenders/${mid}/bid`, BID)).body.error, 'level_too_low');
  assert.equal((await press('PUT', `/tenders/${mid}/bid`, BID)).status, 200);
});

test('only an approved press can bid, and only before the last day passes', async () => {
  const id = await post();
  const waiting = await s.as('new-1');
  assert.equal((await waiting('PUT', `/tenders/${id}/bid`, BID)).body.error, 'not_checked');
  assert.equal((await buyer('PUT', `/tenders/${id}/bid`, BID)).status, 403);
  assert.equal((await guest('PUT', `/tenders/${id}/bid`, BID)).status, 401);
  await s.db.query('update tenders set deadline = bd_today() where code = $1', [id]);
  assert.equal((await press('PUT', `/tenders/${id}/bid`, BID)).status, 200);
  await s.db.query('update tenders set deadline = bd_today() - 1 where code = $1', [id]);
  assert.equal((await press('PUT', `/tenders/${id}/bid`, BID)).body.error, 'closed');
});

test('bad input is refused with a reason', async () => {
  const bad = async (extra) => { const r = await buyer('POST', '/tenders', { ...JOB, ...extra }); return [r.status, r.body.error]; };
  assert.deepEqual(await bad({ max: 5 }), [400, 'bad_budget']);
  assert.deepEqual(await bad({ deadline: inDays(0) }), [400, 'bad_deadline']);
  assert.deepEqual(await bad({ deadline: '2027-02-31' }), [400, 'invalid']);
  assert.deepEqual(await bad({ paper: 'gold' }), [400, 'invalid']);
  assert.deepEqual(await bad({ qty: 0 }), [400, 'invalid']);
  assert.deepEqual(await bad({ title: '   ' }), [400, 'invalid']);
  assert.deepEqual(await bad({ type: 'label', box: undefined, size: '99999999999999999999999 x 99999999999999999999999 ft' }), [400, 'bad_size']);
  assert.deepEqual((await press('PUT', '/tenders/PR-105/bid', { ...BID, paper: 0 })).body.error, 'bad_price');
  assert.equal((await guest('GET', '/tenders/PR-0')).status, 404);
  assert.equal((await guest('GET', "/tenders/x'or'1")).status, 400);
});

test('the database itself keeps the rules', async () => {
  const winner = `update bids set status = 'won' where tender_id = (select id from tenders where code = 'PR-101')`;
  await assert.rejects(s.db.query(winner), /bids_one_winner/);
  await assert.rejects(s.db.query(`update users set press_id = null where role = 'press'`), /users_one_side/);
  for (const v of [1, 1000000, 1000001, 5000000, 5000001]) {
    const [r] = await s.db.query('select tier_for($1::numeric) as t', [v]);
    assert.equal(r.t, tierFor(v));
  }
});

test('migrations run once', async () => assert.deepEqual(await migrate(s.db), []));

const PARTS = [{ part: 'page', sheets: 6, paper: 'art150', colors: '4/0' }, { part: 'top', sheets: 1, paper: 'art130', colors: '1/0' }];
const CALENDAR = { ...JOB, type: 'calendar', title: 'Desk calendars', box: undefined, size: '9 x 6.5 inch', finishes: ['wireo'], kind: 'desk', parts: PARTS, board: { mm: 2, size: '9 x 16 inch' } };

test('a calendar tender says how many sheets it has and what each part is made of', async () => {
  const made = await buyer('POST', '/tenders', CALENDAR);
  assert.equal(made.status, 201);
  const { tender } = (await guest('GET', `/tenders/${made.body.id}`)).body;
  assert.equal(tender.kind, 'desk');
  assert.deepEqual(tender.parts, [PARTS[1], PARTS[0]]);
  assert.deepEqual(tender.board, { mm: 2, size: { bn: '9 x 16 inch', en: '9 x 16 inch' } });
  // মোট পাতা, মূল কাগজ আর রঙ অংশ থেকেই বসে, ফর্মে যা-ই আসুক
  assert.deepEqual([tender.leaves, tender.paper, tender.colors], [7, 'art150', '4/0']);
  const key = (k) => tender.materials.find((m) => m.key === k);
  assert.ok(key('paper-art150').amount > 5 * key('top-art130').amount);
  assert.ok(key('board-2').amount > 0);
});

test('a calendar tender without its details is refused', async () => {
  const error = async (extra) => (await buyer('POST', '/tenders', { ...CALENDAR, ...extra })).body.error;
  assert.equal(await error({ kind: undefined }), 'calendar_details');
  assert.equal(await error({ parts: undefined }), 'calendar_details');
  assert.equal(await error({ parts: [PARTS[1]] }), 'calendar_details');
  assert.equal(await error({ parts: [PARTS[0], PARTS[0]] }), 'calendar_details');
  assert.equal(await error({ board: { mm: 2, size: 'big' } }), 'bad_board');
  assert.equal(await error({ type: 'leaflet' }), 'invalid');
  assert.equal((await buyer('POST', '/tenders', { ...CALENDAR, kind: 'diary', parts: undefined, board: undefined, leaves: 180 })).status, 201);
});

test('sample calendars from before get their sheets once', async () => {
  await s.db.query(`delete from tender_parts`);
  await s.db.query(`update tenders set calendar_kind = null, board_mm = null, board_bn = null, board_en = null where job_type_id = 'calendar'`);
  await s.db.query(`delete from tenders where code in ('PR-127', 'PR-128')`);
  await s.db.query(`delete from audit_log where action = 'sample.calendar'`);
  assert.equal(await addLaterSamples(s.db), true);
  assert.equal(await addLaterSamples(s.db), false);
  const [{ n }] = await s.db.query(`select count(*)::int as n from tenders t where job_type_id = 'calendar' and code < 'PR-5' and not exists (select 1 from tender_parts p where p.tender_id = t.id and p.part = 'page')`);
  assert.equal(n, 0);
  const { tender } = (await guest('GET', '/tenders/PR-107')).body;
  assert.deepEqual(tender.parts.map((x) => [x.part, x.sheets]), [['top', 1], ['page', 6]]);
  assert.ok(tender.materials.some((m) => m.key === 'top-card250'));
});

test('a box tender names its length, width and height', async () => {
  const box = { length: 9, width: 5.255, height: 4, unit: 'inch' };
  const id = await post({ box });
  const { tender } = (await guest('GET', `/tenders/${id}`)).body;
  assert.deepEqual(tender.box, { length: 9, width: 5.26, height: 4, unit: 'inch' });
  assert.deepEqual(tender.size, { bn: '৯ × ৫.২৬ × ৪ ইঞ্চি', en: '9 × 5.26 × 4 inch' });
  const bag = await post({ type: 'bag', box });
  assert.equal((await guest('GET', `/tenders/${bag}`)).body.tender.box.height, 4);
});

test('a box tender without all three sides is refused', async () => {
  const error = async (extra) => (await buyer('POST', '/tenders', { ...JOB, ...extra })).body.error;
  assert.equal(await error({ box: undefined, size: '9 x 5 x 4 inch' }), 'box_sides');
  assert.equal(await error({ box: { length: 9, width: 5, unit: 'inch' } }), 'invalid');
  assert.equal(await error({ box: { ...JOB.box, height: 0 } }), 'invalid');
  assert.equal(await error({ box: { ...JOB.box, unit: 'ft' } }), 'invalid');
  assert.equal(await error({ type: 'leaflet', size: 'A4' }), 'invalid');
  assert.equal(await error({ type: 'leaflet', box: undefined }), 'invalid');
  await assert.rejects(s.db.query(`update tenders set box_height = null where code = 'PR-101'`), /tenders_box_whole/);
});

test('the same box needs the same paper whichever way up it is measured', () => {
  const sheets = (length, width, height) => materialsOf({ ...JOB, box: { length, width, height, unit: 'cm' } })[0].amount;
  assert.equal(sheets(18, 12, 5), sheets(18, 5, 12));
  assert.equal(sheets(18, 12, 5), sheets(5, 18, 12));
});

test('sample boxes from before get their three sides once', async () => {
  const mine = await post();
  await s.db.query(`update tenders set size_bn = 'x', size_en = 'x', box_length = null, box_width = null, box_height = null, box_unit = null where box_unit is not null`);
  await s.db.query(`delete from audit_log where action = 'sample.box'`);
  assert.equal(await addLaterSamples(s.db), true);
  assert.equal(await addLaterSamples(s.db), false);
  const left = await s.db.query(`select code from tenders where job_type_id in ('carton', 'bag') and box_unit is null and title_en not like 'Test%'`);
  assert.deepEqual(left, []);
  const { tender } = (await guest('GET', '/tenders/PR-109')).body;
  assert.deepEqual(tender.box, { length: 12, width: 4, height: 16, unit: 'inch' });
  assert.ok(tender.materials.length > 0);
  // কোম্পানির নিজের দেওয়া টেন্ডারে আন্দাজে কিছু বসে না
  assert.equal((await guest('GET', `/tenders/${mine}`)).body.tender.box, null);
});
