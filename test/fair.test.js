// গোপন দর, রসিদ, নাম ছাড়া প্রশ্ন আর যাচাই করা প্রোফাইল
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { BID, JOB, inDays, start } from './helpers.js';

let s, admin, buyer, other, press, small, guest;
before(async () => {
  s = await start();
  [admin, buyer, other, press, small] = await Promise.all(['admin', 'meghmala', 'niramoy', 'tinronga', 'nobanno'].map(s.as));
  guest = s.browser();
});
after(() => s.stop());
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from('rest of the picture')]).toString('base64');
const PAPER = { kind: 'fire', detail: 'F-77', expires: inDays(90), file: PNG };

test('until bidding ends only the press itself sees its bid, and nobody else sees how many', async () => {
  const id = (await buyer('POST', '/tenders', JOB)).body.id;
  const at = `/tenders/${id}`;
  const mine = (await press('PUT', `${at}/bid`, BID)).body.bids;
  assert.equal(mine.length, 1);
  assert.match(mine[0].receipt, /^[0-9A-F]{8}$/);
  const again = (await press('PUT', `${at}/bid`, { ...BID, paper: 3 })).body.bids[0];
  assert.notEqual(again.receipt, mine[0].receipt);
  for (const go of [buyer, admin]) {
    const { bids, tender } = (await go('GET', at)).body;
    assert.deepEqual([bids, tender.bidCount], [[], 1]);
  }
  assert.ok(!(await buyer('GET', '/me/work')).body.bids.some((b) => b.tender === id));
  for (const go of [guest, small, press, other]) assert.equal((await go('GET', at)).body.tender.bidCount, null);
  for (const [how, path, body] of [['PUT', 'shortlist', { press: 'tinronga', on: true }], ['PUT', 'top', { count: 5 }], ['PUT', 'final', { on: inDays(3), place: 'x', papers: 'y' }], ['POST', 'award', { press: 'tinronga' }]]) {
    assert.equal((await buyer(how, `${at}/${path}`, body)).body.error, 'sealed', path);
  }
  await s.db.query('update tenders set deadline = bd_today() - 1 where code = $1', [id]);
  const { bids } = (await buyer('GET', at)).body;
  assert.deepEqual([bids.length, bids[0].receipt, bids[0].paper], [1, again.receipt, 3]);
  assert.deepEqual((await other('GET', at)).body.bids, []);
  assert.deepEqual((await small('GET', at)).body.bids, []);
});

test('a question never says who asked it', async () => {
  const id = (await buyer('POST', '/tenders', JOB)).body.id;
  const own = (await press('POST', `/tenders/${id}/questions`, { text: 'Which ink?' })).body.questions[0];
  assert.equal(own.mine, true);
  for (const go of [guest, small, buyer, admin]) {
    const body = (await go('GET', `/tenders/${id}`)).body.questions[0];
    assert.equal(body.mine, false);
    assert.ok(!JSON.stringify(body).includes('Tinronga'));
  }
});

test('a press gives a paper once, the team checks it, and only companies it bid to can open the file', async () => {
  const [d] = (await press('POST', '/press/papers', PAPER)).body;
  assert.deepEqual([d.kind, d.status, d.file, d.expires], ['fire', 'wait', true, PAPER.expires]);
  const file = `/papers/${d.id}/file`;
  const open = async (go) => s.app.inject({ method: 'GET', url: `/api${file}`, headers: { cookie: go } });
  const cookie = async (who) => (await s.browser()('POST', '/auth/login', { who: `${who}@example.com`, password: 'sample-for-tests' })).cookie.value;
  const as = Object.fromEntries(await Promise.all(['admin', 'meghmala', 'niramoy', 'tinronga', 'nobanno'].map(async (w) => [w, `press_session=${await cookie(w)}`])));
  // নমুনার পুরোনো দর মুছে শুরু, যাতে এই একটা কাজ দিয়েই নিয়মটা দেখা যায়
  await s.db.query(`delete from bids where press_id = (select id from presses where slug = 'tinronga')`);
  const id = (await buyer('POST', '/tenders', JOB)).body.id;
  await press('PUT', `/tenders/${id}/bid`, BID);

  const papers = async (go) => (await go('GET', '/presses/tinronga')).body.papers;
  assert.ok(!(await papers(buyer)).some((x) => x.id === d.id));
  assert.equal((await press('POST', `/admin/papers/${d.id}/decision`, { status: 'ok' })).status, 403);
  assert.equal((await admin('GET', '/admin/papers')).body[0].id, d.id);
  assert.equal((await open(as.meghmala)).statusCode, 404);
  assert.equal((await admin('POST', `/admin/papers/${d.id}/decision`, { status: 'ok' })).status, 200);
  assert.equal((await admin('POST', `/admin/papers/${d.id}/decision`, { status: 'no' })).body.error, 'already_decided');

  // দর খোলার আগে কোম্পানি কাগজ আছে জানে, ফাইল খুলতে পারে না
  assert.equal((await papers(buyer)).find((x) => x.id === d.id).file, false);
  assert.equal((await open(as.meghmala)).statusCode, 404);
  await s.db.query('update tenders set deadline = bd_today() - 1 where code = $1', [id]);
  assert.equal((await papers(buyer)).find((x) => x.id === d.id).file, true);
  const got = await open(as.meghmala);
  assert.deepEqual([got.statusCode, got.headers['content-type'], got.rawPayload.toString('base64')], [200, 'image/png', PNG]);
  assert.deepEqual(await Promise.all(['admin', 'tinronga', 'niramoy', 'nobanno'].map(async (w) => (await open(as[w])).statusCode)), [200, 200, 404, 404]);
  assert.equal((await s.app.inject({ method: 'GET', url: `/api${file}` })).statusCode, 401);

  assert.equal((await small('DELETE', `/press/papers/${d.id}`)).status, 404);
  assert.ok(!(await press('DELETE', `/press/papers/${d.id}`)).body.some((x) => x.id === d.id));
});

test('bad papers are refused', async () => {
  const bad = async (extra) => (await press('POST', '/press/papers', { ...PAPER, ...extra })).body.error;
  assert.equal(await bad({ file: Buffer.from('<html><script>').toString('base64') }), 'bad_file');
  assert.equal(await bad({ expires: inDays(-1) }), 'paper_expired');
  assert.equal(await bad({ kind: 'magic' }), 'invalid');
  assert.equal(await bad({ detail: ' ' }), 'invalid');
  assert.equal(await bad({ file: Buffer.concat([Buffer.from('%PDF-'), Buffer.alloc(3 * 1024 * 1024)]).toString('base64') }), 'big_file');
  assert.equal((await buyer('POST', '/press/papers', PAPER)).status, 403);
});

test('a profile shows jobs won here without their rates, and other presses cannot read it', async () => {
  const p = (await buyer('GET', '/presses/harf')).body;
  assert.ok(p.won > 0 && p.works.length > 0 && p.papers.length > 0);
  assert.deepEqual(Object.keys(p.works[0]).sort(), ['buyer', 'id', 'on', 'qty', 'title', 'unit']);
  assert.equal((await small('GET', '/presses/harf')).status, 404);
  assert.equal((await guest('GET', '/presses/harf')).status, 401);
});
