// Plain Node tests for the logic that does not need a phone: prices, places, the WhatsApp message, and the cart rules.
//   npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARRANGE, addLine, parcels, reconcile, setLineQty } from './cart-logic.ts';
import { fmtDistance, intlPhone, money, placeOf, stockText, timeLeft, whereIs } from './format.ts';
import type { CartLine, Courier } from './types.ts';
import { waBook, waBulk, waCart, waLink } from './whatsapp.ts';

const line = (o: Partial<CartLine> = {}): Omit<CartLine, 'qty'> => ({
  variantId: 1, productId: 10, slug: 'moringa-powder-limbe', name: 'Moringa Powder', label: '500g', price: 8000, image: null, origin: 'Blantyre',
  area: 'Limbe', ref: 'AHM-0010', couriers: [1, 2], note: null, stock: 5, ...o,
});

test('money is written the same on every phone', () => {
  assert.equal(money(21000), 'MK 21,000');
  assert.equal(money(1234567), 'MK 1,234,567');
  assert.equal(money(0), 'MK 0');
  assert.equal(money('950'), 'MK 950');
  assert.equal(money(12.6), 'MK 13');
});

test('phone numbers become the form WhatsApp wants', () => {
  assert.equal(intlPhone('0990852332'), '265990852332');
  assert.equal(intlPhone('+265 990 852 332'), '265990852332');
  assert.equal(waLink('0990852332', 'Hi there'), 'https://wa.me/265990852332?text=Hi%20there');
});

test('a place is said once, and distances are worded for shoppers', () => {
  assert.equal(placeOf({ area: 'Machinjiri, Area 3', origin: 'Blantyre' }), 'Machinjiri, Area 3, Blantyre');
  assert.equal(placeOf({ area: 'Thyolo', origin: 'Thyolo' }), 'Thyolo');
  assert.equal(placeOf({ area: null, origin: 'Zomba' }), 'Zomba');
  assert.equal(fmtDistance({ km: 0, approx: false }), 'Under 1 km away');
  assert.equal(fmtDistance({ km: 4.5, approx: false }), '4.5 km away');
  assert.equal(fmtDistance({ km: 10, approx: true }), 'About 10 km away');
  assert.equal(fmtDistance(null), '');
});

