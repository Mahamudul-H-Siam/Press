import { DOCS } from '../../src/data/options.js';
import { tidyPaper } from '../../src/lib/standard.js';
import { audit, only } from '../auth.js';
import { Oops } from '../errors.js';
import { canOpenPaper, listChecks, myPapers, pressProfile } from '../queries.js';
import { clean, obj, text } from '../schema.js';

const MAX = 3 * 1024 * 1024;
const MOST = 40; // এক প্রেসের সবচেয়ে বেশি কয়টা কাগজ
const id = { params: obj({ id: { type: 'integer', minimum: 1, maximum: Number.MAX_SAFE_INTEGER } }) };

// ফাইলের নাম বা ব্রাউজারের কথা না ধরে ফাইলের শুরুটা দেখে ধরন ঠিক হয়
const typeOfFile = (b) => (b.subarray(0, 5).toString('latin1') === '%PDF-' ? 'application/pdf'
  : b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'image/jpeg'
    : b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ? 'image/png' : null);

export default async function presses(app) {
  const { db } = app;

  // কোম্পানি দর দেওয়া প্রেসের কাগজ আর কাজের ইতিহাস এখানেই দেখে, আলাদা করে চাইতে হয় না
  app.get('/api/presses/:slug', { schema: { params: obj({ slug: text(60) }) } }, async (req) => {
    if (!req.viewer.role) throw new Oops(401, 'login_needed');
    const p = await pressProfile(db, req.viewer, req.params.slug);
    if (!p) throw new Oops(404, 'not_found');
    return p;
  });

  app.get('/api/papers/:id/file', { schema: id }, async (req, reply) => {
    if (!req.viewer.role) throw new Oops(401, 'login_needed');
    if (!(await canOpenPaper(db, req.viewer, req.params.id))) throw new Oops(404, 'not_found');
    const [f] = await db.query('select mime, body from press_paper_files where paper_id = $1', [req.params.id]);
    if (!f) throw new Oops(404, 'not_found');
    if (req.viewer.role !== 'press') await audit(db, req.viewer.userId, 'paper.open', 'paper', req.params.id);
    // ছবি ব্রাউজারেই খোলে, পিডিএফ নামে, কারণ সাইটের নিরাপত্তার নিয়মে ভেতরে পিডিএফ দেখানো বন্ধ
    return reply.type(f.mime).header('content-disposition', `${f.mime === 'application/pdf' ? 'attachment' : 'inline'}; filename="paper-${req.params.id}.${f.mime.split('/')[1]}"`).send(Buffer.from(f.body));
  });

  app.get('/api/press/papers', { preHandler: only('press') }, (req) => myPapers(db, req.viewer.pressId));

  app.post('/api/press/papers', {
    preHandler: only('press'),
    bodyLimit: Math.ceil(MAX * 1.4),
    config: { rateLimit: { max: 20, timeWindow: '1 minute' } },
    schema: { body: obj({ kind: { enum: DOCS.map((d) => d.id) }, detail: text(300), expires: { anyOf: [{ type: 'string', format: 'date' }, { enum: [''] }] }, file: { type: 'string', minLength: 1 },
      work: obj({ client: text(200), year: { type: 'integer' }, amount: { type: 'number' } }), account: obj({ holder: text(200), number: text(40) }) }, ['expires', 'work', 'account']) },
  }, async (req, reply) => {
    const v = req.viewer;
    const { file, work, account, ...rest } = req.body;
    const b = tidyPaper({ expires: '', ...clean(rest), work: work && clean(work), account: account && clean(account) });
    if (b.error) throw new Oops(400, b.error);
    const body = Buffer.from(file, 'base64');
    const mime = typeOfFile(body);
    if (!mime) throw new Oops(400, 'bad_file');
    if (body.length > MAX) throw new Oops(413, 'big_file');
    await db.tx(async (t) => {
      await t.query('select id from presses where id = $1 for update', [v.pressId]);
      const [c] = await t.query(`select count(*)::int as n, coalesce(nullif($2, '')::date < bd_today(), false) as late from press_papers where press_id = $1`, [v.pressId, b.expires]);
      if (c.n >= MOST) throw new Oops(409, 'many_papers');
      if (c.late) throw new Oops(400, 'paper_expired');
      const [p] = await t.query(`insert into press_papers (press_id, kind_id, detail, expires_on) values ($1, $2, $3, nullif($4, '')::date) returning id::text as id`, [v.pressId, b.kind, b.detail, b.expires]);
      await t.query('insert into press_paper_files (paper_id, mime, body) values ($1, $2, $3)', [p.id, mime, body]);
      if (b.work) await t.query('insert into press_works (paper_id, client, year, amount) values ($1, $2, $3, $4)', [p.id, b.work.client, b.work.year, b.work.amount]);
      if (b.account) await t.query('insert into press_accounts (paper_id, holder, number) values ($1, $2, $3)', [p.id, b.account.holder, b.account.number]);
      await audit(t, v.userId, 'paper.add', 'paper', p.id, { kind: b.kind });
    });
    reply.code(201);
    return myPapers(db, v.pressId);
  });

  app.delete('/api/press/papers/:id', { preHandler: only('press'), schema: id }, async (req) => {
    await db.tx(async (t) => {
      const [p] = await t.query('delete from press_papers where id = $1 and press_id = $2 returning kind_id as kind, detail', [req.params.id, req.viewer.pressId]);
      if (!p) throw new Oops(404, 'not_found');
      await audit(t, req.viewer.userId, 'paper.remove', 'paper', req.params.id, p);
    });
    return myPapers(db, req.viewer.pressId);
  });

  app.get('/api/admin/papers', { preHandler: only('admin') }, () => listChecks(db));

  app.post('/api/admin/papers/:id/decision', { preHandler: only('admin'), schema: { ...id, body: obj({ status: { enum: ['ok', 'no'] } }) } }, async (req) => {
    await db.tx(async (t) => {
      const [p] = await t.query(`update press_papers set status = $1::application_status, decided_by = $2, decided_at = now() where id = $3 and status = 'wait' returning id`, [req.body.status, req.viewer.userId, req.params.id]);
      if (!p) throw new Oops(409, 'already_decided');
      await audit(t, req.viewer.userId, 'paper.decide', 'paper', req.params.id, req.body);
    });
    return listChecks(db);
  });
}
