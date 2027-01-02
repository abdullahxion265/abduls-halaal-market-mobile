import { Alert, FlatList, RefreshControl, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Notice, Photo, Text } from '@/components/ui';
import { cancelReservation, getReservations } from '@/lib/api';
import { Directions } from '@/components/Directions';
import { fmtDateTime, money, placeOf, timeLeft, whereIs } from '@/lib/format';
import { colors, radius } from '@/lib/theme';
import type { Reservation } from '@/lib/types';
import { useAccount } from '@/state/account';

const LABEL: Record<Reservation['status'], [string, string]> = {
  active: ['Held for you', colors.brand], expired: ['The time ran out', colors.muted], cancelled: ['Cancelled', colors.muted], fulfilled: ['Bought', colors.brand],
};

export default function Reservations() {
  const { profile, ready } = useAccount();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['reservations'], queryFn: getReservations, enabled: !!profile, refetchInterval: 60000 });
  const cancel = useMutation({
    mutationFn: (id: number) => cancelReservation(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['reservations'] }); qc.invalidateQueries({ queryKey: ['items'] }); qc.invalidateQueries({ queryKey: ['product'] }); },
  });
  if (ready && !profile) return <View style={{ padding: 16 }}><Button label="Sign in to see your reservations" onPress={() => router.replace('/login' as Href)} /></View>;

  return (
    <FlatList
      data={q.data ?? []}
      keyExtractor={(r) => String(r.id)}
      contentContainerStyle={{ padding: 16, gap: 12 }}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { q.refetch(); }} tintColor={colors.brand} colors={[colors.brand]} />}
      ListEmptyComponent={q.isLoading ? undefined : q.isError ? <Notice tone="error">{(q.error as Error).message}</Notice> : <Notice>You have not reserved anything. On a product page, tap Reserve this for a few days.</Notice>}
      renderItem={({ item: r }) => {
        const [label, color] = LABEL[r.status];
        return (
          <View style={{ backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 12, gap: 8 }}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Photo uri={r.item.image_url} style={{ width: 64, height: 64, borderRadius: radius.md }} />
              <View style={{ flex: 1 }}>
                <Text weight="semibold" numberOfLines={2}>{r.qty} x {r.item.name}, {r.item.label}</Text>
                <Text variant="tiny">{placeOf(r.item)}</Text>
                <Text weight="semibold" style={{ color, fontSize: 13, marginTop: 2 }}>{label}</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text variant="small">Code <Text weight="bold" variant="small" color={colors.ink}>{r.code}</Text></Text>
              <Text variant="small">Fee {money(r.fee)}</Text>
            </View>
            {r.status === 'active' ? (
              <>
                <Text variant="small">Until {fmtDateTime(r.expires_at)}, {timeLeft(r.expires_at)}.</Text>
                {r.warehouse ? <Text variant="small">Held at {r.warehouse.name}, {whereIs(r.warehouse)}.</Text> : null}
                <Directions url={r.warehouse?.maps_url} />
                <Button compact variant="secondary" label="Cancel this reservation" loading={cancel.isPending && cancel.variables === r.id}
                  onPress={() => Alert.alert('Cancel this reservation?', 'The items go back on sale. The fee is not refunded.', [{ text: 'Keep it', style: 'cancel' }, { text: 'Cancel it', style: 'destructive', onPress: () => cancel.mutate(r.id) }])} />
              </>
            ) : null}
          </View>
        );
      }}
    />
  );
}
