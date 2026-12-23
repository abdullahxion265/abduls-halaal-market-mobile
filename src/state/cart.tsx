import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { getVariants } from '@/lib/api';
import { addLine, reconcile, setLineQty } from '@/lib/cart-logic';
import { getJSON, setJSON } from '@/lib/storage';
import type { CartLine } from '@/lib/types';

type Contact = { name: string; district: string; area: string };
type Ctx = {
  lines: CartLine[];
  ready: boolean;
  add: (line: Omit<CartLine, 'qty'>, qty?: number) => void;
  setQty: (variantId: number, qty: number) => void;
  remove: (variantId: number) => void;
  clear: () => void;
  count: number;
  subtotal: number;
  refresh: () => Promise<void>;
  notice: string;
  dismissNotice: () => void;
  contact: Contact;
  setContact: (c: Partial<Contact>) => void;
};
const CartCtx = createContext<Ctx | null>(null);
export const useCart = () => useContext(CartCtx)!;

const CART_KEY = 'ahm_cart';
const CONTACT_KEY = 'ahm_cust';

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [contact, setContactState] = useState<Contact>({ name: '', district: '', area: '' });
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState('');
  const ref = useRef(lines);
  ref.current = lines;

  useEffect(() => {
    Promise.all([getJSON<CartLine[]>(CART_KEY, []), getJSON<Contact>(CONTACT_KEY, { name: '', district: '', area: '' })]).then(([l, c]) => {
      setLines(l);
      setContactState(c);
      setReady(true);
    });
  }, []);
  useEffect(() => { if (ready) setJSON(CART_KEY, lines); }, [lines, ready]);
  useEffect(() => { if (ready) setJSON(CONTACT_KEY, contact); }, [contact, ready]);

  // Re-checks the saved cart against the live shop: current prices, stock, and things that were removed.
  const refresh = useCallback(async () => {
    const cur = ref.current;
    if (!cur.length) return;
    try {
      const live = await getVariants(cur.map((i) => i.variantId));
      const out = reconcile(cur, live);
      if (JSON.stringify(out.lines) !== JSON.stringify(cur)) setLines(out.lines);
      if (out.messages.length) setNotice(out.messages.join(' '));
    } catch {
      // offline: keep what is saved
    }
  }, []);

  const value = useMemo<Ctx>(() => ({
    lines, ready, notice, contact,
    add: (line, qty = 1) => setLines((p) => addLine(p, line, qty)),
    setQty: (id, qty) => setLines((p) => setLineQty(p, id, qty)),
    remove: (id) => setLines((p) => p.filter((x) => x.variantId !== id)),
    clear: () => setLines([]),
    count: lines.reduce((n, x) => n + x.qty, 0),
    subtotal: lines.reduce((n, x) => n + x.price * x.qty, 0),
    refresh,
    dismissNotice: () => setNotice(''),
    setContact: (c) => setContactState((p) => ({ ...p, ...c })),
  }), [lines, ready, notice, contact, refresh]);

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}
