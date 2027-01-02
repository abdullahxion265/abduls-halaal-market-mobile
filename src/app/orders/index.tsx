import { FlatList, Pressable, RefreshControl, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react-native';
import { Notice, Photo, Text } from '@/components/ui';
import { STATUS } from '@/components/status';
import { getPurchases } from '@/lib/api';
import { fmtDate, money } from '@/lib/format';
import { colors, radius } from '@/lib/theme';
import { useAccount } from '@/state/account';

// Beta: what the shopper has paid for in a warehouse, with where each one is.
export default function Orders() {
  const { profile } = useAccount();
  const q = useQuery({ queryKey: ['orders'], queryFn: getPurchases, enabled: !!profile?.beta, refetchInterval: 30000 });
  if (!profile?.beta) return <View style={{ padding: 16 }}><Notice>This feature is in beta and is not open to your account yet.</Notice></View>;
  return (
    <FlatList
      data={q.data ?? []}
      keyExtractor={(o) => String(o.id)}
      contentContainerStyle={{ padding: 16, gap: 12 }}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { q.refetch(); }} tintColor={colors.brand} colors={[colors.brand]} />}
      ListEmptyComponent={q.isLoading ? undefined : q.isError ? <Notice tone="error">{(q.error as Error).message}</Notice> : <Notice>No orders yet. On a product held in a warehouse, tap Pay now, collect later.</Notice>}
      renderItem={({ item: o }) => {
        const s = STATUS[o.status];
        return (
          <Pressable onPress={() => router.push(`/orders/${o.id}` as Href)} accessibilityRole="button" style={({ pressed }) => ({ backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 12, flexDirection: 'row', gap: 12, alignItems: 'center', opacity: pressed ? 0.92 : 1 })}>
            <Photo uri={o.item.image_url} style={{ width: 64, height: 64, borderRadius: radius.md }} />
            <View style={{ flex: 1, gap: 1 }}>
              <Text weight="semibold" numberOfLines={2}>{o.qty} x {o.item.name}, {o.item.label}</Text>
              <Text weight="semibold" style={{ color: s.color, fontSize: 13 }}>{s.label}</Text>
              <Text variant="tiny">Collect at {o.collect_warehouse.name}{o.collect_warehouse.area ? `, ${o.collect_warehouse.area}` : ''}. {fmtDate(o.created_at)}, {money(o.total)}</Text>
            </View>
            <ChevronRight size={18} color={colors.muted} strokeWidth={1.75} />
          </Pressable>
        );
      }}
    />
  );
}
