import { createContext, useContext, useEffect } from 'react';
import { daysLeft } from '../lib/format';

export const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

export const bidUnit = (b) => b.paper + b.print + b.finish + b.delivery;
export const isOpen = (t) => t.status === 'open' && daysLeft(t.deadline) >= 0;

// পাতা যা দেখাবে সেটা আনতে বলে: 'open', 'company' + id, 'tender' + id, 'work', 'listings' বা 'queue'।
// ফেরত দেয় 'loading', 'ready', 'missing' বা 'error'। ডেমোতে সব আগে থেকেই আছে।
export function useLoad(kind, id = '') {
  const { load, loads } = useStore();
  useEffect(() => {
    load(kind, id);
  }, [load, kind, id]);
  return loads[`${kind}:${id}`] ?? 'loading';
}
