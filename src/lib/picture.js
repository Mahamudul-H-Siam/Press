// টেন্ডারের ছবির নিয়ম। সার্ভার আর ব্রাউজার দুজনেই এখান থেকে পড়ে।
export const LONG_SIDE = 5120; // 5K: লম্বা দিকে অন্তত এত পিক্সেল
export const MAX_BYTES = 40 * 1024 * 1024;
export const MAX_PIXELS = 62e6; // এর বড় ছবি খুলতে সার্ভারের মেমরি কুলায় না
export const MOST = 30; // এক টেন্ডারে সবচেয়ে বেশি কয়টা
export const TYPES = ['image/jpeg', 'image/png'];

export const sizeProblem = (width, height) => (Math.max(width, height) < LONG_SIDE ? 'small_picture' : width * height > MAX_PIXELS ? 'big_picture' : null);

const SMALL = 480;
// পাঠানোর আগে ব্রাউজারেই মাপ দেখে নেয়, যাতে ছোট ছবি আপলোডে সময় নষ্ট না হয়।
// ফেরত দেয় মাপ আর পাতায় দেখানোর ছোট কপি। সমস্যা হলে problem-এ ভুলের কোড।
export async function readPicture(file) {
  const out = { key: crypto.randomUUID(), file, name: file.name };
  if (!TYPES.includes(file.type)) return { ...out, problem: 'bad_picture' };
  if (file.size > MAX_BYTES) return { ...out, problem: 'big_picture' };
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const { naturalWidth: width, naturalHeight: height } = img;
    const problem = sizeProblem(width, height);
    if (problem) return { ...out, width, height, problem };
    const k = SMALL / Math.max(width, height);
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(width * k));
    c.height = Math.max(1, Math.round(height * k));
    const g = c.getContext('2d');
    g.fillStyle = 'white';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    return { ...out, width, height, preview: c.toDataURL('image/jpeg', 0.8) };
  } catch {
    return { ...out, problem: 'bad_picture' };
  } finally {
    URL.revokeObjectURL(url);
  }
}
