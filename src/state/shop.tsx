import { useQuery } from '@tanstack/react-query';
import { getConfig } from '@/lib/api';
import type { ShopConfig } from '@/lib/types';

const FALLBACK: ShopConfig = {
  name: "Abdul's Halaal Market", districts: [], couriers: [], hasDeals: false, hasFarm: false, hasSnacks: false, reservationsForAll: false, whatsapp: '0990852332', phone: '', email: '',
  social: { facebook: '', whatsappGroup: '', tiktok: '' },
};

// Shop details that the server decides: districts, couriers, the WhatsApp number, whether the farm tab is on.
export function useShop() {
  const q = useQuery({ queryKey: ['config'], queryFn: getConfig, staleTime: 60 * 1000 });
  return { shop: q.data ?? FALLBACK, loaded: !!q.data, error: q.error as Error | null, retry: q.refetch };
}
