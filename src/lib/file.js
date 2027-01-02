// কাগজের ফাইল পাঠানোর আগে তৈরি করা
const MAX = 3 * 1024 * 1024;
const SIDE = 2000; // ফোনের বড় ছবি এর চেয়ে বড় হলে ছোট করা হয়, লেখা তবু পড়া যায়

async function shrink(file) {
  const img = await createImageBitmap(file).catch(() => { throw new Error('bad_file'); });
  const k = Math.min(1, SIDE / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  const g = c.getContext('2d');
  g.fillStyle = 'white';
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((done) => { c.toBlob(done, 'image/jpeg', 0.82); });
}

// base64 লেখা ফেরত দেয়
export async function packFile(file) {
  const body = file.type.startsWith('image/') ? await shrink(file) : file;
  if (body.size > MAX) throw new Error('big_file');
  return new Promise((done, fail) => {
    const r = new FileReader();
    r.onload = () => done(r.result.slice(r.result.indexOf(',') + 1));
    r.onerror = () => fail(new Error('bad_file'));
    r.readAsDataURL(body);
  });
}
