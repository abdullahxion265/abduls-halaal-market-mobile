import { useCallback, useEffect, useState } from 'react';
import { FlatList, Linking, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { router, Stack, useFocusEffect, useLocalSearchParams, type Href } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useQuery } from '@tanstack/react-query';
import { Check, Clock, MapPin, MessageCircle, Truck, Warehouse } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Directions } from '@/components/Directions';
import { Button, Chip, Notice, Photo, RoundBack, Skeleton, Stepper, Text } from '@/components/ui';
import { getProduct } from '@/lib/api';
import { fmtDistance, money, placeOf, stockText, whereIs } from '@/lib/format';
import { colors, radius } from '@/lib/theme';
import { waBook, waBulk } from '@/lib/whatsapp';
import { useAccount } from '@/state/account';
import { useCart } from '@/state/cart';
import { useNear } from '@/state/near';
import { useShop } from '@/state/shop';

export default function ProductScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const near = useNear();
  const { profile } = useAccount();
  const { shop } = useShop();
  const { add, lines } = useCart();
  const q = useQuery({ queryKey: ['product', slug, near.key, !!profile], queryFn: () => getProduct(String(slug), near.coords) });
  const p = q.data;
  const { refetch } = q;
  useFocusEffect(useCallback(() => { refetch(); }, [refetch])); // back from another screen: show what is true now
  const canReserve = profile ? profile.can_reserve : shop.reservationsForAll;
  const [vid, setVid] = useState<number | null>(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [page, setPage] = useState(0);

  useEffect(() => {
    if (p) {
      setVid((p.variants.find((v) => v.stock > 0) ?? p.variants[0])?.id ?? null);
      setQty(1);
      setAdded(false);
    }
  }, [p?.id]); // eslint-disable-line

  if (q.isError) return <View style={{ padding: 16 }}><Notice tone="error">{(q.error as Error).message}</Notice></View>;
  if (!p) return <View style={{ padding: 16, gap: 12 }}><Stack.Screen options={{ headerTransparent: false }} /><Skeleton style={{ width: '100%', aspectRatio: 1 }} /><Skeleton style={{ height: 28, width: '70%' }} /></View>;

  const v = p.variants.find((x) => x.id === vid) ?? p.variants[0];
  const soldOut = !v || v.stock < 1;
  const inCart = lines.find((x) => x.variantId === v?.id)?.qty ?? 0;
  const pics = p.images.length ? p.images : [p.image_url];
  const couriers = shop.couriers.filter((c) => p.couriers.includes(c.id));

  const addToCart = () => {
    if (!v) return;
    add({ variantId: v.id, productId: p.id, slug: p.slug, name: p.name, label: v.label, price: v.price, image: p.image_url, origin: p.origin, area: p.area, ref: p.ref, couriers: p.couriers, note: p.note, stock: v.stock }, qty);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setAdded(true);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <Stack.Screen options={{ headerTransparent: true, headerTitle: '', headerLeft: () => <RoundBack /> }} />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View>
          <FlatList
            horizontal
            pagingEnabled
            data={pics}
            keyExtractor={(x, n) => `${x}-${n}`}
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
            renderItem={({ item }) => <Photo uri={item} label={p.name} style={{ width, height: width }} />}
          />
          {pics.length > 1 && (
            <View style={{ position: 'absolute', bottom: 12, alignSelf: 'center', flexDirection: 'row', gap: 6, backgroundColor: 'rgba(0,0,0,0.35)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill }}>
              {pics.map((_, n) => <View key={n} style={{ width: n === page ? 16 : 6, height: 6, borderRadius: 3, backgroundColor: n === page ? colors.white : 'rgba(255,255,255,0.55)' }} />)}
            </View>
          )}
        </View>

        <View style={{ padding: 16, gap: 14 }}>
          <View style={{ gap: 4 }}>
            <Text variant="title">{p.name}</Text>
            {!!p.subtitle && <Text style={{ color: colors.muted }}>{p.subtitle}</Text>}
            {p.item.offers > 1 && (
              <Pressable onPress={() => router.push(`/item/${p.item.slug}` as Href)} style={{ minHeight: 44, justifyContent: 'center' }}>
                <Text weight="semibold" color={colors.brand} style={{ textDecorationLine: 'underline' }}>Compare all {p.item.offers} offers</Text>
              </Pressable>
            )}
          </View>

          <Text style={{ fontSize: 24, lineHeight: 30 }} weight="bold" color={colors.brand}>{v ? money(v.price * qty) : ''}</Text>

          {p.variants.length > 1 && (
            <View style={{ gap: 8 }}>
              <Text weight="semibold" style={{ fontSize: 13 }}>Option</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {p.variants.map((x) => (
                  <View key={x.id} style={{ opacity: x.stock < 1 ? 0.5 : 1 }}>
                    <Chip label={`${x.label}  ${money(x.price)}`} selected={x.id === v?.id} onPress={() => { setVid(x.id); setQty(1); setAdded(false); }} />
                  </View>
                ))}
              </View>
            </View>
          )}

          {v && <Text weight="semibold" style={{ fontSize: 14, color: v.stock < 1 ? colors.danger : v.stock <= 5 ? '#92400E' : colors.brand }}>{stockText(v.stock)}</Text>}
          {!soldOut && v && <Stepper value={qty} max={v.stock} onChange={(n) => { setQty(n); setAdded(false); }} />}

          {!soldOut && v && (
            <View style={{ gap: 8 }}>
              {canReserve ? (
                <>
                  <Button
                    variant="secondary"
                    icon={Clock}
                    label={profile ? 'Reserve this for a few days' : 'Sign in to reserve this'}
                    onPress={() => router.push((profile ? `/reserve?variantId=${v.id}&slug=${p.slug}&qty=${qty}` : '/login') as Href)}
                  />
                  {profile && <Text variant="tiny">Hold it for up to a week for a small fee. The more units and the more days, the higher the fee.</Text>}
                </>
              ) : null}
              {profile?.beta && p.warehouse ? (
                <Button icon={Warehouse} label="Pay now, collect later (beta)" onPress={() => router.push(`/buy?variantId=${v.id}&slug=${p.slug}&qty=${qty}` as Href)} />
              ) : null}
            </View>
          )}

          <View style={{ gap: 10, paddingTop: 4 }}>
            <Info icon={MapPin}>
              <Text>Dispatched from {placeOf(p)}</Text>
              {p.distance ? <Text weight="semibold" color={colors.brand}>{fmtDistance(p.distance)}</Text> : null}
            </Info>
            {p.warehouse ? (
              <Info icon={Warehouse}>
                <Text>Held at {p.warehouse.name}, {whereIs(p.warehouse)}. Collect there, or ask us on WhatsApp to arrange delivery.</Text>
                <Directions url={p.warehouse.maps_url} />
              </Info>
            ) : null}
            <Info icon={Truck}>
              <Text>{couriers.length ? `Couriers: ${couriers.map((c) => c.name).join(', ')}` : 'Delivery is arranged with you on WhatsApp'}</Text>
            </Info>
            {!!p.note && <Text variant="small" style={{ fontSize: 14 }}>{p.note}</Text>}
          </View>

          {!soldOut && v && (
            <Pressable
              accessibilityRole="link"
              onPress={() => Linking.openURL(waBook(shop.whatsapp, p.name, `${v.label}${qty > 1 ? ` x${qty}` : ''}`, v.price * qty, placeOf(p), p.ref))}
              style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8 }}
            >
              <MessageCircle size={18} color={colors.brand} strokeWidth={1.75} />
              <Text weight="semibold" color={colors.brand} style={{ textDecorationLine: 'underline' }}>Or order just this on WhatsApp</Text>
            </Pressable>
          )}
          {p.farm && (
            <Text variant="small" style={{ fontSize: 14 }}>
              Buying a lot?{' '}
              <Text weight="semibold" color={colors.brand} onPress={() => Linking.openURL(waBulk(shop.whatsapp, p.name, p.ref, placeOf(p)))} style={{ textDecorationLine: 'underline' }}>Ask for a bulk price</Text>
            </Text>
          )}

          {!!p.description && <Text style={{ marginTop: 4 }}>{p.description}</Text>}
          <Text variant="tiny">Ref {p.ref}. Quote this code if you message us about this offer.</Text>

          {p.others.length > 0 && (
            <View style={{ gap: 10, marginTop: 8 }}>
              <Text variant="h2">Other offers for {p.name}</Text>
              <FlatList
                horizontal
                data={p.others}
                keyExtractor={(o) => String(o.id)}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 12 }}
                style={{ marginHorizontal: -16 }}
                ListHeaderComponent={<View style={{ width: 4 }} />}
                renderItem={({ item: o }) => (
                  <Pressable onPress={() => router.push(`/product/${o.slug}` as Href)} style={{ width: 150, backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 8 }}>
                    <Photo uri={o.image_url} style={{ width: '100%', aspectRatio: 1, borderRadius: radius.md }} />
                    <Text weight="semibold" numberOfLines={1} style={{ marginTop: 8, fontSize: 13 }}>{o.subtitle || p.name}</Text>
                    <Text variant="tiny" numberOfLines={1}>{placeOf(o)}</Text>
                    {o.distance ? <Text variant="tiny" weight="semibold" color={colors.brand}>{fmtDistance(o.distance)}</Text> : null}
                    <Text variant="price" style={{ marginTop: 2, fontSize: 13 }}>{o.in_stock ? `From ${money(o.price_from)}` : 'Out of stock'}</Text>
                  </Pressable>
                )}
              />
              <Pressable onPress={() => router.push(`/item/${p.item.slug}` as Href)} style={{ minHeight: 44, justifyContent: 'center' }}>
                <Text weight="semibold" color={colors.brand} style={{ textDecorationLine: 'underline' }}>See all {p.item.offers} offers</Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>

      <View style={{ backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.line, paddingHorizontal: 16, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 12), flexDirection: 'row', gap: 10 }}>
        {added || inCart > 0 ? (
          <>
            <Button style={{ flex: 1 }} variant="secondary" icon={Check} label="Added" onPress={addToCart} disabled={soldOut} />
            <Button style={{ flex: 1.4 }} label={`View cart (${inCart})`} onPress={() => router.navigate('/cart' as Href)} />
          </>
        ) : (
          <Button style={{ flex: 1 }} label={soldOut ? 'Out of stock' : `Add to cart, ${v ? money(v.price * qty) : ''}`} disabled={soldOut} onPress={addToCart} />
        )}
      </View>
    </View>
  );
}

function Info({ icon: Icon, children }: { icon: typeof MapPin; children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
      <Icon size={18} color={colors.ink} strokeWidth={1.75} style={{ marginTop: 2 }} />
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}
