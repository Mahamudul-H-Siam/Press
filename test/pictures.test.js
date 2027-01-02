// টেন্ডারের ছবি: 5K না হলে নেওয়া হয় না, আর আসল ফাইল হুবহু থাকে
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readdir } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import sharp from 'sharp';
import { openFiles } from '../server/files.js';
import { BID, JOB, start } from './helpers.js';

const blank = (width, height) => sharp({ create: { width, height, channels: 3, background: '#e4007c' } });
let s, admin, buyer, other, press, guest, big;
before(async () => {
  s = await start();
  [admin, buyer, other, press] = await Promise.all(['admin', 'meghmala', 'niramoy', 'tinronga'].map(s.as));
  guest = s.browser();
  big = await blank(5120, 2880).jpeg().toBuffer();
});
after(() => s.stop());

const tender = async () => (await buyer('POST', '/tenders', JOB)).body.id;
const send = (go, id, file, { type = 'image/jpeg', name = 'January.jpg' } = {}) => go('POST', `/tenders/${id}/pictures?name=${encodeURIComponent(name)}`, file, { 'content-type': type });
// browser() JSON পড়ে, তাই ছবি আনতে কুকিসহ সরাসরি
const fetchAs = async (who, url) => {
  const cookie = who && (await s.browser()('POST', '/auth/login', { who: `${who}@example.com`, password: 'sample-for-tests' })).cookie.value;
  return s.app.inject({ method: 'GET', url: `/api${url}`, headers: cookie ? { cookie: `press_session=${cookie}` } : {} });
};

test('a 5K picture is kept exactly as given, with a small copy for the page', async () => {
  const id = await tender();
  const res = await send(buyer, id, big, { name: 'জানুয়ারি.jpg' });
  assert.equal(res.status, 201);
  const [p] = res.body.tender.pictures;
  assert.deepEqual([p.name, p.width, p.height, p.bytes], ['জানুয়ারি.jpg', 5120, 2880, big.length]);
  const full = await fetchAs('tinronga', `/pictures/${p.id}/file`);
  assert.deepEqual([full.statusCode, full.headers['content-type'], full.rawPayload.equals(big)], [200, 'image/jpeg', true]);
  const small = await sharp((await fetchAs('tinronga', `/pictures/${p.id}/preview`)).rawPayload).metadata();
  assert.deepEqual([small.format, small.width], ['webp', 1200]);
});

test('tall pictures, PNG files and phone pictures saved sideways count by their long side', async () => {
  const id = await tender();
  assert.equal((await send(buyer, id, await blank(3000, 5120).png().toBuffer(), { type: 'image/png' })).status, 201);
  const turned = await blank(5120, 3000).withMetadata({ orientation: 6 }).jpeg().toBuffer();
  const p = (await send(buyer, id, turned)).body.tender.pictures[1];
  assert.deepEqual([p.width, p.height], [3000, 5120]);
});

test('anything smaller than 5K, damaged or not a picture is refused and leaves no file behind', async () => {
  const id = await tender();
  const before = (await readdir(s.dir)).length;
  const error = async (file, opts) => (await send(buyer, id, file, opts)).body.error;
  assert.equal(await error(await blank(5119, 5119).jpeg().toBuffer()), 'small_picture');
  assert.equal(await error(await blank(3840, 2160).jpeg().toBuffer()), 'small_picture');
  assert.equal(await error(await blank(10000, 9000).jpeg().toBuffer()), 'big_picture');
  assert.equal(await error(Buffer.from('<html>')), 'bad_picture');
  assert.equal(await error(big.subarray(0, big.length / 2)), 'bad_picture');
  assert.equal(await error(await blank(5120, 100).webp().toBuffer()), 'bad_picture');
  assert.equal(await error(Buffer.alloc(40 * 1024 * 1024 + 1)), 'big_picture');
  assert.equal((await readdir(s.dir)).length, before);
  await assert.rejects(s.db.query(`insert into tender_pictures (tender_id, file_key, name, mime, width, height, bytes) select id, 'x', 'x', 'image/png', 4000, 4000, 1 from tenders limit 1`), /tender_pictures_5k/);
});

