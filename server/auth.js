import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Oops } from './errors.js';

// ---- পাসওয়ার্ড: scrypt, OWASP-এর মাপে। খরচের সংখ্যাগুলো হ্যাশের সাথেই লেখা থাকে, তাই পরে বাড়ানো যায়।
const run = promisify(scrypt);
const COST = { N: 2 ** 15, r: 8, p: 3 };
const derive = (password, salt, { N, r, p }) => run(password.normalize('NFKC'), salt, 32, { N, r, p, maxmem: 256 * N * r });

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, COST);
  return ['scrypt', COST.N, COST.r, COST.p, salt.toString('base64'), key.toString('base64')].join('$');
}
export async function checkPassword(password, stored) {
  const [, N, r, p, salt, key] = stored.split('$');
  const want = Buffer.from(key, 'base64');
  const got = await derive(password, Buffer.from(salt, 'base64'), { N: +N, r: +r, p: +p });
  return timingSafeEqual(want, got);
}
// নাম না মিললেও একটা হ্যাশ মেলানো হয়, নাহলে সময় দেখে বোঝা যেত কোন নম্বর নিবন্ধিত
let decoy;
const noUser = async () => (decoy ??= await hashPassword(randomBytes(12).toString('hex')));

// ---- মোবাইল বা ইমেইল
const latin = (s) => s.replace(/[০-৯]/g, (c) => '০১২৩৪৫৬৭৮৯'.indexOf(c));
export function toPhone(text) {
  const m = latin(text).replace(/[\s()-]/g, '').match(/^(?:\+?88)?(01[3-9]\d{8})$/);
  return m ? `88${m[1]}` : null;
}
export const toEmail = (text) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim()) ? text.trim().toLowerCase() : null);

// ---- সেশন
const DAYS = 30;
export const COOKIE = 'press_session';
export const cookieOptions = { path: '/', httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' };
const hash = (token) => createHash('sha256').update(token).digest();

export async function startSession(db, reply, userId) {
  const token = randomBytes(32).toString('base64url');
  await db.query(`insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + make_interval(days => $3))`, [hash(token), userId, DAYS]);
  reply.setCookie(COOKIE, token, { ...cookieOptions, maxAge: DAYS * 86400 });
}
export async function endSession(db, req, reply) {
  const token = req.cookies[COOKIE];
  if (token) await db.query('delete from sessions where token_hash = $1', [hash(token)]);
  reply.clearCookie(COOKIE, cookieOptions);
}

const GUEST = { role: null, userId: null, companyId: null, pressId: null, pressOk: false };
export async function viewerOf(db, req) {
  const token = req.cookies[COOKIE];
  if (!token) return GUEST;
  const [u] = await db.query(
    `select u.id as "userId", u.role::text as role, u.company_id as "companyId", u.press_id as "pressId",
            coalesce(c.status, p.status)::text as status, p.tier
       from sessions s join users u on u.id = s.user_id
       left join companies c on c.id = u.company_id
       left join presses p on p.id = u.press_id
      where s.token_hash = $1 and s.expires_at > now()`, [hash(token)]);
  return u ? { ...u, pressOk: u.role === 'press' && u.status === 'approved' } : GUEST;
}
export const only = (...roles) => async (req) => {
  if (!req.viewer.role) throw new Oops(401, 'login_needed');
  if (!roles.includes(req.viewer.role)) throw new Oops(403, 'not_allowed');
};

// ---- লগইন। টানা দশবার ভুল হলে ওই অ্যাকাউন্ট ১৫ মিনিট বন্ধ থাকে।
export async function login(db, who, password) {
  const [u] = await db.query(
    'select id, password_hash, coalesce(locked_until > now(), false) as locked from users where email = $1 or phone = $2',
    [toEmail(who), toPhone(who)]);
  const ok = await checkPassword(password, u?.password_hash ?? (await noUser()));
  if (u?.locked) throw new Oops(429, 'locked');
  if (!u) throw new Oops(401, 'wrong_login');
  if (!ok) {
    await db.query(
      `update users set failed_logins = case when failed_logins >= 9 then 0 else failed_logins + 1 end,
              locked_until = case when failed_logins >= 9 then now() + interval '15 minutes' end
        where id = $1`, [u.id]);
    throw new Oops(401, 'wrong_login');
  }
  await db.query('update users set failed_logins = 0, locked_until = null, last_login_at = now() where id = $1', [u.id]);
  return u.id;
}

export const audit = (db, userId, action, entity, entityId, detail = {}) =>
  db.query('insert into audit_log (user_id, action, entity, entity_id, detail) values ($1, $2, $3, $4, $5::jsonb)', [userId, action, entity, String(entityId), JSON.stringify(detail)]);
