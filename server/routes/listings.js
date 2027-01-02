import { JOB_TYPES, PLACES } from '../../src/data/options.js';
import { webLink } from '../../src/lib/link.js';
import { audit, only } from '../auth.js';
import { Oops } from '../errors.js';
import { listListings } from '../queries.js';
import { clean, obj, text } from '../schema.js';

const one = (list) => ({ enum: list.map((x) => x.id) });

// কোম্পানির নিজের সাইটের টেন্ডার: সবাই দেখে, যাচাই দল যোগ করে বা সরায়
export default async function listings(app) {
  const { db } = app;

  app.get('/api/listings', () => listListings(db));

  app.post('/api/listings', {
    preHandler: only('admin'),
    schema: { body: obj({ company: text(200), title: text(200), type: one(JOB_TYPES), place: { enum: ['', ...PLACES.map((x) => x.id)] }, deadline: { type: 'string', format: 'date' }, url: text(2000), detail: text(600, 0) }, ['place', 'detail']) },
  }, async (req, reply) => {
    const b = { place: '', detail: '', ...clean(req.body) };
    const url = webLink(b.url);
    if (!b.company || !b.title) throw new Oops(400, 'invalid');
    if (!url) throw new Oops(400, 'bad_link');
    await db.tx(async (t) => {
      const [day] = await t.query(`select $1::date >= bd_today() and $1::date <= bd_today() + 365 as ok`, [b.deadline]);
      if (!day.ok) throw new Oops(400, 'bad_listing_day');
      const [n] = await t.query(
        `insert into listings (company_bn, company_en, title_bn, title_en, detail_bn, detail_en, job_type_id, district_id, deadline, source_url, created_by)
         values ($1, $1, $2, $2, $3, $3, $4, nullif($5, ''), $6, $7, $8)
         on conflict (md5(source_url), lower(title_en), deadline) where removed_at is null do nothing returning id::text as id`,
        [b.company, b.title, b.detail, b.type, b.place, b.deadline, url, req.viewer.userId]);
      if (!n) throw new Oops(409, 'already_listed');
      await audit(t, req.viewer.userId, 'listing.create', 'listing', n.id, { url });
    });
    reply.code(201);
    return listListings(db);
  });

  app.delete('/api/listings/:id', {
    preHandler: only('admin'),
    schema: { params: obj({ id: { type: 'integer', minimum: 1, maximum: Number.MAX_SAFE_INTEGER } }) },
  }, async (req) => {
    await db.tx(async (t) => {
      const [x] = await t.query('update listings set removed_at = now() where id = $1 and removed_at is null returning id', [req.params.id]);
      if (!x) throw new Oops(404, 'not_found');
      await audit(t, req.viewer.userId, 'listing.remove', 'listing', req.params.id);
    });
    return listListings(db);
  });
}
