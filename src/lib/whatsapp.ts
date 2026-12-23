import { intlPhone, money } from './format.ts';

export const waLink = (number: string, text?: string) =>
  `https://wa.me/${intlPhone(number)}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

// One offer, straight to WhatsApp. The ref (AHM-0012) tells the shop which supplier's offer it is.
export const waBook = (number: string, name: string, label: string, price: number, place: string, ref: string) =>
  waLink(
    number,
    `Hello Abdul's Halaal Market, I would like to order: ${name}${label ? ` (${label})` : ''}${price ? `, ${money(price)}` : ''}${place ? `, dispatched from ${place}` : ''}${ref ? ` [${ref}]` : ''}. Please confirm availability, delivery options and cost.`
  );

export const waBulk = (number: string, name: string, ref: string, place: string) =>
  waLink(number, `Hello Abdul's Halaal Market, I would like a bulk price for ${name} [${ref}], dispatched from ${place}.\n\nQuantity: `);

export const waBulkGeneral = (number: string) =>
  waLink(number, "Hello Abdul's Halaal Market, I would like a bulk price for farm inputs.\n\nProduct:\nQuantity:\nMy district:");

export type Parcel = {
  origin: string;
  items: { name: string; label: string; qty: number; price: number; ref?: string; area?: string | null }[];
  courier: { name: string } | null;
};

// The whole cart as one ready-to-send WhatsApp message. Same wording as the website.
export const waCart = (
  number: string,
  parcels: Parcel[],
  total: number,
  who: { name?: string; district?: string; area?: string; notes?: string } = {}
) => {
  let n = 0;
  const body = parcels.flatMap((g) => [
    `Dispatched from ${g.origin}`,
    ...g.items.map((i) => `${++n}. ${i.name} (${i.label}) x${i.qty} = ${money(i.price * i.qty)}${i.ref ? ` [${i.ref}${i.area ? `, ${i.area}` : ''}]` : ''}`),
    `Delivery: ${g.courier ? g.courier.name : 'to be arranged with you'}`,
    '',
  ]);
  const extra = [
    who.name?.trim() && `Name: ${who.name.trim()}`,
    who.district && `District: ${who.district}`,
    who.area?.trim() && `Area: ${who.area.trim()}`,
    who.notes?.trim() && `Notes: ${who.notes.trim()}`,
  ].filter(Boolean) as string[];
  return waLink(
    number,
    [
      "Hello Abdul's Halaal Market, I would like to order:",
      '',
      ...body,
      `Total: ${money(total)} (delivery cost not included)`,
      ...(extra.length ? ['', ...extra] : []),
      '',
      'Please confirm availability, delivery cost and how to pay.',
    ].join('\n')
  );
};
