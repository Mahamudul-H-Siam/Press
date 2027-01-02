import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { toPhone } from '../server/auth.js';
import { BID, JOB, PASSWORD, PRESS, start } from './helpers.js';

let s;
before(async () => { s = await start(); });
after(() => s.stop());

test('a new press registers, gets checked, then can bid and move up', async () => {
  const go = s.browser();
  const res = await go('POST', '/auth/register', PRESS);
  assert.equal(res.status, 201);
  assert.ok(res.cookie.httpOnly && res.cookie.sameSite === 'Lax');
  let me = (await go('GET', '/auth/me')).body;
  assert.equal(me.press.status, 'pending');
  assert.equal(me.press.tier, 1);
  const job = '/tenders/PR-105/bid';
  assert.equal((await go('PUT', job, BID)).body.error, 'not_checked');

  const admin = await s.as('admin');
  const decide = async (status) => {
    const row = (await admin('GET', '/admin/applications')).body.find((a) => a.name.en === PRESS.name && a.status === 'wait');
    assert.equal(row.contact, '+8801712345678');
    const url = `/admin/applications/${row.id}/decision`;
    assert.equal((await admin('POST', url, { status })).status, 200);
    assert.equal((await admin('POST', url, { status })).body.error, 'already_decided');
  };
  await decide('no');
  assert.equal((await go('PUT', job, BID)).body.error, 'sent_back');
  assert.equal((await go('POST', '/press/application')).body.press.status, 'pending');
  assert.equal((await go('POST', '/press/application')).body.error, 'already_waiting');
  await decide('ok');
  assert.equal((await go('PUT', job, BID)).status, 200);
  await go('POST', '/press/application');
  await decide('ok');
  me = (await go('GET', '/auth/me')).body;
  assert.equal(me.press.tier, 2);

  const saved = (await go('PATCH', '/press', { types: ['book'], finishes: [], machines: ['A', ' B ', ''] })).body.press;
  assert.deepEqual([saved.types, saved.finishes, saved.machines.map((m) => m.en)], [['book'], [], ['A', 'B']]);
});

test('a new company can post at once, without the verified mark', async () => {
  const go = s.browser();
  await go('POST', '/auth/register', { role: 'buyer', name: 'নতুন কোম্পানি', license: 'L-2', place: 'khulna', phone: '+880 1812-345678', email: 'New@Example.com', password: 'long enough' });
  const { id } = (await go('POST', '/tenders', JOB)).body;
  assert.equal((await go('GET', `/tenders/${id}`)).body.tender.verified, false);
  assert.ok((await go('GET', '/companies')).body.some((c) => c.name.bn === 'নতুন কোম্পানি'));
  for (const who of ['০১৮১২৩৪৫৬৭৮', 'new@example.com']) assert.equal((await s.browser()('POST', '/auth/login', { who, password: 'long enough' })).status, 200);
});

test('registration refuses repeats and bad details', async () => {
  const go = s.browser();
  const bad = async (extra) => (await go('POST', '/auth/register', { ...PRESS, ...extra })).body.error;
  assert.equal(await bad({ phone: '12345' }), 'bad_phone');
  assert.equal(await bad({ phone: '01912345678', password: 'short' }), 'invalid');
  assert.equal(await bad({ phone: '01912345678', role: 'admin' }), 'invalid');
  assert.equal(await bad({}), 'taken');
  assert.equal((await go('GET', '/auth/me')).body.role, null);
});

test('log out and password change end old sessions', async () => {
  const one = await s.as('shital');
  const two = await s.as('shital');
  assert.equal((await one('POST', '/auth/password', { old: 'wrong one', password: 'brand new pass' })).body.error, 'wrong_login');
  assert.equal((await one('POST', '/auth/password', { old: PASSWORD, password: 'brand new pass' })).status, 200);
  assert.equal((await one('GET', '/auth/me')).body.role, 'press');
  assert.equal((await two('GET', '/auth/me')).body.role, null);
  await one('POST', '/auth/logout');
  assert.equal((await one('GET', '/auth/me')).body.role, null);
});

test('ten wrong passwords lock the account for a while', async () => {
  const wrong = { who: 'harf@example.com', password: 'not this one' };
  for (let i = 0; i < 10; i++) assert.equal((await s.browser()('POST', '/auth/login', wrong)).body.error, 'wrong_login');
  await assert.rejects(s.as('harf'), /429/);
  await s.db.query(`update users set locked_until = now() - interval '1 second' where email = $1`, [wrong.who]);
  await s.as('harf');
});

test('one address cannot keep guessing', async () => {
  const go = s.browser();
  let last;
  for (let i = 0; i < 11; i++) last = await go('POST', '/auth/login', { who: `x${i}@example.com`, password: 'whatever' });
  assert.deepEqual([last.status, last.body.error], [429, 'slow_down']);
});

test('requests from other sites are refused', async () => {
  const go = await s.as('meghmala');
  const from = (origin) => go('POST', '/tenders', JOB, { origin, host: 'press.test' });
  assert.equal((await from('https://evil.test')).status, 403);
  assert.equal((await from('null')).status, 403);
  assert.equal((await from('https://press.test')).status, 201);
});

test('secrets are never stored as they are', async () => {
  const [u] = await s.db.query('select password_hash from users limit 1');
  assert.match(u.password_hash, /^scrypt\$32768\$8\$3\$/);
  const [x] = await s.db.query('select octet_length(token_hash) as n from sessions limit 1');
  assert.equal(x.n, 32);
});

test('mobile numbers come in many shapes', () => {
  for (const x of ['01712345678', '+8801712345678', '8801712345678', '01712-345 678', '০১৭১২৩৪৫৬৭৮']) assert.equal(toPhone(x), '8801712345678');
  for (const x of ['0171234567', '01212345678', '+91 9812345678', '']) assert.equal(toPhone(x), null);
});

test('behind Cloudflare each visitor has their own limit', async () => {
  process.env.CLIENT_IP_HEADER = 'CF-Connecting-IP';
  const { buildApp } = await import('../server/app.js');
  const app = await buildApp(s.db, { logger: false, limit: 2 });
  delete process.env.CLIENT_IP_HEADER;
  const hit = async (ip) => (await app.inject({ url: '/api/companies', headers: { 'cf-connecting-ip': ip } })).statusCode;
  assert.deepEqual([await hit('1.1.1.1'), await hit('1.1.1.1'), await hit('1.1.1.1'), await hit('2.2.2.2')], [200, 200, 429, 200]);
  await app.close();
});