test('the cart message matches the website, with the ref and area on each line', () => {
  const url = waCart(
    '0990852332',
    [
      { origin: 'Blantyre', items: [{ name: 'Chilli Powder (Tsabola)', label: '1kg', qty: 2, price: 18000, ref: 'AHM-0040', area: 'Machinjiri, Area 3' }], courier: { name: 'CTS courier' } },
      { origin: 'Zomba', items: [{ name: 'Moringa Powder', label: '500g', qty: 1, price: 6500, ref: 'AHM-0043', area: 'Matawale' }], courier: null },
    ],
    42500,
    { name: 'Aisha', district: 'Lilongwe', area: 'Area 25', notes: 'Call first' }
  );
  const text = decodeURIComponent(url.split('?text=')[1]);
  assert.ok(url.startsWith('https://wa.me/265990852332?text='));
  assert.match(text, /^Hello Abdul's Halaal Market, I would like to order:/);
  assert.match(text, /Dispatched from Blantyre\n1\. Chilli Powder \(Tsabola\) \(1kg\) x2 = MK 36,000 \[AHM-0040, Machinjiri, Area 3\]\nDelivery: CTS courier/);
  assert.match(text, /Dispatched from Zomba\n2\. Moringa Powder \(500g\) x1 = MK 6,500 \[AHM-0043, Matawale\]\nDelivery: to be arranged with you/);
  assert.match(text, /Total: MK 42,500 \(delivery cost not included\)/);
  assert.match(text, /Name: Aisha\nDistrict: Lilongwe\nArea: Area 25\nNotes: Call first/);
  assert.match(text, /Please confirm availability, delivery cost and how to pay\.$/);
});

test('one offer and bulk enquiries carry the ref', () => {
  const one = decodeURIComponent(waBook('0990852332', 'Urea', '50kg bag', 95000, 'Limbe, Blantyre', 'AHM-0045').split('?text=')[1]);
  assert.match(one, /order: Urea \(50kg bag\), MK 95,000, dispatched from Limbe, Blantyre \[AHM-0045\]\./);
  assert.match(decodeURIComponent(waBulk('0990852332', 'Urea', 'AHM-0045', 'Limbe, Blantyre').split('?text=')[1]), /bulk price for Urea \[AHM-0045\], dispatched from Limbe, Blantyre\.\n\nQuantity: $/);
});

test('adding to the cart merges the same option and never goes over stock', () => {
  let c = addLine([], line(), 2);
  c = addLine(c, line(), 2);
  assert.equal(c.length, 1);
  assert.equal(c[0].qty, 4);
  c = addLine(c, line(), 5);
  assert.equal(c[0].qty, 5); // stock is 5
  assert.equal(setLineQty(c, 1, 99)[0].qty, 5);
  assert.equal(setLineQty(c, 1, 0)[0].qty, 1);
  assert.equal(addLine(c, line({ variantId: 2, label: '1kg' })).length, 2);
});

test('a saved cart is checked against the live shop', () => {
  const lines: CartLine[] = [
    { ...line(), qty: 3 },
    { ...line({ variantId: 2, label: '1kg', price: 15000 }), qty: 1 },
    { ...line({ variantId: 3, name: 'Gone Thing' }), qty: 1 },
  ];
  const live = [
    { id: 1, price: 8500, stock: 2, origin: 'Blantyre', area: 'Limbe', couriers: [1] },
    { id: 2, price: 15000, stock: 0, origin: 'Blantyre', area: 'Limbe', couriers: [1] },
  ];
  const out = reconcile(lines, live);
  assert.equal(out.lines.length, 1);
  assert.equal(out.lines[0].qty, 2); // only 2 left
  assert.equal(out.lines[0].price, 8500);
  assert.deepEqual(out.lines[0].couriers, [1]);
  assert.equal(out.messages.length, 4); // reduced, new price, sold out, no longer sold
  assert.match(out.messages.join(' '), /only 2 left/);
  assert.match(out.messages.join(' '), /price is now MK 8,500/);
});

test('parcels: one per dispatch district, and only couriers that carry everything and reach the shopper', () => {
  const couriers: Courier[] = [
    { id: 1, name: 'CTS courier', districts: ['Lilongwe', 'Zomba'] },
    { id: 2, name: 'Speed courier', districts: ['Lilongwe'] },
    { id: 3, name: 'Smart courier', districts: ['Karonga'] },
  ];
  const lines: CartLine[] = [
    { ...line({ couriers: [1, 2] }), qty: 1 },
    { ...line({ variantId: 2, origin: 'Blantyre', couriers: [1] }), qty: 1 },
    { ...line({ variantId: 3, origin: 'Zomba', couriers: [3] }), qty: 1 },
  ];
  const p = parcels(lines, 'Lilongwe', couriers, {});
  assert.deepEqual(p.map((x) => x.origin), ['Blantyre', 'Zomba']);
  assert.deepEqual(p[0].offers.map((c) => c.name), ['CTS courier']); // Speed does not carry the second item
  assert.equal(p[0].courier?.name, 'CTS courier'); // the first is chosen until the shopper picks
  assert.equal(p[1].offers.length, 0); // Smart does not deliver to Lilongwe
  assert.equal(p[1].courier, null);
  assert.equal(parcels(lines, 'Lilongwe', couriers, { Blantyre: ARRANGE })[0].courier, null); // "arrange with us"
  assert.equal(parcels(lines, '', couriers, {})[0].offers.length, 0); // no district yet
});

test('stock is said plainly, and a reservation shows how long is left', () => {
  assert.equal(stockText(0), 'Out of stock');
  assert.equal(stockText(3), 'Only 3 left');
  assert.equal(stockText(5), 'Only 5 left');
  assert.equal(stockText(6), 'In stock');
  const now = Date.parse('2026-12-24T10:00:00Z');
  assert.equal(timeLeft('2026-12-26T14:00:00Z', now), '2 days 4 hours left');
  assert.equal(timeLeft('2026-12-24T15:00:00Z', now), '5 hours left');
  assert.equal(timeLeft('2026-12-24T10:20:00Z', now), 'less than an hour left');
  assert.equal(timeLeft('2026-12-24T09:00:00Z', now), 'ended');
});

test('a warehouse is told apart by its area within a district', () => {
  assert.equal(whereIs({ area: 'Kanengo', district: 'Lilongwe' }), 'Kanengo, Lilongwe');
  assert.equal(whereIs({ area: null, district: 'Blantyre' }), 'Blantyre');
});
