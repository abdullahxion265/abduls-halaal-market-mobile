import { colors } from '@/lib/theme';
import type { PurchaseStatus } from '@/lib/types';

export const STATUS: Record<PurchaseStatus, { label: string; color: string }> = {
  paid: { label: 'Paid, being moved', color: '#92400E' },
  in_transit: { label: 'On its way', color: '#075985' },
  ready: { label: 'Ready to collect', color: colors.brand },
  collected: { label: 'Collected', color: colors.muted },
  cancelled: { label: 'Cancelled and refunded', color: colors.danger },
};
