// হাতে চালানোর কাজ:
//   npm run db:migrate              নতুন SQL ফাইল থাকলে চালায়
//   npm run db:sample               খালি ডাটাবেজে নমুনা ডেটা বসায় (SAMPLE_PASSWORD লাগে)
//   npm run db:admin -- a@b.com     অ্যাডমিন অ্যাকাউন্ট বানায়, বা যেকোনো অ্যাকাউন্টের নতুন পাসওয়ার্ড দেয়
import { randomBytes } from 'node:crypto';
import { audit, hashPassword, toEmail, toPhone } from './auth.js';
import { openDb } from './db/index.js';
import { migrate } from './db/migrate.js';
import { loadSample } from './db/sample.js';

const [what, arg] = process.argv.slice(2);
const JOBS = {
  async migrate(db) {
    const ran = await migrate(db);
    console.log(ran.length ? `Ran ${ran.join(', ')}` : 'Already up to date');
  },
  async sample(db) {
    const password = process.env.SAMPLE_PASSWORD;
    if (!password || password.length < 8) throw new Error('Set SAMPLE_PASSWORD (8 or more letters) first. Every sample account gets it.');
    await migrate(db);
    console.log('Added', await loadSample(db, password));
  },
  async admin(db) {
    const email = toEmail(arg ?? '');
    const phone = toPhone(arg ?? '');
    if (!email && !phone) throw new Error('Give an email or mobile number: npm run db:admin -- you@example.com');
    await migrate(db);
    const password = randomBytes(12).toString('base64url');
    const hash = await hashPassword(password);
    await db.tx(async (t) => {
      let [u] = await t.query('update users set password_hash = $1, failed_logins = 0, locked_until = null where email = $2 or phone = $3 returning id, role::text as role', [hash, email, phone]);
      const isNew = !u;
      if (u) await t.query('delete from sessions where user_id = $1', [u.id]);
      else [u] = await t.query(`insert into users (role, email, phone, password_hash) values ('admin', $1, $2, $3) returning id, role::text as role`, [email, phone, hash]);
      await audit(t, null, isNew ? 'admin.create' : 'password.reset', 'user', u.id);
      console.log(`${isNew ? 'New admin account' : `New password for this ${u.role} account`}\n  login:    ${arg}\n  password: ${password}\nThis is shown only once. Change it after logging in.`);
    });
  },
};

if (!JOBS[what]) {
  console.error(`Use one of: ${Object.keys(JOBS).join(', ')}`);
  process.exit(1);
}
const db = await openDb();
try {
  await JOBS[what](db);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await db.close();
}
