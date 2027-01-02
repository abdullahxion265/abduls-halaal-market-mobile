// Small pure helpers shared by the screens. No React Native imports, so they can be tested with plain Node.

// "MK 21,000". Written by hand rather than toLocaleString, which is not the same on every phone.
export const money = (n: number | string) =>
  `MK ${String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;

// Malawi numbers: 0999123456 or +265999123456 become 265999123456, the form wa.me wants.
export const intlPhone = (p: string) => {
  const d = String(p || '').replace(/\D/g, '');
  return d.startsWith('0') ? `265${d.slice(1)}` : d;
};

// "Machinjiri, Area 3, Blantyre". When the area is only the district's name it is said once.
export const placeOf = (o: { area?: string | null; origin?: string | null }) =>
  [o.area && o.area.trim().toLowerCase() !== String(o.origin || '').toLowerCase() ? o.area : '', o.origin].filter(Boolean).join(', ');

// A warehouse's spot: "Kanengo, Lilongwe".
export const whereIs = (w: { area?: string | null; district: string }) => [w.area, w.district].filter(Boolean).join(', ');

// The shop sends { km, approx }. Without an exact pin the distance is to the middle of the district.
export const fmtDistance = (d: { km: number; approx: boolean } | null | undefined) =>
  !d ? '' : d.approx ? `About ${d.km} km away` : d.km === 0 ? 'Under 1 km away' : `${d.km} km away`;

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// How a shopper is told what is left. Exact counts are only shown when it is running low.
export const stockText = (stock: number) => (stock < 1 ? 'Out of stock' : stock <= 5 ? `Only ${stock} left` : 'In stock');

export const fmtDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
export const fmtDateTime = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';

// "2 days 4 hours left", "5 hours left", "ended"
export const timeLeft = (iso: string, now = Date.now()) => {
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return 'ended';
  const h = Math.floor(ms / 3600000);
  const d = Math.floor(h / 24);
  return d >= 1 ? `${plural(d, 'day')} ${h % 24 ? `${plural(h % 24, 'hour')} ` : ''}left` : h >= 1 ? `${plural(h, 'hour')} left` : 'less than an hour left';
};
