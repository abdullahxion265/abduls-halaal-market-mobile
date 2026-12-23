import { useRef, useState } from 'react';
import { FlatList, Pressable, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { router, type Href } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, Tag } from 'lucide-react-native';
import { useQuery } from '@tanstack/react-query';
import { getItems } from '@/lib/api';
import { money } from '@/lib/format';
import { colors, radius } from '@/lib/theme';
import type { Item } from '@/lib/types';
import { Photo, Skeleton, Text } from './ui';

const GAP = 12;
const SIDE = 16;

// Up to four things to look at first: products ticked "Daily deal", then the newest.
function useFeatured() {
  return useQuery({
    queryKey: ['featured'],
    staleTime: 2 * 60 * 1000,
    queryFn: async () => {
      const [deals, fresh] = await Promise.all([getItems({ deal: true, limit: 3 }, null), getItems({ limit: 6 }, null)]);
      const seen = new Set(deals.items.map((i) => i.slug));
      return [...deals.items, ...fresh.items.filter((i) => !seen.has(i.slug))].slice(0, 4);
    },
  });
}

function Slide({ item, width }: { item: Item; width: number }) {
  const href = item.offers > 1 ? `/item/${item.slug}` : `/product/${item.offer_slug}`;
  const tag = `${item.is_deal ? 'Daily deal' : 'Just added'}${item.offers > 1 ? `, ${item.offers} offers` : ''}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${tag}`}
      onPress={() => router.push(href as Href)}
      style={({ pressed }) => ({ width, height: 188, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: colors.brand, opacity: pressed ? 0.94 : 1 })}
    >
      {item.image_url ? <Photo uri={item.image_url} style={{ position: 'absolute', width: '100%', height: '100%' }} /> : null}
      <LinearGradient colors={['rgba(11,22,16,0)', 'rgba(11,22,16,0.88)']} start={{ x: 0.5, y: 0.2 }} end={{ x: 0.5, y: 1 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: 14 }}>
        <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 }}>
          {item.is_deal ? <Tag size={12} color={colors.brand} strokeWidth={2} /> : null}
          <Text variant="tiny" weight="semibold" color={colors.brand}>{tag}</Text>
        </View>
        <Text weight="bold" numberOfLines={1} style={{ color: colors.white, fontSize: 20, lineHeight: 26, marginTop: 6 }}>{item.name}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text weight="semibold" style={{ color: 'rgba(255,255,255,0.92)' }}>{item.price_to > item.price_from || item.offers > 1 ? 'From ' : ''}{money(item.price_from)}</Text>
          <ArrowRight size={16} color="rgba(255,255,255,0.92)" strokeWidth={2} />
        </View>
      </View>
    </Pressable>
  );
}

export function FeatureCarousel() {
  const { width } = useWindowDimensions();
  const q = useFeatured();
  const [i, setI] = useState(0);
  const list = useRef<FlatList<Item>>(null);
  const card = width - SIDE * 2 - 24; // the next card peeks in, so it is clear you can swipe
  const step = card + GAP;

  if (q.isLoading) return <View style={{ paddingHorizontal: SIDE }}><Skeleton style={{ height: 188, borderRadius: radius.xl }} /></View>;
  const items = q.data ?? [];
  if (!items.length) return null;

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => setI(Math.min(items.length - 1, Math.max(0, Math.round(e.nativeEvent.contentOffset.x / step))));

  return (
    <View>
      <FlatList
        ref={list}
        horizontal
        data={items}
        keyExtractor={(x) => x.slug}
        renderItem={({ item }) => <Slide item={item} width={card} />}
        showsHorizontalScrollIndicator={false}
        snapToInterval={step}
        decelerationRate="fast"
        onScroll={onScroll}
        scrollEventThrottle={32}
        contentContainerStyle={{ paddingHorizontal: SIDE, gap: GAP }}
      />
      {items.length > 1 && (
        <View accessibilityLabel={`Item ${i + 1} of ${items.length}`} style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 }}>
          {items.map((x, n) => (
            <Pressable key={x.slug} accessibilityLabel={`Show item ${n + 1}`} hitSlop={8} onPress={() => list.current?.scrollToOffset({ offset: n * step, animated: true })}>
              <View style={{ width: n === i ? 20 : 6, height: 6, borderRadius: 3, backgroundColor: n === i ? colors.brand : colors.lineStrong }} />
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}
