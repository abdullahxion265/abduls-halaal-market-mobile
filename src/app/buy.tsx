import { useEffect, useState } from 'react';
import { ScrollView, Switch, View } from 'react-native';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { ArrowRight } from 'lucide-react-native';
import { Directions } from '@/components/Directions';
import { SelectField } from '@/components/OptionSheet';
import { Button, Divider, Field, Notice, Photo, Stepper, Text } from '@/components/ui';
import { buy, getProduct, purchaseQuote } from '@/lib/api';
import { fmtDate, money, placeOf, plural, whereIs } from '@/lib/format';
import { useWarehouses } from '@/lib/queries';
import { colors, radius } from '@/lib/theme';
import { useAccount } from '@/state/account';

const card = { backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line } as const;
const Row = ({ label, value, bold }: { label: string; value: string; bold?: boolean }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 4 }}>
    <Text variant={bold ? 'body' : 'small'} weight={bold ? 'bold' : 'regular'} style={{ flex: 1, color: bold ? colors.ink : colors.muted }}>{label}</Text>
    <Text weight={bold ? 'bold' : 'semibold'} style={{ fontSize: bold ? 17 : 14 }}>{value}</Text>
  </View>
);

// Beta: pay in full for an item that sits in an AHM warehouse, collect it there (or send someone), and follow it in the app.
export default function Buy() {
  const { variantId, slug, qty: q0 } = useLocalSearchParams<{ variantId: string; slug: string; qty?: string }>();
  const { profile } = useAccount();
  const qc = useQueryClient();
  const vid = Number(variantId);
  const [qty, setQty] = useState(Math.max(1, Number(q0) || 1));
  const [collectAt, setCollectAt] = useState(0);
  const [other, setOther] = useState(false);
  const [cName, setCName] = useState('');
  const [cPhone, setCPhone] = useState('');
  const warehouses = useWarehouses();
  const product = useQuery({ queryKey: ['product', slug, '', !!profile], queryFn: () => getProduct(String(slug), null), staleTime: 0 });
  const p = product.data;
  const v = p?.variants.find((x) => x.id === vid);

  useEffect(() => { if (p?.warehouse && !collectAt) setCollectAt(p.warehouse.id); }, [p?.warehouse, collectAt]);

  const quote = useQuery({ queryKey: ['pquote', vid, qty, collectAt], queryFn: () => purchaseQuote({ variantId: vid, qty, collectAt }), enabled: collectAt > 0 && !!profile?.beta, retry: false, staleTime: 0, placeholderData: (prev) => prev });
  const q = quote.data;
  const chosen = warehouses.data?.find((w) => w.id === collectAt);
  const pay = useMutation({
    mutationFn: () => buy({ variantId: vid, qty, collectAt, ...(other ? { collector: { name: cName, phone: cPhone } } : {}) }),
    onSuccess: (o) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['items'] });
      qc.invalidateQueries({ queryKey: ['product'] });
      router.replace(`/orders/${o.id}` as Href);
    },
  });

  if (!profile?.beta) return <View style={{ padding: 16 }}><Notice>This feature is in beta and is not open to your account yet.</Notice></View>;
  const canPay = !!q && !quote.isError && (!other || (cName.trim().length > 1 && cPhone.trim().length > 6));

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      {p && v && (
        <View style={[card, { padding: 12, flexDirection: 'row', gap: 12, alignItems: 'center' }]}>
          <Photo uri={p.image_url} style={{ width: 64, height: 64, borderRadius: radius.md }} />
          <View style={{ flex: 1 }}>
            <Text weight="semibold" numberOfLines={2}>{p.name}</Text>
            <Text variant="tiny">{v.label}, {money(v.price)} each</Text>
            <Text variant="tiny">Held at {p.warehouse ? `${p.warehouse.name}, ${whereIs(p.warehouse)}` : placeOf(p)}</Text>
          </View>
        </View>
      )}

      <View style={{ gap: 8 }}>
        <Text weight="semibold" style={{ fontSize: 13 }}>How many?</Text>
        <Stepper value={qty} max={Math.max(1, v?.stock ?? 1)} onChange={setQty} />
      </View>

      <SelectField
        label="Collect it from"
        value={collectAt ? String(collectAt) : ''}
        placeholder="Choose a warehouse"
        options={(warehouses.data ?? []).map((w) => ({ value: String(w.id), label: w.name, hint: whereIs(w) }))}
        onSelect={(x) => setCollectAt(Number(x))}
      />

      {chosen ? (
        <View style={[card, { padding: 14, gap: 6 }]}>
          <Text weight="semibold">{chosen.name}</Text>
          <Text variant="small">{[whereIs(chosen), chosen.address, chosen.hours].filter(Boolean).join('\n')}</Text>
          <Directions url={chosen.maps_url} />
        </View>
      ) : null}

      {q?.use_by ? <Notice>This is perishable. It has to be collected by {fmtDate(q.use_by)}.</Notice> : null}

      {q && !q.same_warehouse ? (
        <Notice>
          <Text style={{ fontSize: 14, lineHeight: 20 }}>This item is in {q.from.name}. We will move it to {q.to.name} for you, which takes about {plural(q.eta_days, 'day')}. You can follow it in the app, and we will tell you when it arrives.</Text>
        </Notice>
      ) : null}

      <View style={[card, { padding: 16, gap: 10 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text weight="semibold">Someone else will collect</Text>
            <Text variant="tiny">They show the QR code and their ID. The name must match.</Text>
          </View>
          <Switch value={other} onValueChange={setOther} trackColor={{ true: colors.brand, false: colors.lineStrong }} thumbColor={colors.white} accessibilityLabel="Someone else will collect" />
        </View>
        {other ? (
          <>
            <Field label="Their full name" value={cName} onChangeText={setCName} autoComplete="name" />
            <Field label="Their phone number" keyboardType="phone-pad" placeholder="0888 123 456" value={cPhone} onChangeText={setCPhone} />
          </>
        ) : null}
      </View>

      {quote.isError ? <Notice tone="error">{(quote.error as Error).message}</Notice> : null}
      {q ? (
        <View style={[card, { padding: 16 }]}>
          <Text variant="h2" style={{ marginBottom: 6 }}>Total</Text>
          <Row label={`${q.qty} x ${money(q.unit_price)}`} value={money(q.item_total)} />
          {q.logistics_fee > 0 ? (
            <Row label={`Moving it: ${q.from.area || q.from.district} to ${q.to.area || q.to.district}`} value={money(q.logistics_fee)} />
          ) : (
            <Row label="Moving it" value="Nothing to pay" />
          )}
          <Divider style={{ marginVertical: 8 }} />
          <Row label="To pay now" value={money(q.total)} bold />
          {q.logistics_fee > 0 ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}><Text variant="tiny">{q.from.name}</Text><ArrowRight size={12} color={colors.muted} /><Text variant="tiny">{q.to.name}</Text></View> : null}
        </View>
      ) : null}

      <Notice>Test payment: this stage uses a pretend payment, so no real money is taken. You get a receipt with a QR code right away.</Notice>
      {pay.isError ? <Notice tone="error">{(pay.error as Error).message}</Notice> : null}
      <Button label={q ? `Pay ${money(q.total)}` : 'Pay'} loading={pay.isPending} disabled={!canPay} onPress={() => pay.mutate()} />
    </ScrollView>
  );
}
