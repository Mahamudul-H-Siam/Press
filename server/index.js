// আসল সার্ভার: ডাটাবেজ হালনাগাদ করে, তারপর API আর সাইট দুটোই চালায়।
import { openDb } from './db/index.js';
import { migrate } from './db/migrate.js';
import { addSampleListings, isEmpty, loadSample } from './db/sample.js';
import { buildApp } from './app.js';

const db = await openDb();
const ran = await migrate(db);
const app = await buildApp(db);
if (ran.length) app.log.info({ ran }, 'database updated');
// পরীক্ষার সাইটে: ডাটাবেজ খালি থাকলে নমুনা ডেটা বসে। আসল সাইটে SAMPLE_PASSWORD দেবেন না।
if (process.env.SAMPLE_PASSWORD?.length >= 8) {
  if (await isEmpty(db)) app.log.info(await loadSample(db, process.env.SAMPLE_PASSWORD), 'sample data added');
  else if (await addSampleListings(db)) app.log.info('sample listings added');
}

const sweep = () => db.query('delete from sessions where expires_at < now()').catch((e) => app.log.warn(e));
await sweep();
setInterval(sweep, 3600000).unref();

await app.listen({ port: Number(process.env.PORT ?? 3000), host: process.env.HOST ?? '0.0.0.0' });

for (const s of ['SIGINT', 'SIGTERM']) {
  process.once(s, async () => {
    await app.close();
    await db.close();
    process.exit(0);
  });
}
