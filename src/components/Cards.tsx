import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, type Href } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Check, MapPin, Plus } from 'lucide-react-native';
import { useCart } from '@/state/cart';
import { fmtDistance, money, placeOf, plural } from '@/lib/format';
import { colors, radius } from '@/lib/theme';
import type { Item, Offer } from '@/lib/types';
import { Photo, Text } from './ui';

const go = (href: string) => router.push(href as Href);

// Adds an offer that has a single option straight from a card. Offers with several options open their page instead.
function useQuickAdd(o: Offer | null) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const single = o && o.variants.length === 1 ? o.variants[0] : null;
  const run = () => {
    if (!o) return;
    if (!single) return go(`/product/${o.slug}`);
    add({
      variantId: single.id, productId: o.id, slug: o.slug, name: o.name, label: single.label, price: single.price, image: o.image_url,
      origin: o.origin, area: o.area, ref: o.ref, couriers: o.couriers, note: o.note, stock: single.stock,
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setAdded(true);
    timer.current = setTimeout(() => setAdded(false), 1400);
  };
  return { single, added, run };
}

function Where({ place, distance }: { place?: string; distance?: Offer['distance'] }) {
  if (!place && !distance) return null;
  return (
    <View style={{ marginTop: 2, gap: 1 }}>
      {place ? (
        <View style={{ flexDirection: 'row', gap: 4 }}>
          <MapPin size={13} color={colors.muted} strokeWidth={1.75} style={{ marginTop: 2 }} />
          <Text variant="tiny" style={{ flex: 1 }} numberOfLines={2}>{place}</Text>
        </View>
      ) : null}
      {distance ? <Text variant="tiny" weight="semibold" color={colors.brand}>{fmtDistance(distance)}</Text> : null}
    </View>
  );
}

const AddCircle = ({ added, onPress, label, disabled }: { added: boolean; onPress: () => void; label: string; disabled?: boolean }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    disabled={disabled}
    hitSlop={6}
    onPress={onPress}
    style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: added ? colors.brandSoft : colors.brand, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.4 : pressed ? 0.85 : 1 })}
  >
    {added ? <Check size={20} color={colors.white} strokeWidth={2.25} /> : <Plus size={20} color={colors.white} strokeWidth={2} />}
  </Pressable>
);

// One card in the shop window. Several offers: opens the item page. One offer: behaves like a plain product card.
export function ItemCard({ item }: { item: Item }) {
  const o = item.offer;
  const { single, added, run } = useQuickAdd(o);
  const many = item.offers > 1;
  const href = many ? `/item/${item.slug}` : `/product/${item.offer_slug}`;
  const spread = item.districts.length > 2 ? `${item.districts.slice(0, 2).join(', ')} and ${item.districts.length - 2} more` : item.districts.join(', ');
  const canQuickAdd = !many && item.in_stock && !!single;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${many ? plural(item.offers, 'offer') : money(item.price_from)}`}
      onPress={() => go(href)}
      style={({ pressed }) => ({ flex: 1, backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 10, opacity: pressed ? 0.92 : 1 })}
    >
      <View style={{ aspectRatio: 1, borderRadius: radius.md, overflow: 'hidden' }}>
        <Photo uri={item.image_url} style={{ width: '100%', height: '100%' }} />
        {many && (
          <View style={{ position: 'absolute', left: 8, top: 8, backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 }}>
            <Text variant="tiny" weight="semibold" color={colors.brand}>{item.offers} offers</Text>
          </View>
        )}
        {!item.in_stock && (
          <View style={{ position: 'absolute', left: 8, top: 8, backgroundColor: 'rgba(24,34,29,0.8)', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 }}>
            <Text variant="tiny" weight="semibold" color={colors.white}>Out of stock</Text>
          </View>
        )}
      </View>
      <Text weight="semibold" numberOfLines={2} style={{ marginTop: 10, minHeight: 40 }}>{item.name}</Text>
      {many ? (
        <>
          <Text variant="tiny" numberOfLines={1}>From {spread}</Text>
          {item.nearest ? <Where place={`Closest: ${placeOf(item.nearest)}`} distance={item.nearest.distance} /> : null}
        </>
      ) : o ? (
        <>
          {o.subtitle ? <Text variant="tiny" numberOfLines={1}>{o.subtitle}</Text> : null}
          <Where place={placeOf(o)} distance={o.distance} />
        </>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
        <Text variant="price">{many || item.price_to > item.price_from ? 'From ' : ''}{money(item.price_from)}</Text>
        {canQuickAdd ? <AddCircle added={added} onPress={run} label={`Add ${item.name} to cart`} /> : null}
      </View>
    </Pressable>
  );
}

// One supplier's offer, on the item page. badges: ['Lowest price', 'Nearest'].
export function OfferCard({ offer: o, badges = [] }: { offer: Offer; badges?: string[] }) {
  const { single, added, run } = useQuickAdd(o);
  const inStock = o.variants.some((v) => v.stock > 0);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${o.subtitle || o.name}, ${placeOf(o)}`}
      onPress={() => go(`/product/${o.slug}`)}
      style={({ pressed }) => ({ flexDirection: 'row', gap: 12, backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 10, opacity: pressed ? 0.92 : 1 })}
    >
      <Photo uri={o.image_url} style={{ width: 104, height: 104, borderRadius: radius.md }} />
      <View style={{ flex: 1 }}>
        {badges.length > 0 && (
          <View style={{ flexDirection: 'row', gap: 6, marginBottom: 4, flexWrap: 'wrap' }}>
            {badges.map((b) => (
              <View key={b} style={{ backgroundColor: colors.brand, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2 }}>
                <Text variant="tiny" weight="semibold" color={colors.white}>{b}</Text>
              </View>
            ))}
          </View>
        )}
        <Text weight="semibold" numberOfLines={2}>{o.subtitle || o.name}</Text>
        <Where place={placeOf(o)} distance={o.distance} />
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 6, gap: 8 }}>
          <View style={{ flex: 1 }}>
            {o.variants.slice(0, 2).map((v) => (
              <Text key={v.id} variant="small" style={[{ color: v.stock < 1 ? colors.muted : colors.ink }, v.stock < 1 ? { textDecorationLine: 'line-through' } : null]} numberOfLines={1}>
                {v.label}  <Text weight="bold" variant="small" color={v.stock < 1 ? colors.muted : colors.brand}>{money(v.price)}</Text>
              </Text>
            ))}
            {o.variants.length > 2 ? <Text variant="tiny">and {o.variants.length - 2} more options</Text> : null}
          </View>
          {inStock ? <AddCircle added={added} onPress={run} label={single ? `Add to cart, ${placeOf(o)}` : `Choose options, ${placeOf(o)}`} /> : <Text variant="tiny" weight="semibold">Out of stock</Text>}
        </View>
      </View>
    </Pressable>
  );
}
