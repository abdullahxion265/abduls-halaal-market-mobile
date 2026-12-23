import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, View } from 'react-native';
import { router, useFocusEffect, type Href } from 'expo-router';
import { MessageCircle, Trash2, Truck } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SelectField } from '@/components/OptionSheet';
import { Button, Divider, Field, Notice, Photo, Stepper, Text } from '@/components/ui';
import { ARRANGE, parcels as buildParcels } from '@/lib/cart-logic';
import { money, placeOf, plural } from '@/lib/format';
import { colors, radius } from '@/lib/theme';
import { waCart } from '@/lib/whatsapp';
import { useAccount } from '@/state/account';
import { useCart } from '@/state/cart';
import { useShop } from '@/state/shop';

const card = { backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line } as const;

export default function Cart() {
  const insets = useSafeAreaInsets();
  const { shop } = useShop();
  const { profile } = useAccount();
  const { lines, setQty, remove, clear, subtotal, refresh, notice, dismissNotice, contact, setContact, ready } = useCart();
  const [notes, setNotes] = useState('');
  const [choice, setChoice] = useState<Record<string, number | string>>({});

  // Prices and stock are checked each time the cart comes into view.
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  // A signed-in shopper starts with their saved name and place, unless they already typed something.
  useEffect(() => {
    if (!profile) return;
    setContact({ name: contact.name || profile.name, district: contact.district || profile.district || '', area: contact.area || profile.area || '' });
  }, [profile]); // eslint-disable-line

  const parcels = useMemo(() => buildParcels(lines, contact.district, shop.couriers, choice), [lines, contact.district, shop.couriers, choice]);
  const send = () => {
    const url = waCart(shop.whatsapp, parcels.map((g) => ({ origin: g.origin, items: g.items, courier: g.courier })), subtotal, { ...contact, notes });
    Linking.openURL(url).catch(() => Alert.alert('WhatsApp', 'Could not open WhatsApp. Is it installed on this phone?'));
  };
  const confirmClear = () => Alert.alert('Clear your cart?', 'Everything will be removed.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Clear', style: 'destructive', onPress: clear }]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.cream }} />;

  if (!lines.length) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream, paddingTop: insets.top + 24, paddingHorizontal: 16, gap: 16 }}>
        <Text variant="title">Your cart</Text>
        {!!notice && <Notice>{notice}</Notice>}
        <Notice>Your cart is empty. Add what you want, then send it to us on WhatsApp.</Notice>
        <Button label="Browse products" onPress={() => router.navigate('/' as Href)} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 24, paddingHorizontal: 16, paddingBottom: 24, gap: 16 }}>
        <Text variant="title">Your cart</Text>
        {!!notice && (
          <Notice>
            <Text variant="small" style={{ fontSize: 14, lineHeight: 20 }}>{notice}</Text>
            <Text weight="semibold" color={colors.brand} onPress={dismissNotice} style={{ marginTop: 6, textDecorationLine: 'underline' }}>Dismiss</Text>
          </Notice>
        )}

        <View style={card}>
          {lines.map((i, n) => (
            <View key={i.variantId}>
              {n > 0 && <Divider />}
              <View style={{ flexDirection: 'row', gap: 12, padding: 12 }}>
                <Pressable onPress={() => router.push(`/product/${i.slug}` as Href)}><Photo uri={i.image} style={{ width: 76, height: 76, borderRadius: radius.md }} /></Pressable>
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                    <Text weight="semibold" style={{ flex: 1 }} numberOfLines={2}>{i.name}</Text>
                    <Text weight="bold">{money(i.price * i.qty)}</Text>
                  </View>
                  <Text variant="tiny">{i.label}</Text>
                  <Text variant="tiny">Dispatched from {placeOf(i)}</Text>
                  {!!i.note && <Text variant="tiny">{i.note}</Text>}
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 }}>
                    <Stepper value={i.qty} max={i.stock ?? 99} onChange={(q) => setQty(i.variantId, q)} />
                    <Pressable accessibilityLabel={`Remove ${i.name} from cart`} onPress={() => remove(i.variantId)} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
                      <Trash2 size={20} color={colors.muted} strokeWidth={1.75} />
                    </Pressable>
                  </View>
                </View>
              </View>
            </View>
          ))}
        </View>

        <View style={[card, { padding: 16, gap: 14 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Truck size={18} color={colors.ink} strokeWidth={1.75} />
            <Text variant="h2">Delivery</Text>
          </View>
          <SelectField label="Your district" value={contact.district} placeholder="Choose your district" searchable options={shop.districts.map((d) => ({ value: d, label: d }))} onSelect={(d) => { setContact({ district: d }); setChoice({}); }} />
          {!contact.district ? (
            <Text variant="small">Choose your district to see which couriers can reach you.</Text>
          ) : (
            parcels.map((g) => (
              <View key={g.origin} style={{ borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 12, gap: 4 }}>
                <Text weight="semibold">Parcel from {g.origin} <Text variant="small">({plural(g.items.length, 'item')})</Text></Text>
                {g.offers.length ? (
                  <>
                    {g.offers.map((c) => <Radio key={c.id} label={c.name} on={g.courier?.id === c.id} onPress={() => setChoice((s) => ({ ...s, [g.origin]: c.id }))} />)}
                    <Radio label="Arrange with us" hint="Local delivery or pickup" on={!g.courier} onPress={() => setChoice((s) => ({ ...s, [g.origin]: ARRANGE }))} />
                  </>
                ) : (
                  <Text variant="small">No courier we use can carry {g.items.length > 1 ? 'all of these items' : 'this item'} to {contact.district}. We will arrange delivery with you on WhatsApp.</Text>
                )}
              </View>
            ))
          )}
        </View>

        <View style={[card, { padding: 16, gap: 14 }]}>
          <Field label="Your name" hint="optional" value={contact.name} onChangeText={(v) => setContact({ name: v })} autoComplete="name" textContentType="name" />
          <Field label="Town, area or landmark" hint="optional" placeholder="For example Machinjiri" value={contact.area} onChangeText={(v) => setContact({ area: v })} />
          <Field label="Note" hint="optional" multiline value={notes} onChangeText={setNotes} />
        </View>
        <Pressable onPress={confirmClear} style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
          <Text weight="semibold" variant="small" style={{ textDecorationLine: 'underline' }}>Clear cart</Text>
        </Pressable>
      </ScrollView>

      <View style={{ backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.line, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, gap: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Text>Total</Text>
          <Text variant="h2">{money(subtotal)}</Text>
        </View>
        <Text variant="tiny">Delivery cost is not included. You pay nothing here: we confirm the delivery cost and how to pay with you on WhatsApp.</Text>
        <Button icon={MessageCircle} label="Send order on WhatsApp" disabled={!contact.district} onPress={send} />
        {!contact.district && <Text variant="tiny" style={{ textAlign: 'center' }}>Choose your district under Delivery to continue.</Text>}
      </View>
    </View>
  );
}

function Radio({ label, hint, on, onPress }: { label: string; hint?: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={onPress} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? colors.brand : colors.lineStrong, alignItems: 'center', justifyContent: 'center' }}>
        {on ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.brand }} /> : null}
      </View>
      <Text>{label}{hint ? <Text variant="small">{`  ${hint}`}</Text> : null}</Text>
    </Pressable>
  );
}
