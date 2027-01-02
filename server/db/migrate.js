import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { syncReference } from './reference.js';

const DIR = new URL('./migrations/', import.meta.url);

// যে SQL ফাইলগুলো এখনো চলেনি সেগুলো নম্বর অনুযায়ী চালায়। সব এক ট্রানজেকশনে, তাই মাঝপথে আটকে গেলে কিছুই বদলায় না।
export async function migrate(db) {
  const files = (await readdir(DIR)).filter((f) => f.endsWith('.sql')).sort();
  return db.tx(async (t) => {
    // দুটো সার্ভার একসাথে চালু হলে একটা অপেক্ষা করে
    await t.query('select pg_advisory_xact_lock(7037)');
    await t.exec('create table if not exists schema_migrations (name text primary key, checksum text not null, applied_at timestamptz not null default now())');
    const done = new Map((await t.query('select name, checksum from schema_migrations')).map((r) => [r.name, r.checksum]));
    const ran = [];
    for (const f of files) {
      const sql = await readFile(new URL(f, DIR), 'utf8');
      const sum = createHash('sha256').update(sql.replace(/\r\n/g, '\n')).digest('hex');
      if (done.has(f)) {
        if (done.get(f) !== sum) throw new Error(`${f} was changed after it ran. Put the change in a new migration file.`);
        continue;
      }
      await t.exec(sql);
      await t.query('insert into schema_migrations (name, checksum) values ($1, $2)', [f, sum]);
      ran.push(f);
    }
    await syncReference(t);
    return ran;
  });
}