test('only the company adds or removes its pictures, and only while bidding is open', async () => {
  const id = await tender();
  for (const [go, status] of [[guest, 401], [press, 403], [other, 404], [admin, 404]]) assert.equal((await send(go, id, big)).status, status);
  const [p] = (await send(buyer, id, big)).body.tender.pictures;
  for (const [go, status] of [[guest, 401], [press, 403], [other, 404]]) assert.equal((await go('DELETE', `/tenders/${id}/pictures/${p.id}`)).status, status);
  const elsewhere = await tender();
  assert.equal((await buyer('DELETE', `/tenders/${elsewhere}/pictures/${p.id}`)).status, 404);
  const files = (await readdir(s.dir)).length;
  assert.deepEqual((await buyer('DELETE', `/tenders/${id}/pictures/${p.id}`)).body.tender.pictures, []);
  assert.equal((await readdir(s.dir)).length, files - 1);
  const kept = (await send(buyer, id, big)).body.tender.pictures[0];
  await s.db.query('update tenders set deadline = bd_today() - 1 where code = $1', [id]);
  assert.equal((await send(buyer, id, big)).body.error, 'closed');
  assert.equal((await buyer('DELETE', `/tenders/${id}/pictures/${kept.id}`)).body.error, 'closed');
});

test('visitors and other companies learn how many pictures there are, not what is in them', async () => {
  const id = await tender();
  const [p] = (await send(buyer, id, big)).body.tender.pictures;
  for (const go of [guest, other]) {
    const { tender: t } = (await go('GET', `/tenders/${id}`)).body;
    assert.deepEqual([t.pictureCount, t.pictures], [1, []]);
  }
  for (const go of [press, admin, buyer]) assert.equal((await go('GET', `/tenders/${id}`)).body.tender.pictures.length, 1);
  for (const path of ['file', 'preview']) {
    const got = await Promise.all([null, 'niramoy', 'nobanno', 'admin', 'meghmala'].map(async (who) => (await fetchAs(who, `/pictures/${p.id}/${path}`)).statusCode));
    assert.deepEqual(got, [404, 404, 200, 200, 200], path);
  }
  // দর শেষ হলে শুধু যে প্রেস দর দিয়েছে সে দেখে
  await press('PUT', `/tenders/${id}/bid`, BID);
  await s.db.query('update tenders set deadline = bd_today() - 1 where code = $1', [id]);
  assert.deepEqual(await Promise.all(['tinronga', 'nobanno'].map(async (who) => (await fetchAs(who, `/pictures/${p.id}/file`)).statusCode)), [200, 404]);
});

test('a tender holds up to 30 pictures', async () => {
  const id = await tender();
  await s.db.query(`insert into tender_pictures (tender_id, file_key, name, mime, width, height, bytes) select t.id, t.code || n, 'x', 'image/png', 5120, 1, 1 from tenders t, generate_series(1, 30) n where t.code = $1`, [id]);
  assert.equal((await send(buyer, id, big)).body.error, 'many_pictures');
});

test('with a storage address the file goes there, and opens through a short-lived link', async () => {
  const kept = new Map();
  const seen = [];
  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    seen.push([req.method, req.headers.authorization?.slice(0, 16)]);
    if (req.method === 'PUT') kept.set(req.url, Buffer.concat(chunks));
    if (req.method === 'DELETE') kept.delete(req.url);
    res.end();
  });
  await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
  const env = { NODE_ENV: 'production', AWS_ENDPOINT_URL_S3: `http://127.0.0.1:${server.address().port}`, AWS_REGION: 'ap-southeast-1', AWS_ACCESS_KEY_ID: 'id', AWS_SECRET_ACCESS_KEY: 'very-secret', PICTURES_BUCKET: 'press-pictures' };
  const files = openFiles({ env });
  await files.put('a.jpg', big, 'image/jpeg');
  assert.ok(kept.get('/press-pictures/a.jpg').equals(big));
  const link = new URL(await files.link('a.jpg'));
  assert.deepEqual([link.pathname, link.searchParams.get('X-Amz-Expires')], ['/press-pictures/a.jpg', '300']);
  assert.ok(link.searchParams.get('X-Amz-Signature') && !link.href.includes('very-secret'));
  await files.remove('a.jpg');
  assert.equal(kept.size, 0);
  assert.deepEqual(seen, [['PUT', 'AWS4-HMAC-SHA256'], ['DELETE', 'AWS4-HMAC-SHA256']]);
  server.close();
  await assert.rejects(openFiles({ env: { NODE_ENV: 'production' } }).put('a', big), { code: 'no_picture_store' });
});
