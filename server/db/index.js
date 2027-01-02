// ডাটাবেজের সংযোগ। DATABASE_URL থাকলে আসল PostgreSQL সার্ভার, না থাকলে (শুধু নিজের কম্পিউটারে) PGlite:
// একই PostgreSQL, কিন্তু আলাদা কিছু ইনস্টল না করে .data ফোল্ডারে চলে।
import pg from 'pg';

// একই SQL যেন দুই জায়গায় একই ধরনের মান ফেরত দেয়, তাই তারিখ আর বড় সংখ্যা SQL-এই json বা cast করা হয়।
async function postgres(url) {
  const pool = new pg.Pool({ connectionString: url, max: Number(process.env.DB_POOL ?? 10), connectionTimeoutMillis: 10000, idleTimeoutMillis: 30000, statement_timeout: 15000 });
  pool.on('error', (e) => console.error('database connection lost:', e.message));
  const wrap = (c) => ({
    query: async (text, params = []) => (await c.query(text, params)).rows,
    exec: (text) => c.query(text),
  });
  return {
    ...wrap(pool),
    async tx(fn) {
      const c = await pool.connect();
      let broken;
      try {
        await c.query('begin');
        const out = await fn(wrap(c));
        await c.query('commit');
        return out;
      } catch (e) {
        await c.query('rollback').catch((x) => { broken = x; });
        throw e;
      } finally {
        c.release(broken);
      }
    },
    close: () => pool.end(),
  };
}

async function pglite(dir) {
  const { PGlite } = await import('@electric-sql/pglite');
  const db = await PGlite.create(dir);
  const wrap = (c) => ({
    query: async (text, params = []) => (await c.query(text, params)).rows,
    exec: (text) => c.exec(text),
  });
  return { ...wrap(db), tx: (fn) => db.transaction((t) => fn(wrap(t))), close: () => db.close() };
}

// local: ফোল্ডারের পথ, বা 'memory://' (টেস্টে)
export async function openDb({ url = process.env.DATABASE_URL, local } = {}) {
  if (url) return postgres(url);
  if (process.env.NODE_ENV === 'production') throw new Error('DATABASE_URL is not set');
  return pglite(local ?? '.data/press-db');
}
