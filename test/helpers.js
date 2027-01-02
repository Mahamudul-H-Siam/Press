import { randomBytes } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildApp } from '../server/app.js';
import { openDb } from '../server/db/index.js';
import { migrate } from '../server/db/migrate.js';
import { openFiles } from '../server/files.js';
import { loadSample } from '../server/db/sample.js';

export const PASSWORD = 'sample-for-tests';

// TEST_DATABASE_URL থাকলে সেই PostgreSQL-এ আলাদা একটা ডাটাবেজ বানিয়ে চলে, না থাকলে মেমরিতে PGlite
export async function start() {
  const base = process.env.TEST_DATABASE_URL;
  let db;
  let drop = async () => {};
  if (base) {
    const name = `press_test_${randomBytes(4).toString('hex')}`;
    const root = await openDb({ url: base });
    await root.query(`create database ${name}`);
    const url = new URL(base);
    url.pathname = `/${name}`;
    db = await openDb({ url: url.href });
    drop = async () => { await root.query(`drop database ${name} with (force)`); await root.close(); };
  } else {
    db = await openDb({ url: '', local: 'memory://' });
  }
  await migrate(db);
  await loadSample(db, PASSWORD);
  const dir = await mkdtemp(join(tmpdir(), 'press-pictures-'));
  const app = await buildApp(db, { logger: false, limit: 100000, files: openFiles({ env: {}, dir }) });
  let ip = 0;

  // একজন ব্যবহারকারীর ব্রাউজারের মতো: কুকি মনে রাখে
  const browser = () => {
    let cookie = '';
    const from = `10.0.${ip >> 8}.${ip++ & 255}`;
    return async (method, url, payload, headers = {}) => {
      const res = await app.inject({ method, url: `/api${url}`, payload, remoteAddress: from, headers: { cookie, ...headers } });
      const set = res.cookies.find((c) => c.name === 'press_session');
      if (set) cookie = set.value ? `press_session=${set.value}` : '';
      return { status: res.statusCode, body: res.json(), headers: res.headers, cookie: set };
    };
  };
  const as = async (name) => {
    const go = browser();
    const res = await go('POST', '/auth/login', { who: `${name}@example.com`, password: PASSWORD });
    if (res.status !== 200) throw new Error(`login failed for ${name}: ${res.status}`);
    return go;
  };
  return { db, app, dir, browser, as, stop: async () => { await app.close(); await db.close(); await drop(); await rm(dir, { recursive: true, force: true }); } };
}

export const inDays = (n) => new Date(Date.now() + 6 * 3600000 + n * 86400000).toISOString().slice(0, 10);
export const JOB = {
  type: 'carton', title: 'Test boxes', qty: 10000, unit: 'piece', box: { length: 10, width: 4, height: 7, unit: 'cm' }, paper: 'card300', colors: '4/0', finishes: ['diecut', 'paste'], leaves: 0, proof: 'print', min: 100000, max: 200000, place: 'dhaka', deadline: inDays(5), note: '',
};
export const BID = { paper: 4, print: 2, finish: 1.5, delivery: 0.25, days: 10, note: 'ok' };
export const PRESS = { role: 'press', name: 'New Press', license: 'L-1', place: 'dhaka', machine: '4-colour offset', phone: '01712345678', password: 'long enough', types: ['carton'], finishes: ['diecut'] };
