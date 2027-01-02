// সবচেয়ে জরুরি নিয়ম: রেট যার দেখার কথা না, তার কাছে সার্ভার সেটা পাঠায়ই না।
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { start } from './helpers.js';

let s;
before(async () => { s = await start(); });
after(() => s.stop());

const MONEY = ['paper', 'print', 'finish', 'delivery'];
const noBudget = (list) => assert.ok(list.every((t) => t.min === null && t.max === null));

test('a visitor gets every open job but no budget and no bid', async () => {
  const go = s.browser();
  const { body } = await go('GET', '/tenders?limit=200');
  assert.ok(body.tenders.length > 20);
  noBudget(body.tenders);
  for (const code of ['PR-101', 'PR-204']) {
    const { body: one } = await go('GET', `/tenders/${code}`);
    noBudget([one.tender]);
    assert.deepEqual(one.bids, []);
    assert.equal(one.tender.bidCount > 0, code === 'PR-204'); // দর চলার সময় কয়টা দর এসেছে সেটাও গোপন
    assert.ok(one.tender.materials.length > 0);
  }
  for (const path of ['/me/work', '/admin/applications']) assert.ok([401, 403].includes((await go('GET', path)).status));
});

test('a company sees its own rates and nobody else’s', async () => {
  const go = await s.as('meghmala');
  const own = (await go('GET', '/tenders?company=meghmala&limit=200')).body.tenders;
  assert.ok(own.length > 30 && own.every((t) => t.max > 0));
  noBudget((await go('GET', '/tenders?company=niramoy&limit=200')).body.tenders);
  const other = (await go('GET', '/tenders/PR-102')).body;
  noBudget([other.tender]);
  assert.deepEqual(other.bids, []);
  const work = (await go('GET', '/me/work')).body;
  const codes = new Set(work.tenders.map((t) => t.id));
  assert.ok(work.tenders.every((t) => t.buyerId === 'meghmala'));
  assert.ok(work.bids.length > 50 && work.bids.every((b) => codes.has(b.tender)));
});

test('a press sees open budgets, its own bids, and no other press’s price', async () => {
  const go = await s.as('dhansiri');
  const open = (await go('GET', '/tenders?limit=200')).body.tenders;
  assert.ok(open.every((t) => t.max > 0 || t.noBudget));
  const { bids, tender } = (await go('GET', '/tenders/PR-101')).body;
  assert.equal(tender.bidCount, null);
  assert.deepEqual(bids.map((b) => b.press), ['dhansiri']);
  const work = (await go('GET', '/me/work')).body;
  assert.ok(work.bids.every((b) => b.press === 'dhansiri'));
  // শেষ হওয়া কাজ, যেখানে সে দর দেয়নি
  const [row] = await s.db.query(`select code from tenders t where status = 'awarded' and not exists (select 1 from bids b join presses p on p.id = b.press_id where b.tender_id = t.id and p.slug = 'dhansiri') limit 1`);
  noBudget([(await go('GET', `/tenders/${row.code}`)).body.tender]);
});

test('a press still waiting for its check sees no budget', async () => {
  const go = await s.as('new-1');
  noBudget((await go('GET', '/tenders?limit=200')).body.tenders);
});

test('the admin sees everything once bidding has ended', async () => {
  const go = await s.as('admin');
  const sealed = (await go('GET', '/tenders/PR-101')).body;
  assert.deepEqual([sealed.tender.bidCount, sealed.bids], [30, []]);
  const { bids, tender } = (await go('GET', '/tenders/PR-126')).body;
  assert.ok(tender.max > 0 && bids.length === 30 && MONEY.every((k) => bids[0][k] > 0));
});

test('pages join up without gaps or repeats', async () => {
  const go = s.browser();
  for (const q of ['', '&company=alokdhara']) {
    const all = (await go('GET', `/tenders?limit=200${q}`)).body.tenders.map((t) => t.id);
    const got = [];
    let next = '';
    do {
      const { body } = await go('GET', `/tenders?limit=7${q}${next && `&cursor=${next}`}`);
      got.push(...body.tenders.map((t) => t.id));
      next = body.next;
    } while (next);
    assert.deepEqual(got, all);
    assert.equal(new Set(got).size, got.length);
  }
});
