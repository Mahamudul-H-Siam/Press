import { randomBytes } from 'node:crypto';
import { FINISHES, JOB_TYPES, PLACES } from '../../src/data/options.js';
import { audit, endSession, hashPassword, login, only, startSession, toEmail, toPhone, viewerOf } from '../auth.js';
import { Oops } from '../errors.js';
import { me } from '../queries.js';
import { clean, ids, obj, text } from '../schema.js';

const LIMIT = { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } };
export const slugFor = (name, kind) => {
  const s = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  return `${s || kind}-${randomBytes(3).toString('hex')}`;
};

// প্রেস কী কী করে। পুরো তালিকা একসাথে বদলায়।
export async function saveSkills(t, pressId, { types, finishes, machines }) {
  if (types) {
    await t.query('delete from press_job_types where press_id = $1', [pressId]);
    await t.query('insert into press_job_types (press_id, job_type_id) select $1::uuid, jsonb_array_elements_text($2::jsonb)', [pressId, JSON.stringify(types)]);
  }
  if (finishes) {
    await t.query('delete from press_finishes where press_id = $1', [pressId]);
    await t.query('insert into press_finishes (press_id, finish_id) select $1::uuid, jsonb_array_elements_text($2::jsonb)', [pressId, JSON.stringify(finishes)]);
  }
  if (machines) {
    await t.query('delete from press_machines where press_id = $1', [pressId]);
    await t.query(
      `insert into press_machines (press_id, position, name_bn, name_en)
       select $1::uuid, n, m, m from jsonb_array_elements_text($2::jsonb) with ordinality as x(m, n)`, [pressId, JSON.stringify(machines)]);
  }
}

