import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import Fastify from 'fastify';
import compress from '@fastify/compress';
import cookie from '@fastify/cookie';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import files from '@fastify/static';
import { viewerOf } from './auth.js';
import { Oops } from './errors.js';
import { openFiles } from './files.js';
import account from './routes/account.js';
import admin from './routes/admin.js';
import pictures from './routes/pictures.js';
import presses from './routes/presses.js';
import tenders from './routes/tenders.js';

const hostOf = (url) => {
  try { return new URL(url).host; } catch { return null; }
};
const DIST = fileURLToPath(new URL('../dist/', import.meta.url));

export async function buildApp(db, { logger = true, limit = 300, files: store = openFiles() } = {}) {
  const app = Fastify({
    logger: logger && { level: process.env.LOG_LEVEL ?? 'info', redact: ['req.headers.cookie'] },
    bodyLimit: 64 * 1024,
    // সামনে কয়টা প্রক্সি আছে। ভুল দিলে অনুরোধের সীমা সবার জন্য এক হয়ে যায় বা কেউ ঠিকানা বানিয়ে পাঠাতে পারে।
    trustProxy: Number(process.env.TRUST_PROXY ?? 0) || false,
  });
  app.decorate('db', db);
  app.decorateRequest('viewer', null);
  app.removeContentTypeParser('text/plain');

  app.setErrorHandler((e, req, reply) => {
    if (e instanceof Oops) return reply.code(e.status).send({ error: e.code });
    if (e.validation) return reply.code(400).send({ error: 'invalid', field: e.validation[0]?.instancePath.slice(1) || e.validation[0]?.params?.missingProperty });
    if (e.statusCode === 413 && req.routeOptions.config?.tooBig) return reply.code(413).send({ error: req.routeOptions.config.tooBig });
    if (e.statusCode === 429) return reply.code(429).send({ error: 'slow_down' });
    if (e.statusCode >= 400 && e.statusCode < 500) return reply.code(e.statusCode).send({ error: 'invalid' });
    req.log.error(e);
    return reply.code(500).send({ error: 'server' });
  });

  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"], imgSrc: ["'self'", 'data:'], fontSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"], objectSrc: ["'none'"], frameAncestors: ["'none'"], formAction: ["'self'"], baseUri: ["'self'"], upgradeInsecureRequests: null,
      },
    },
  });
  await app.register(compress);
  await app.register(cookie);
  // Cloudflare-এর পেছনের হোস্টে (যেমন Render) আসল ঠিকানা থাকে cf-connecting-ip হেডারে, প্রক্সির সংখ্যা সেখানে বদলায়
  const ipHeader = process.env.CLIENT_IP_HEADER?.toLowerCase();
  await app.register(rateLimit, { max: limit, timeWindow: '1 minute', keyGenerator: (req) => (ipHeader && req.headers[ipHeader]) || req.ip });

  // live: সার্ভার চলছে কি না, হোস্ট বারবার দেখে। health: ডাটাবেজসহ সব ঠিক কি না।
  app.get('/api/live', { config: { rateLimit: false } }, async () => ({ ok: true }));

  app.get('/api/health', { config: { rateLimit: false } }, async () => {
    await db.query('select 1 as up');
    return { ok: true };
  });

  await app.register(async (api) => {
    api.addHook('onRequest', async (req, reply) => {
      reply.header('cache-control', 'no-store');
      // অন্য সাইট থেকে কেউ যেন আপনার নামে কিছু পাঠাতে না পারে
      if (!['GET', 'HEAD'].includes(req.method)) {
        const from = req.headers.origin;
        if (req.headers['sec-fetch-site'] === 'cross-site' || (from && hostOf(from) !== req.host)) throw new Oops(403, 'not_allowed');
      }
      req.viewer = await viewerOf(db, req);
    });
    await api.register(account);
    await api.register(tenders);
    await api.register(pictures, { files: store });
    await api.register(presses);
    await api.register(admin);
  });

  // তৈরি করা সাইট থাকলে একই সার্ভার সেটাও দেখায়
  const site = existsSync(`${DIST}index.html`);
  if (site) {
    await app.register(files, {
      root: DIST, cacheControl: false,
      setHeaders: (res, path) => res.header('cache-control', path.includes('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache'),
    });
  }
  app.setNotFoundHandler((req, reply) => {
    if (site && req.method === 'GET' && !req.url.startsWith('/api/') && !req.url.startsWith('/assets/')) return reply.sendFile('index.html');
    return reply.code(404).send({ error: 'not_found' });
  });

  return app;
}
