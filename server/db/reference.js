// ফর্মের তালিকাগুলো (কাগজ, রঙ, জেলা...) এক জায়গায় লেখা: src/data। সেখানে নতুন কিছু যোগ হলে এখান থেকে ডাটাবেজেও বসে।
import { COLORS, DOCS, FINISHES, JOB_TYPES, PAPERS, PLACES, PROOFS, UNITS } from '../../src/data/options.js';
import { TIERS } from '../../src/data/tiers.js';

const LISTS = {
  job_types: JOB_TYPES, districts: PLACES, papers: PAPERS, colours: COLORS, finishes: FINISHES, proofs: PROOFS, doc_kinds: DOCS,
  units: Object.entries(UNITS).map(([id, u]) => ({ id, ...u })),
};

export async function syncReference(db) {
  for (const [table, list] of Object.entries(LISTS)) {
    await db.query(
      `insert into ${table} (id, bn, en, sort)
       select id, bn, en, sort from jsonb_to_recordset($1::jsonb) as x(id text, bn text, en text, sort smallint)
       on conflict (id) do update set bn = excluded.bn, en = excluded.en, sort = excluded.sort`,
      [JSON.stringify(list.map(({ id, bn, en }, sort) => ({ id, bn, en, sort })))],
    );
  }
  await db.query(
    `insert into tiers (level, bn, en, monthly_fee)
     select level, bn, en, fee from jsonb_to_recordset($1::jsonb) as x(level smallint, bn text, en text, fee int)
     on conflict (level) do update set bn = excluded.bn, en = excluded.en, monthly_fee = excluded.monthly_fee`,
    [JSON.stringify(TIERS.map((t) => ({ level: t.level, bn: t.name.bn, en: t.name.en, fee: t.fee })))],
  );
}
