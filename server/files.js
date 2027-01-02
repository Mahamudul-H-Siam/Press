// ছবির আসল ফাইল কোথায় থাকে। S3-এর মতো স্টোরেজের ঠিকানা দেওয়া থাকলে সেখানে (Neon Object Storage, AWS, Cloudflare R2),
// না থাকলে (শুধু নিজের কম্পিউটারে) একটা ফোল্ডারে।
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { AwsClient } from 'aws4fetch';
import { Oops } from './errors.js';

const LINK_SECONDS = 300;

function bucket({ endpoint, region, accessKeyId, secretAccessKey, name }) {
  const aws = new AwsClient({ accessKeyId, secretAccessKey, region, service: 's3', retries: 2 });
  const at = (key) => `${endpoint.replace(/\/+$/, '')}/${name}/${key}`;
  const send = async (key, init) => {
    const res = await aws.fetch(at(key), { ...init, signal: AbortSignal.timeout(90000) });
    await res.arrayBuffer();
    if (!res.ok) throw new Error(`picture storage answered ${res.status} to ${init.method}`);
  };
  return {
    put: (key, body, mime) => send(key, { method: 'PUT', body, headers: { 'content-type': mime } }),
    remove: (key) => send(key, { method: 'DELETE' }),
    // বড় ফাইল সার্ভার হয়ে যায় না। অল্প সময়ের লিংক দিয়ে সোজা স্টোরেজ থেকে নামে।
    link: async (key) => (await aws.sign(`${at(key)}?X-Amz-Expires=${LINK_SECONDS}`, { method: 'GET', aws: { signQuery: true } })).url,
  };
}

const folder = (dir) => ({
  put: async (key, body) => { await mkdir(dir, { recursive: true }); await writeFile(join(dir, key), body); },
  remove: (key) => rm(join(dir, key), { force: true }),
  read: (key) => readFile(join(dir, key)),
});

const missing = async () => { throw new Oops(503, 'no_picture_store'); };

export function openFiles({ env = process.env, dir = '.data/pictures' } = {}) {
  const s3 = { endpoint: env.AWS_ENDPOINT_URL_S3, region: env.AWS_REGION, accessKeyId: env.AWS_ACCESS_KEY_ID, secretAccessKey: env.AWS_SECRET_ACCESS_KEY, name: env.PICTURES_BUCKET };
  if (Object.values(s3).every(Boolean)) return bucket(s3);
  // ভাড়ার সার্ভারের ডিস্ক প্রতি আপডেটে মুছে যায়, তাই সেখানে ফোল্ডারে রাখা হয় না
  if (env.NODE_ENV === 'production') return { put: missing, remove: missing, read: missing };
  return folder(dir);
}
