// কোম্পানির নিজের সাইটের টেন্ডার: সবাই দেখে, শুধু অ্যাডমিন যোগ করে বা সরায়
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { addSampleListings } from '../server/db/sample.js';
import { webLink } from '../src/lib/link.js';
import { inDays, start } from './helpers.js';

let s, admin, guest;
before(async () => { s = await start(); admin = await s.as('admin'); guest = s.browser(); });
after(() => s.stop());
const NEW = { company: 'Test Group', title: 'Annual report', type: 'book', place: '', deadline: inDays(4), url: 'example.org/tenders/7', detail: '' };

test('an admin adds a tender with its link, everyone sees it, and it can be removed', async () => {
  const before = (await guest('GET', '/listings')).body.length;
  assert.ok(before > 0);
  assert.equal((await admin('POST', '/listings', NEW)).status, 201);
  const list = (await guest('GET', '/listings')).body;
  const mine = list.find((l) => l.title.en === NEW.title);
  assert.equal(mine.url, 'https://example.org/tenders/7');
  assert.equal(mine.place, '');
  assert.equal(list.length, before + 1);
  assert.deepEqual(list.map((l) => l.deadline), list.map((l) => l.deadline).sort());

  assert.equal((await admin('POST', '/listings', { ...NEW, title: 'annual REPORT' })).body.error, 'already_listed');
  assert.equal((await admin('DELETE', `/listings/${mine.id}`)).body.length, before);
  assert.equal((await admin('DELETE', `/listings/${mine.id}`)).status, 404);
  assert.equal((await admin('POST', '/listings', NEW)).status, 201);
});

test('only an admin can change the list', async () => {
  for (const [go, code] of [[guest, 401], [await s.as('meghmala'), 403], [await s.as('tinronga'), 403]]) {
    assert.equal((await go('POST', '/listings', NEW)).status, code);
    assert.equal((await go('DELETE', '/listings/1')).status, code);
  }
});

test('bad links and days are refused', async () => {
  const bad = async (extra) => (await admin('POST', '/listings', { ...NEW, title: 'Bad', ...extra })).body.error;
  for (const url of ['javascript:alert(1)', 'data:text/html,x', 'ftp://example.org/a', 'https://a:b@example.org', 'not a link', 'localhost']) assert.equal(await bad({ url }), 'bad_link', url);
  assert.equal(await bad({ deadline: inDays(-1) }), 'bad_listing_day');
  assert.equal(await bad({ type: 'gold' }), 'invalid');
  assert.equal(webLink('example.org:8080/a'), 'https://example.org:8080/a');
  assert.equal(webLink('http://www.example.org/a?b=1'), 'http://www.example.org/a?b=1');
});

test('a tender leaves the list after its last day, and removed samples stay away', async () => {
  const [one] = (await guest('GET', '/listings')).body;
  await s.db.query('update listings set deadline = bd_today() where id = $1', [one.id]);
  assert.ok((await guest('GET', '/listings')).body.some((l) => l.id === one.id));
  await s.db.query('update listings set deadline = bd_today() - 1 where id = $1', [one.id]);
  assert.ok(!(await guest('GET', '/listings')).body.some((l) => l.id === one.id));
  assert.equal(await addSampleListings(s.db), 0);
});
