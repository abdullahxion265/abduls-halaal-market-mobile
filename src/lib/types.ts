export type Variant = { id: number; label: string; price: number; stock: number };
export type Distance = { km: number; approx: boolean } | null;

// One supplier's version of something. Supplier names and exact pins never reach the app.
export type Offer = {
  id: number; slug: string; item_slug: string; ref: string; name: string; subtitle: string | null; image_url: string | null;
  is_deal: boolean; origin: string; area: string | null; note: string | null; category: string; farm: boolean;
  couriers: number[]; variants: Variant[]; distance: Distance;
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

export type Category = { id: number; name: string; slug: string; image_url: string | null; is_farm: boolean; offers: number };
export type Place = { district: string; offers: number };
export type Courier = { id: number; name: string; districts: string[] };
export type ShopConfig = {
  name: string; districts: string[]; couriers: Courier[]; hasDeals: boolean; hasFarm: boolean; whatsapp: string; phone: string; email: string;
  social: { facebook: string; whatsappGroup: string; tiktok: string };
};
export type Profile = { id: number; name: string; phone: string; district: string | null; area: string | null };

export type Filters = { sort: string; district: string; reach: string; instock: boolean; min: string; max: string };
export const NO_FILTERS: Filters = { sort: '', district: '', reach: '', instock: false, min: '', max: '' };

export type CartLine = {
  variantId: number; productId: number; slug: string; name: string; label: string; price: number; image: string | null;
  origin: string; area: string | null; ref: string; couriers: number[]; note: string | null; stock: number; qty: number;
};
