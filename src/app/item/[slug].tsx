import { useMemo, useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { FilterBar } from '@/components/FilterBar';
import { OfferCard } from '@/components/Cards';
import { Chip, Notice, Skeleton, Text } from '@/components/ui';
import { getItem } from '@/lib/api';
import { money, plural } from '@/lib/format';
import { colors } from '@/lib/theme';
import { useAccount } from '@/state/account';
import { useFilters } from '@/state/filters';
import { useNear } from '@/state/near';

// Every offer for one thing, for example all the Moringa Powder on sale. The shopper picks by photo, place and price.
export default function ItemScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const near = useNear();
  const { profile } = useAccount();
  const { filters } = useFilters('item');
  const [size, setSize] = useState('');
  const q = useQuery({
    queryKey: ['item', slug, filters, size, near.key, !!profile],
    queryFn: () => getItem(String(slug), { ...filters, size }, near.coords),
    placeholderData: (prev) => prev,
  });
  const d = q.data;
  const offers = d?.offers ?? [];

  // "Lowest price" and "Nearest" help to choose between many offers. Only offers that can be bought are marked.
  const marks = useMemo(() => {
    const out: Record<number, string[]> = {};
    const buyable = offers.filter((o) => o.variants.some((x) => x.stock > 0));
    if (buyable.length < 2) return out;
    const price = (o: (typeof offers)[number]) => Math.min(...o.variants.filter((x) => x.stock > 0).map((x) => x.price));
    const low = Math.min(...buyable.map(price));
    for (const o of buyable) if (price(o) === low) out[o.id] = ['Lowest price'];
    if (near.active && d?.near) {
      const closest = buyable.filter((o) => o.distance).sort((a, b) => a.distance!.km - b.distance!.km)[0];
      if (closest) out[closest.id] = [...(out[closest.id] ?? []), 'Nearest'];
    }
    return out;
  }, [offers, near.active, d?.near]);

  if (q.isError) return <View style={{ padding: 16 }}><Notice tone="error">{(q.error as Error).message}</Notice></View>;
  const filtered = !!(filters.district || filters.reach || filters.instock || filters.min || filters.max || size);
  const lowest = offers.length ? Math.min(...offers.map((o) => Math.min(...o.variants.map((x) => x.price)))) : null;

  return (
    <FlatList
      data={offers}
      keyExtractor={(o) => String(o.id)}
      renderItem={({ item }) => <View style={{ paddingHorizontal: 16 }}><OfferCard offer={item} badges={marks[item.id] ?? []} /></View>}
      contentContainerStyle={{ paddingBottom: 32, gap: 12 }}
      ListHeaderComponent={
        <View style={{ gap: 14, paddingBottom: 4 }}>
          <View style={{ paddingHorizontal: 16, gap: 4 }}>
            <Text variant="title">{d?.name ?? ' '}</Text>
            {d && <Text style={{ color: colors.muted }}>{filtered ? `${offers.length} of ${d.total} offers match` : plural(d.total, 'offer')}{lowest != null ? `. From ${money(lowest)}.` : ''}</Text>}
          </View>
          {d && d.sizes.length > 1 && (
            <View style={{ gap: 8 }}>
              <Text weight="semibold" style={{ fontSize: 13, paddingHorizontal: 16 }}>Compare one size</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
                <Chip label="All sizes" selected={!size} onPress={() => setSize('')} />
                {d.sizes.map((s) => <Chip key={s.label} label={`${s.label} (${s.count})`} selected={size.toLowerCase() === s.label.toLowerCase()} onPress={() => setSize(s.label)} />)}
              </ScrollView>
            </View>
          )}
          <FilterBar scope="item" />
          {d && near.active && !d.near ? <View style={{ paddingHorizontal: 16 }}><Notice>We could not use your location. Your sign-in may have expired, or you may be outside Malawi.</Notice></View> : null}
        </View>
      }
      ListEmptyComponent={
        q.isLoading ? <View style={{ paddingHorizontal: 16, gap: 12 }}>{[0, 1].map((n) => <Skeleton key={n} style={{ height: 124 }} />)}</View>
        : <View style={{ paddingHorizontal: 16 }}><Notice>No offers match these filters. Clear them to see every offer.</Notice></View>
      }
    />
  );
}
