import { money } from './format.ts';
import type { CartLine, Courier } from './types.ts';

export const ARRANGE = 'arrange';

export function addLine(lines: CartLine[], line: Omit<CartLine, 'qty'>, qty = 1): CartLine[] {
  const max = line.stock ?? 99;
  const i = lines.findIndex((x) => x.variantId === line.variantId);
  if (i < 0) return [...lines, { ...line, qty: Math.min(qty, max) }];
  const next = [...lines];
  next[i] = { ...next[i], ...line, qty: Math.min(next[i].qty + qty, max) };
  return next;
}

export const setLineQty = (lines: CartLine[], variantId: number, qty: number) =>
  lines.map((x) => (x.variantId === variantId ? { ...x, qty: Math.max(1, Math.min(qty, x.stock ?? 99)) } : x));

type Live = { id: number; price: number; stock: number; origin: string; area: string | null; couriers: number[] };

// Checks a saved cart against the live shop: current prices and stock, and things that are gone.
export function reconcile(lines: CartLine[], live: Live[]) {
  const byId = new Map(live.map((v) => [v.id, v]));
  const messages: string[] = [];
  const next: CartLine[] = [];
  for (const i of lines) {
    const v = byId.get(i.variantId);
    if (!v || v.stock < 1) {
      messages.push(`${i.name} (${i.label}) is no longer available and was removed.`);
      continue;
    }
    let qty = i.qty;
    if (qty > v.stock) {
      qty = v.stock;
      messages.push(`${i.name} (${i.label}): only ${v.stock} left, so the quantity was reduced.`);
    }
    if (v.price !== i.price) messages.push(`${i.name} (${i.label}): the price is now ${money(v.price)}.`);
    next.push({ ...i, price: v.price, stock: v.stock, qty, origin: v.origin, area: v.area, couriers: v.couriers });
  }
  return { lines: next, messages };
}

// One parcel per dispatch district. A courier is offered only if it carries every item in the parcel and delivers
// to the shopper's district. choice maps a dispatch district to a courier id, or ARRANGE for "arrange with us".
export function parcels(lines: CartLine[], district: string, couriers: Courier[], choice: Record<string, number | string>) {
  const by = new Map<string, CartLine[]>();
  for (const i of lines) {
    const k = i.origin || 'Other';
    by.set(k, [...(by.get(k) || []), i]);
  }
  return [...by].map(([origin, items]) => {
    const offers = district ? couriers.filter((c) => c.districts.includes(district) && items.every((i) => (i.couriers || []).includes(c.id))) : [];
    const want = choice[origin];
    const courier = want === ARRANGE ? null : offers.find((c) => c.id === want) || offers[0] || null;
    return { origin, items, offers, courier };
  });
}
