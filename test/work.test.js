// টেন্ডার দেওয়া থেকে কাজ দেওয়া পর্যন্ত, আর মাঝখানে যা যা আটকানোর কথা
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { materialsOf } from '../src/lib/materials.js';
import { tierFor } from '../src/data/tiers.js';
import { migrate } from '../server/db/migrate.js';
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
  assert.deepEqual(await bad({ size: '99999999999999999999999 x 99999999999999999999999 ft' }), [400, 'bad_size']);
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
