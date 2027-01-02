export type Variant = { id: number; label: string; price: number; stock: number };
export type Distance = { km: number; approx: boolean } | null;

// One supplier's version of something. Supplier names and exact pins never reach the app.
export type Offer = {
  id: number; slug: string; item_slug: string; ref: string; name: string; subtitle: string | null; image_url: string | null;
  is_deal: boolean; origin: string; area: string | null; note: string | null; category: string; farm: boolean;
  couriers: number[]; variants: Variant[]; distance: Distance;
  warehouse: { id: number; name: string; district: string; area: string | null; address: string | null; maps_url: string | null } | null; // beta testers only, when AHM holds the stock
};

// One card in the shop: every offer with the same name is one item.
export type Item = {
  slug: string; name: string; category: string; offers: number; price_from: number; price_to: number; in_stock: boolean;
  is_deal: boolean; image_url: string | null; offer_slug: string; districts: string[];
  nearest: { origin: string; area: string | null; distance: Distance } | null;
  offer: Offer | null; // set when the item has a single offer
};
export type ItemsPage = { near: boolean; sort: string; total: number; items: Item[] };

export type ItemDetail = {
  slug: string; name: string; category: string; category_name: string; total: number; near: boolean; sort: string;
  districts: { name: string; count: number }[]; sizes: { label: string; count: number }[]; offers: Offer[];
};

export type OtherOffer = {
  id: number; slug: string; ref: string; subtitle: string | null; image_url: string | null; origin: string; area: string | null;
  price_from: number; in_stock: boolean; distance: Distance;
};
export type Product = Offer & {
  description: string | null; category_name: string; images: string[]; item: { slug: string; offers: number }; others: OtherOffer[];
};

export type Category = { id: number; name: string; slug: string; image_url: string | null; is_farm: boolean; is_snacks: boolean; offers: number };
export type Place = { district: string; offers: number };
export type Courier = { id: number; name: string; districts: string[] };
export type ShopConfig = {
  name: string; districts: string[]; couriers: Courier[]; hasDeals: boolean; hasFarm: boolean; hasSnacks: boolean; reservationsForAll: boolean; whatsapp: string; phone: string; email: string;
  social: { facebook: string; whatsappGroup: string; tiktok: string };
};
export type Profile = { id: number; name: string; phone: string; district: string | null; area: string | null; beta: boolean; can_reserve: boolean };

export type Warehouse = { id: number; name: string; district: string; area: string | null; maps_url: string | null; address: string | null; phone: string | null; hours: string | null };

export type ReservationQuote = {
  qty: number; days: number; item_total: number; by_value: number; by_units: number; min_fee: number; fee: number; rate_pct: number; unit_fee: number;
  per_unit: number; max_days: number; available: number; name: string; label: string;
};
export type Reservation = {
  id: number; code: string; status: 'active' | 'expired' | 'cancelled' | 'fulfilled'; qty: number; days: number; fee: number; starts_at: string; expires_at: string;
  payment_ref: string | null; item: { name: string; label: string; slug: string; image_url: string | null; origin: string; area: string | null };
  warehouse: { name: string; area: string | null; district: string; maps_url: string | null } | null;
};

export type PurchaseQuote = {
  name: string; label: string; qty: number; unit_price: number; item_total: number; logistics_fee: number; total: number; eta_days: number;
  from: Warehouse; to: Warehouse; same_warehouse: boolean; use_by: string | null;
};
export type PurchaseStatus = 'paid' | 'in_transit' | 'ready' | 'collected' | 'cancelled';
export type Purchase = {
  id: number; code: string; status: PurchaseStatus; created_at: string;
  item: { name: string; label: string; subtitle: string | null; slug: string; image_url: string | null; ref: string; place: string };
  qty: number; unit_price: number; item_total: number; logistics_fee: number; total: number;
  from_warehouse: { name: string; district: string; area: string | null }; collect_warehouse: Warehouse;
  collector: { name: string; phone: string | null } | null; buyer: { name: string; phone: string };
  pickup_code: string; qr: string; payment: { method: string; reference: string; amount: number };
  eta_at: string | null; ready_at: string | null; collected_at: string | null; collected_by: string | null; collect_by: string | null; collection_days: number;
  events: { status: string; note: string | null; created_at: string }[];
};

export type Filters = { sort: string; district: string; reach: string; instock: boolean; min: string; max: string };
export const NO_FILTERS: Filters = { sort: '', district: '', reach: '', instock: false, min: '', max: '' };

export type CartLine = {
  variantId: number; productId: number; slug: string; name: string; label: string; price: number; image: string | null;
  origin: string; area: string | null; ref: string; couriers: number[]; note: string | null; stock: number; qty: number;
};

export type ProductRequest = { id: number; kind: 'product' | 'bulk'; item: string; qty: number | null; unit: string | null; status: 'new' | 'looking' | 'found' | 'unavailable' | 'closed'; reply: string | null };
export type BuyingPost = { id: number; item: string; price: number; unit: string; qty_wanted: string | null; location: string | null; details: string | null; closes_on: string | null };
export type BuyingBoard = { posts: BuyingPost[]; offers: { id: number; item: string; qty: number; unit: string; status: string; reply: string | null }[]; alerts: boolean };
export type Inbox = { unread: number; items: { id: number; title: string; body: string; path: string | null; read: boolean; created_at: string }[] };