export default async function account(app) {
  const { db } = app;

  app.get('/api/auth/me', (req) => me(db, req.viewer));

  app.post('/api/auth/login', { ...LIMIT, schema: { body: obj({ who: text(200), password: text(128) }) } }, async (req, reply) => {
    const id = await login(db, req.body.who, req.body.password);
    await endSession(db, req, reply);
    await startSession(db, reply, id);
    return { ok: true };
  });

  app.post('/api/auth/logout', async (req, reply) => {
    await endSession(db, req, reply);
    return { ok: true };
  });

  app.post('/api/auth/password', { ...LIMIT, schema: { body: obj({ old: text(128), password: text(128, 8) }) } }, async (req, reply) => {
    if (!req.viewer.role) throw new Oops(401, 'login_needed');
    const [u] = await db.query('select coalesce(phone, email) as who from users where id = $1', [req.viewer.userId]);
    await login(db, u.who, req.body.old);
    const hash = await hashPassword(req.body.password);
    await db.tx(async (t) => {
      await t.query('update users set password_hash = $1 where id = $2', [hash, req.viewer.userId]);
      // অন্য সব ফোন আর কম্পিউটার থেকে বের হয়ে যায়
      await t.query('delete from sessions where user_id = $1', [req.viewer.userId]);
      await startSession(t, reply, req.viewer.userId);
      await audit(t, req.viewer.userId, 'password.change', 'user', req.viewer.userId);
    });
    return { ok: true };
  });

  app.post('/api/auth/register', {
    ...LIMIT,
    schema: {
      body: obj({
        role: { enum: ['press', 'buyer'] }, name: text(200), license: text(100), place: { enum: PLACES.map((p) => p.id) }, phone: text(30), password: text(128, 8),
        email: text(200, 0), machine: text(200, 0), types: ids(JOB_TYPES), finishes: ids(FINISHES),
      }, ['email', 'machine', 'types', 'finishes']),
    },
  }, async (req, reply) => {
    const b = clean(req.body);
    const phone = toPhone(b.phone);
    const email = b.email ? toEmail(b.email) : null;
    if (!phone) throw new Oops(400, 'bad_phone');
    if (b.email && !email) throw new Oops(400, 'bad_email');
    if (!b.name || !b.license || (b.role === 'press' && !b.machine)) throw new Oops(400, 'invalid');
    const password = await hashPassword(req.body.password);
    try {
      await db.tx(async (t) => {
        const press = b.role === 'press';
        const [org] = press
          ? await t.query(
            `insert into presses (slug, name_bn, name_en, address_bn, address_en, district_id, trade_licence, machine_bn, machine_en)
             select $1, $2, $2, d.bn, d.en, d.id, $4, $5, $5 from districts d where d.id = $3 returning id`, [slugFor(b.name, 'press'), b.name, b.place, b.license, b.machine])
          : await t.query('insert into companies (slug, name_bn, name_en, district_id, trade_licence) values ($1, $2, $2, $3, $4) returning id', [slugFor(b.name, 'company'), b.name, b.place, b.license]);
        if (press) await saveSkills(t, org.id, { types: b.types ?? [], finishes: b.finishes ?? [], machines: [b.machine] });
        const [u] = await t.query('insert into users (role, company_id, press_id, phone, email, password_hash) values ($1::user_role, $2, $3, $4, $5, $6) returning id',
          [b.role, press ? null : org.id, press ? org.id : null, phone, email, password]);
        await t.query('insert into applications (kind, company_id, press_id) values ($1::application_kind, $2, $3)', [press ? 'press_signup' : 'company_signup', press ? null : org.id, press ? org.id : null]);
        await audit(t, u.id, 'account.register', press ? 'press' : 'company', org.id);
        await endSession(t, req, reply);
        await startSession(t, reply, u.id);
      });
    } catch (e) {
      if (e.constraint === 'users_phone_key' || e.constraint === 'users_email_key') {
        throw new Oops(409, 'taken');
      }
      throw e;
    }
    reply.code(201);
    return { ok: true };
  });

  app.patch('/api/press', { preHandler: only('press'), schema: { body: obj({ types: ids(JOB_TYPES), finishes: ids(FINISHES), machines: { type: 'array', maxItems: 20, items: text(200, 0) }, since: { type: 'integer', minimum: 1900, maximum: 2100 } }, ['types', 'finishes', 'machines', 'since']) } }, async (req) => {
    const b = { ...req.body, machines: req.body.machines?.map((m) => m.trim()).filter(Boolean) };
    await db.tx(async (t) => {
      await saveSkills(t, req.viewer.pressId, b);
      if (b.since) {
        const [ok] = await t.query('update presses set since_year = $1::int where id = $2 and $1::int <= extract(year from bd_today()) returning 1 as x', [b.since, req.viewer.pressId]);
        if (!ok) throw new Oops(400, 'bad_year');
      }
      await audit(t, req.viewer.userId, 'press.update', 'press', req.viewer.pressId, b);
    });
    return me(db, req.viewer);
  });

  // বাদ পড়া প্রেস আবার যাচাই চায়, আর যাচাই হওয়া প্রেস পরের ধাপ চায়
  app.post('/api/press/application', { preHandler: only('press') }, async (req) => {
    const v = req.viewer;
    await db.tx(async (t) => {
      const [p] = await t.query('select status::text as status, tier from presses where id = $1 for update', [v.pressId]);
      const [busy] = await t.query(`select 1 as x from applications where press_id = $1 and status = 'wait'`, [v.pressId]);
      if (busy) throw new Oops(409, 'already_waiting');
      const up = p.status === 'approved';
      if (up && p.tier === 3) throw new Oops(409, 'top_level');
      await t.query('insert into applications (kind, press_id, target_tier) values ($1::application_kind, $2, $3)', [up ? 'press_upgrade' : 'press_signup', v.pressId, up ? p.tier + 1 : null]);
      if (!up) await t.query(`update presses set status = 'pending' where id = $1`, [v.pressId]);
      await audit(t, v.userId, 'press.apply', 'press', v.pressId, { tier: up ? p.tier + 1 : p.tier });
    });
    return me(db, await viewerOf(db, req));
  });
}
