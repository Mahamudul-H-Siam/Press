// অন্য কোম্পানির টেন্ডারে অনলাইনে দর, তারপর সেরা কয়েকজনকে অফিসে ডাকা
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { addLaterSamples } from '../server/db/sample.js';
import { webLink } from '../src/lib/link.js';
import { BID, JOB, inDays, start } from './helpers.js';

let s, admin, buyer, press, small, guest;
before(async () => {
  s = await start();
  [admin, buyer, press, small] = await Promise.all(['admin', 'meghmala', 'tinronga', 'nobanno'].map(s.as));
  guest = s.browser();
});
after(() => s.stop());
// দর নেওয়ার শেষ দিন পার করে দেয়
const shut = (id) => s.db.query('update tenders set deadline = bd_today() - 1 where code = $1', [id]);
const { min: _a, max: _b, ...OPEN_BUDGET } = JOB;
const OUT = { ...OPEN_BUDGET, company: 'Test Group', source: 'example.org/tenders/7' };
const CALL = { on: inDays(7), place: '12 Test Road, Dhaka', papers: 'Trade licence' };

test('an admin adds an outside tender, presses bid, the top ones are called, one wins', async () => {
  const made = await admin('POST', '/tenders', OUT);
  assert.equal(made.status, 201);
  const at = `/tenders/${made.body.id}`;
  const { tender } = (await guest('GET', at)).body;
  assert.deepEqual([tender.source, tender.noBudget, tender.verified, tender.tier, tender.buyer.en], ['https://example.org/tenders/7', true, false, 1, 'Test Group']);

  assert.equal((await press('PUT', `${at}/bid`, BID)).status, 200);
  assert.equal((await small('PUT', `${at}/bid`, { ...BID, paper: 3 })).status, 200);
  assert.equal((await admin('PUT', `${at}/top`, { count: 1 })).body.error, 'sealed');
  await shut(made.body.id);
  assert.equal((await admin('PUT', `${at}/final`, CALL)).body.error, 'none_picked');
  const top = (await admin('PUT', `${at}/top`, { count: 1 })).body;
  assert.deepEqual(top.bids.filter((b) => b.status === 'short').map((b) => b.press), ['nobanno']);
  assert.equal((await admin('PUT', `${at}/final`, { ...CALL, on: inDays(-1) })).body.error, 'bad_final_day');
  assert.deepEqual((await admin('PUT', `${at}/final`, CALL)).body.tender.final, CALL);

  // দিন আর ঠিকানা শুধু বাছাই হওয়া প্রেস দেখে
  assert.deepEqual((await small('GET', at)).body.tender.final, CALL);
  for (const go of [press, guest, buyer]) {
    const t = (await go('GET', at)).body.tender;
    assert.deepEqual([t.called, t.final], [true, null]);
  }
  // ডাকার পর নতুন দর, প্রশ্ন বা বাছাই বদল বন্ধ, আর খোলা কাজের তালিকাতেও থাকে না
  assert.equal((await press('PUT', `${at}/bid`, BID)).body.error, 'closed');
  assert.equal((await press('POST', `${at}/questions`, { text: 'late' })).body.error, 'closed');
  assert.equal((await admin('PUT', `${at}/top`, { count: 2 })).body.error, 'closed');
  assert.ok(!(await guest('GET', '/tenders?limit=200')).body.tenders.some((t) => t.id === made.body.id));
  assert.equal((await admin('PUT', `${at}/final`, { ...CALL, place: 'New place' })).body.tender.final.place, 'New place');

  assert.equal((await admin('POST', `${at}/award`, { press: 'tinronga' })).body.error, 'not_picked');
  assert.equal((await admin('POST', `${at}/award`, { press: 'nobanno' })).body.tender.status, 'awarded');
});

test('the same outside company is not made twice', async () => {
  const a = (await admin('POST', '/tenders', { ...OUT, title: 'One', company: 'Same Co' })).body.id;
  const b = (await admin('POST', '/tenders', { ...OUT, title: 'Two', company: 'same co' })).body.id;
  const ids = await Promise.all([a, b].map(async (x) => (await guest('GET', `/tenders/${x}`)).body.tender.buyerId));
  assert.equal(ids[0], ids[1]);
  const work = (await admin('GET', '/me/work')).body;
  assert.ok(work.tenders.length > 5 && work.tenders.every((t) => t.source));
  assert.ok(work.bids.every((x) => work.tenders.some((t) => t.id === x.tender)));
});

test('a company runs its own tenders, an admin only the outside ones', async () => {
  assert.equal((await buyer('PUT', '/tenders/PR-101/top', { count: 7 })).body.error, 'sealed');
  await shut('PR-101');
  for (const [go, code] of [[guest, 401], [press, 403], [admin, 404], [await s.as('niramoy'), 404]]) {
    assert.equal((await go('PUT', '/tenders/PR-101/top', { count: 5 })).status, code);
    assert.equal((await go('PUT', '/tenders/PR-101/final', CALL)).status, code);
  }
  assert.equal((await buyer('PUT', '/tenders/PR-121/top', { count: 5 })).status, 404);
  const { bids } = (await buyer('PUT', '/tenders/PR-101/top', { count: 7 })).body;
  const unit = (b) => b.paper + b.print + b.finish + b.delivery;
  const short = bids.filter((b) => b.status === 'short').map(unit);
  assert.equal(short.length, 7);
  assert.ok(Math.max(...short) <= Math.min(...bids.filter((b) => b.status !== 'short').map(unit)) + 1e-9);
});

test('bad outside tenders are refused', async () => {
  const bad = async (go, extra) => (await go('POST', '/tenders', { ...OUT, ...extra })).body.error;
  for (const source of ['javascript:alert(1)', 'data:text/html,x', 'ftp://example.org/a', 'https://a:b@example.org', 'not a link', 'localhost']) assert.equal(await bad(admin, { source }), 'bad_link', source);
  assert.equal(await bad(admin, { company: ' ' }), 'invalid');
  assert.equal(await bad(admin, { min: 5 }), 'bad_budget');
  assert.equal(await bad(buyer, {}), 'invalid');
  assert.equal((await buyer('POST', '/tenders', OPEN_BUDGET)).body.error, 'bad_budget');
  assert.equal(webLink('example.org:8080/a'), 'https://example.org:8080/a');
});

test('the later samples are added once', async () => assert.equal(await addLaterSamples(s.db), false));
