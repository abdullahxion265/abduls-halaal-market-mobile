import { API_URL } from './config';
import type {
  Category, Filters, ItemDetail, ItemsPage, Place, Product, Profile, Purchase, PurchaseQuote, Reservation, ReservationQuote, ShopConfig, Warehouse, BuyingBoard, Inbox, ProductRequest } from './types';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

// The shopper's login, when there is one. Sent with every call so the shop can sort by distance for signed-in shoppers.
let token = '';
export const setApiToken = (t: string) => {
  token = t;
};

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 20000);
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method,
      signal: ctl.signal,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the shop. Check your internet connection and try again.', 0);
  } finally {
    clearTimeout(timer);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError((data as { error?: string }).error || 'Something went wrong. Try again.', res.status);
  return data as T;
}

export type Near = { lat: number; lng: number } | null;

// Builds ?a=1&b=2 and leaves out anything empty.
function qs(params: Record<string, string | number | boolean | undefined | null>, near?: Near) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '' && v !== false) p.set(k, v === true ? '1' : String(v));
  if (near) {
    p.set('lat', String(near.lat));
    p.set('lng', String(near.lng));
  }
  const s = p.toString();
  return s ? `?${s}` : '';
}

export const getConfig = () => request<ShopConfig>('GET', '/api/config');
export const getCategories = () => request<Category[]>('GET', '/api/categories');
export const getPlaces = () => request<Place[]>('GET', '/api/places');
export const getVariants = (ids: number[]) =>
  request<{ id: number; price: number; stock: number; origin: string; area: string | null; couriers: number[] }[]>('GET', `/api/variants?ids=${ids.join(',')}`);
export const getProduct = (slug: string, near: Near) => request<Product>('GET', `/api/products/${encodeURIComponent(slug)}${qs({}, near)}`);

export type ItemsQuery = Partial<Filters> & { category?: string; deal?: boolean; farm?: boolean; snacks?: boolean; q?: string; limit?: number; offset?: number };
export const getItems = ({ instock, ...rest }: ItemsQuery, near: Near) => request<ItemsPage>('GET', `/api/items${qs({ ...rest, instock }, near)}`);
export const getItem = (slug: string, params: Partial<Filters> & { size?: string }, near: Near) =>
  request<ItemDetail>('GET', `/api/items/${encodeURIComponent(slug)}${qs(params, near)}`);

// Optional shopper account
export const register = (b: { name: string; phone: string; password: string; district: string; area: string }) =>
  request<{ token: string; profile: Profile }>('POST', '/api/auth/register', b);
export const login = (b: { phone: string; password: string }) => request<{ token: string; profile: Profile }>('POST', '/api/auth/login', b);
export const getMe = () => request<Profile>('GET', '/api/me');
export const updateMe = (b: { name: string; district: string; area: string }) => request<Profile>('PUT', '/api/me', b);
export const changePassword = (b: { current: string; next: string }) => request<{ token: string }>('PUT', '/api/me/password', b);
export const deleteMe = (b: { password: string }) => request<{ ok: boolean }>('DELETE', '/api/me', b);

// Warehouses, paid reservations (every signed-in shopper) and warehouse purchases (beta)
export const getWarehouses = () => request<Warehouse[]>('GET', '/api/warehouses');
export const reservationQuote = (q: { variantId: number; qty: number; days: number }) =>
  request<ReservationQuote>('GET', `/api/reservations/quote${qs(q)}`);
export const reserve = (b: { variantId: number; qty: number; days: number }) => request<Reservation>('POST', '/api/reservations', b);
export const getReservations = () => request<Reservation[]>('GET', '/api/reservations');
export const cancelReservation = (id: number) => request<{ ok: boolean }>('POST', `/api/reservations/${id}/cancel`, {});
export const purchaseQuote = (q: { variantId: number; qty: number; collectAt: number }) => request<PurchaseQuote>('GET', `/api/purchases/quote${qs(q)}`);
export const buy = (b: { variantId: number; qty: number; collectAt: number; collector?: { name: string; phone: string } }) => request<Purchase>('POST', '/api/purchases', b);
export const getPurchases = () => request<Purchase[]>('GET', '/api/purchases');
export const getPurchase = (id: number | string) => request<Purchase>('GET', `/api/purchases/${id}`);

// Notifications
export type PushRegistration = { token: string; platform: 'android' | 'ios'; district: string; deals: boolean; arrivals: boolean; farm: boolean; appVersion: string };
export const pushRegister = (b: PushRegistration) => request<{ ok: boolean }>('POST', '/api/push/register', b);
export const pushUnregister = (tokenValue: string) => request<{ ok: boolean }>('DELETE', '/api/push/register', { token: tokenValue });
export const pushTest = (tokenValue: string) => request<{ ok: boolean }>('POST', '/api/push/test', { token: tokenValue });

// Requests, the buying board and the inbox
export const getMyRequests = () => request<ProductRequest[]>('GET', '/api/requests');
export const sendRequest = (b: { kind: 'product' | 'bulk'; item: string; qty: string; unit: string; district: string; details: string }) => request<{ ok: boolean }>('POST', '/api/requests', b);
export const getBuying = () => request<BuyingBoard>('GET', '/api/buying');
export const sendOffer = (id: number, b: { qty: number; note: string }) => request<{ ok: boolean }>('POST', `/api/buying/${id}/offers`, b);
export const setBuyAlerts = (on: boolean) => request<{ ok: boolean }>('PUT', '/api/buying/alerts', { on });
export const getInbox = () => request<Inbox>('GET', '/api/notifications');
export const readInbox = () => request<{ ok: boolean }>('POST', '/api/notifications/read', {});
