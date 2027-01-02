// মূল টেন্ডারের লিংক। শুধু সাধারণ ওয়েব ঠিকানা চলে, তাই কেউ javascript: বা পাসওয়ার্ডসহ লিংক বসাতে পারে না।
// "united.com.bd/tender" লিখলে সামনে https:// বসে। ঠিক না হলে null।
export function webLink(text) {
  const s = String(text ?? '').trim();
  try {
    const u = new URL(/^[a-z][a-z\d+.-]*:/i.test(s) && !/^[^/]+:\d+(\/|$)/.test(s) ? s : `https://${s}`);
    return /^https?:$/.test(u.protocol) && u.hostname.includes('.') && !u.username && !u.password && u.href.length <= 2000 ? u.href : null;
  } catch {
    return null;
  }
}
export const siteOf = (url) => new URL(url).hostname.replace(/^www\./, '');
