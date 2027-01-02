// নিজের কম্পিউটারে: ডাটাবেজ, API আর সাইট এক কমান্ডে। আলাদা কিছু ইনস্টল লাগে না।
import { mkdir, rm } from 'node:fs/promises';
import { createServer } from 'vite';
import { buildApp } from './app.js';
import { openDb } from './db/index.js';
import { migrate } from './db/migrate.js';
import { addLaterSamples, isEmpty, loadSample } from './db/sample.js';

// শুধু নিজের কম্পিউটারের নমুনা ডাটাবেজের জন্য। আসল সার্ভারে এই ফাইল চলে না।
const SAMPLE = 'press-sample';
if (process.env.NODE_ENV === 'production') throw new Error('Use npm start in production');

if (!process.env.DATABASE_URL) {
  if (process.argv.includes('--reset')) for (const x of ['press-db', 'pictures']) await rm(`.data/${x}`, { recursive: true, force: true });
  await mkdir('.data', { recursive: true });
}
const db = await openDb();
await migrate(db);
if (!process.env.DATABASE_URL && (await isEmpty(db))) {
  console.log('Setting up the sample database, a few seconds...');
  await loadSample(db, SAMPLE);
} else if (!process.env.DATABASE_URL) await addLaterSamples(db);
const api = await buildApp(db, { logger: false });
const address = await api.listen({ port: 0, host: '127.0.0.1' });

const vite = await createServer({ server: { proxy: { '/api': { target: address, changeOrigin: false } } } });
await vite.listen();
vite.printUrls();
console.log(`\n  Log in with any sample account, password ${SAMPLE}\n  company: meghmala@example.com   press: tinronga@example.com   admin: admin@example.com\n  Start over with fresh sample data: npm run dev -- --reset\n`);

for (const s of ['SIGINT', 'SIGTERM']) {
  process.once(s, async () => {
    await vite.close();
    await api.close();
    await db.close();
    process.exit(0);
  });
}
