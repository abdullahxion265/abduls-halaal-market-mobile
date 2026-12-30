import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, ScrollView, View } from 'react-native';
import { useInfiniteQuery } from '@tanstack/react-query';
import { getItems } from '@/lib/api';
import { useCategories } from '@/lib/queries';
import { colors } from '@/lib/theme';
import type { Item } from '@/lib/types';
import { useAccount } from '@/state/account';
import { useFilters, type Scope } from '@/state/filters';
import { useNear } from '@/state/near';
import { useShop } from '@/state/shop';
import { ItemCard } from './Cards';
import { FilterBar } from './FilterBar';
import { Chip, Notice, Skeleton, Text } from './ui';

const PAGE = 12;

// The grid of items for the shop and the farm page: category chips, filters, endless scrolling, pull to refresh.
export function Catalog({ scope, section, header, deals }: { scope: Scope; section?: 'farm' | 'snacks'; header: ReactNode; deals?: boolean }) {
  const near = useNear();
  const { profile } = useAccount();
  const { shop } = useShop();
  const { filters } = useFilters(scope);
  const cats = useCategories();
  const [category, setCategory] = useState(deals ? 'deals' : '');
  useEffect(() => { setCategory(deals ? 'deals' : ''); }, [deals]);

  const chips = useMemo(() => {
    const live = (cats.data ?? []).filter((c) => c.offers > 0 && (!section || (section === 'farm' ? c.is_farm : c.is_snacks)));
    return [{ slug: '', name: section === 'farm' ? 'All farm inputs' : section === 'snacks' ? 'All snacks' : 'All' }, ...(!section && shop.hasDeals ? [{ slug: 'deals', name: 'Daily deals' }] : []), ...live.map((c) => ({ slug: c.slug, name: c.name }))];
  }, [cats.data, section, shop.hasDeals]);

  const q = useInfiniteQuery({
    queryKey: ['items', scope, category, filters, near.key, !!profile],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      getItems({ ...filters, category: category && category !== 'deals' ? category : undefined, deal: category === 'deals', ...(section ? { [section]: true } : {}), limit: PAGE, offset: pageParam }, near.coords),
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((n, p) => n + p.items.length, 0);
      return loaded < last.total ? loaded : undefined;
    },
  });
  const items: Item[] = useMemo(() => q.data?.pages.flatMap((p) => p.items) ?? [], [q.data]);
  const lost = near.active && q.data && !q.data.pages[0].near;
  const title = category === 'deals' ? 'Daily deals' : category ? chips.find((c) => c.slug === category)?.name ?? '' : section === 'farm' ? 'All farm inputs' : section === 'snacks' ? 'All snacks' : near.active ? 'Closest to you' : 'Recently added';

  return (
    <FlatList
      data={items}
      keyExtractor={(i) => i.slug}
      numColumns={2}
      columnWrapperStyle={{ gap: 12, paddingHorizontal: 16 }}
      contentContainerStyle={{ paddingBottom: 32, gap: 12 }}
      renderItem={({ item }) => <ItemCard item={item} />}
      onEndReachedThreshold={0.6}
      onEndReached={() => { if (q.hasNextPage && !q.isFetchingNextPage) q.fetchNextPage(); }}
      refreshControl={<RefreshControl refreshing={q.isRefetching && !q.isFetchingNextPage} onRefresh={() => { q.refetch(); }} tintColor={colors.brand} colors={[colors.brand]} />}
      ListHeaderComponent={
        <View style={{ gap: 16, paddingBottom: 4 }}>
          {header}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
            {chips.map((c) => <Chip key={c.slug || 'all'} label={c.name} selected={c.slug === category} onPress={() => setCategory(c.slug)} />)}
          </ScrollView>
          <FilterBar scope={scope} />
          {lost ? <View style={{ paddingHorizontal: 16 }}><Notice>We could not use your location. Your sign-in may have expired, or you may be outside Malawi. Sign in again to see what is near you.</Notice></View> : null}
          <Text variant="h2" style={{ paddingHorizontal: 16 }}>{title}</Text>
          {q.isError ? <View style={{ paddingHorizontal: 16 }}><Notice tone="error">{(q.error as Error).message}</Notice></View> : null}
        </View>
      }
      ListEmptyComponent={
        q.isLoading ? (
          <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 16 }}>
            {[0, 1].map((n) => <Skeleton key={n} style={{ flex: 1, height: 250 }} />)}
          </View>
        ) : q.isError ? undefined : (
          <View style={{ paddingHorizontal: 16 }}><Notice>No products match. Clear the filters, or pick another category.</Notice></View>
        )
      }
      ListFooterComponent={q.isFetchingNextPage ? <ActivityIndicator color={colors.brand} style={{ marginTop: 8 }} /> : undefined}
    />
  );
}
