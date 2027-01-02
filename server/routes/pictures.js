import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { MAX_BYTES, MOST, TYPES, sizeProblem } from '../../src/lib/picture.js';
import { audit, only } from '../auth.js';
import { Oops } from '../errors.js';
import { oneTender, pictureFor } from '../queries.js';
import { clean, obj, text } from '../schema.js';
import { code, owned } from './tenders.js';

const PREVIEW = 1200;
const AT_ONCE = 2; // একসাথে কয়টা ছবি নেওয়া হয়। প্রতিটা পুরোটা মেমরিতে থাকে, ছোট সার্ভারে এর বেশি কুলায় না।
const id = { params: obj({ id: { type: 'integer', minimum: 1, maximum: Number.MAX_SAFE_INTEGER } }) };

// ছবি কম মেমরিতে খোলার সেটিং
sharp.concurrency(1);
sharp.cache(false);

// ছবি খোলা হয় একবারে একটা। সবচেয়ে বড় ছবিতে প্রায় ২৫০ এমবি মেমরি লাগে, আর বিনা খরচের সার্ভারে মোট ৫১২।
let line = Promise.resolve();
const inTurn = (fn) => {
  const mine = line.then(fn);
  line = mine.catch(() => {});
  return mine;
};

// ফাইলের নাম বা ব্রাউজারের কথা না ধরে ছবিটা নিজে খুলে মাপা হয়
async function inspect(body) {
  try {
    const img = sharp(body, { limitInputPixels: false });
    const m = await img.metadata();
    const mime = `image/${m.format}`;
    if (!TYPES.includes(mime)) throw new Oops(400, 'bad_picture');
    const turned = m.orientation > 1; // ফোনের ছবি কাত হয়ে সেভ হতে পারে
    const [width, height] = m.orientation >= 5 ? [m.height, m.width] : [m.width, m.height];
    const problem = sizeProblem(width, height);
    if (problem) throw new Oops(400, problem);
    const preview = await (turned ? img.rotate() : img).resize(PREVIEW, PREVIEW, { fit: 'inside' }).webp({ quality: 78 }).toBuffer();
    return { mime, width, height, preview };
  } catch (e) {
    throw e instanceof Oops ? e : new Oops(400, 'bad_picture');
  }
}

export default async function pictures(app, { files }) {
  const { db } = app;
  let busy = 0;

  // বড় ফাইল পড়ার আগেই দেখা হয় কে পাঠাচ্ছে, টেন্ডারটা তার কি না, আর জায়গা আছে কি না
  const mayAdd = async (req, reply) => {
    await only('buyer', 'admin')(req);
    if (req.viewer.status === 'rejected') throw new Oops(403, 'sent_back');
    await db.tx((t) => room(t, req));
    if (busy >= AT_ONCE) throw new Oops(503, 'busy');
    busy += 1;
    reply.raw.once('close', () => { busy -= 1; });
  };
  const open = async (t, req) => {
    const x = await owned(t, req.viewer, req.params.code);
    if (!x.sealed) throw new Oops(409, 'closed');
    return x;
  };
  const room = async (t, req) => {
    const x = await open(t, req);
    const [c] = await t.query('select count(*)::int as n from tender_pictures where tender_id = $1', [x.id]);
    if (c.n >= MOST) throw new Oops(409, 'many_pictures');
    return x;
  };

  app.addContentTypeParser(TYPES, { parseAs: 'buffer', bodyLimit: MAX_BYTES }, (req, body, done) => done(null, body));

  app.post('/api/tenders/:code/pictures', {
    onRequest: mayAdd,
    bodyLimit: MAX_BYTES,
    config: { rateLimit: { max: 60, timeWindow: '1 minute' }, tooBig: 'big_picture' },
    schema: { ...code, querystring: obj({ name: text(200) }) },
  }, async (req, reply) => {
    if (!Buffer.isBuffer(req.body)) throw new Oops(400, 'bad_picture');
    const { mime, width, height, preview } = await inTurn(() => inspect(req.body));
    const name = clean(req.query).name || 'picture';
    const key = `${randomUUID()}.${mime === 'image/png' ? 'png' : 'jpg'}`;
    await files.put(key, req.body, mime);
    try {
      await db.tx(async (t) => {
        const x = await room(t, req);
        const [p] = await t.query(
          'insert into tender_pictures (tender_id, file_key, name, mime, width, height, bytes, created_by) values ($1, $2, $3, $4, $5, $6, $7, $8) returning id::text as id',
          [x.id, key, name, mime, width, height, req.body.length, req.viewer.userId]);
        await t.query('insert into tender_picture_previews (picture_id, body) values ($1, $2)', [p.id, preview]);
        await audit(t, req.viewer.userId, 'picture.add', 'tender', req.params.code, { picture: p.id, name, width, height });
      });
    } catch (e) {
      await files.remove(key).catch((x) => req.log.warn(x));
      throw e;
    }
    reply.code(201);
    return oneTender(db, req.viewer, req.params.code);
  });

  app.delete('/api/tenders/:code/pictures/:id', {
    preHandler: only('buyer', 'admin'),
    schema: { params: obj({ ...code.params.properties, ...id.params.properties }) },
  }, async (req) => {
    const key = await db.tx(async (t) => {
      const x = await open(t, req);
      const [p] = await t.query('delete from tender_pictures where id = $1 and tender_id = $2 returning file_key as key, name', [req.params.id, x.id]);
      if (!p) throw new Oops(404, 'not_found');
      await audit(t, req.viewer.userId, 'picture.remove', 'tender', req.params.code, { picture: req.params.id, name: p.name });
      return p.key;
    });
    await files.remove(key).catch((e) => req.log.warn(e));
    return oneTender(db, req.viewer, req.params.code);
  });

  app.get('/api/pictures/:id/preview', { schema: id }, async (req, reply) => {
    const p = await pictureFor(db, req.viewer, req.params.id, true);
    if (!p) throw new Oops(404, 'not_found');
    return reply.type('image/webp').header('cache-control', 'private, max-age=3600').send(Buffer.from(p.body));
  });

  // আসল 5K ফাইল, কোম্পানি যেমন দিয়েছে হুবহু তেমন
  app.get('/api/pictures/:id/file', { schema: id }, async (req, reply) => {
    const p = await pictureFor(db, req.viewer, req.params.id);
    if (!p) throw new Oops(404, 'not_found');
    if (files.link) return reply.redirect(await files.link(p.key), 302);
    return reply.type(p.mime).send(await files.read(p.key));
  });
}
