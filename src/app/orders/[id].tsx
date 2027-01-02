import { Linking, RefreshControl, ScrollView, Share, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import QRCode from 'react-native-qrcode-svg';
import { Clock, MapPin, Phone, Share2 } from 'lucide-react-native';
import { Button, Divider, Notice, Photo, Skeleton, Text } from '@/components/ui';
import { STATUS } from '@/components/status';
import { getPurchase } from '@/lib/api';
import { Directions } from '@/components/Directions';
import { fmtDate, fmtDateTime, money, plural, whereIs } from '@/lib/format';
import { colors, radius } from '@/lib/theme';
import type { Purchase } from '@/lib/types';
import { useAccount } from '@/state/account';

const card = { backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line } as const;
const Row = ({ label, value, bold }: { label: string; value: string; bold?: boolean }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 3 }}>
    <Text variant="small" style={{ flex: 1 }}>{label}</Text>
    <Text weight={bold ? 'bold' : 'semibold'} style={{ fontSize: bold ? 16 : 14 }}>{value}</Text>
  </View>
);

function headline(o: Purchase) {
  const to = o.collect_warehouse.name;
  switch (o.status) {
    case 'paid': return `Paid. We are moving your item to ${to}${o.eta_at ? `. Expected by ${fmtDate(o.eta_at)}` : ''}.`;
    case 'in_transit': return `On its way to ${to}${o.eta_at ? `. Expected by ${fmtDate(o.eta_at)}` : ''}.`;
    case 'ready': return `Ready to collect at ${to}${o.collect_by ? `. Please collect by ${fmtDate(o.collect_by)}` : ''}.`;
    case 'collected': return `Collected ${fmtDateTime(o.collected_at)} by ${o.collected_by}.`;
    default: return 'This order was cancelled and the payment refunded.';
  }
}

const receiptText = (o: Purchase) =>
  [
    `AHM receipt ${o.code}`,
    `${o.qty} x ${o.item.name} (${o.item.label}), ${o.item.ref}`,
    `Total ${money(o.total)} (test payment ${o.payment.reference})`,
    `Collect at ${o.collect_warehouse.name}${o.collect_warehouse.address ? `, ${o.collect_warehouse.address}` : ''}`,
    o.collector ? `Collected by: ${o.collector.name}, ${o.collector.phone}` : 'Collected by: the buyer',
    `Pickup code ${o.pickup_code}`,
  ].join('\n');

// The receipt. The QR code is what the warehouse scans: it opens this exact order, and only for the person it was bought for.
export default function OrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useAccount();
  const q = useQuery({ queryKey: ['order', id], queryFn: () => getPurchase(String(id)), enabled: !!profile?.beta, refetchInterval: 20000 });
  const o = q.data;

  if (q.isError) return <View style={{ padding: 16 }}><Notice tone="error">{(q.error as Error).message}</Notice></View>;
  if (!o) return <View style={{ padding: 16, gap: 12 }}><Skeleton style={{ height: 80 }} /><Skeleton style={{ height: 260 }} /></View>;
  const s = STATUS[o.status];
  const open = o.status === 'ready' || o.status === 'paid' || o.status === 'in_transit';

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { q.refetch(); }} tintColor={colors.brand} colors={[colors.brand]} />}>
      <View style={[card, { padding: 16, gap: 4, borderColor: s.color }]}>
        <Text weight="bold" style={{ color: s.color, fontSize: 18 }}>{s.label}</Text>
        <Text style={{ fontSize: 14, lineHeight: 20 }}>{headline(o)}</Text>
      </View>

      {open && (
        <View style={[card, { padding: 20, alignItems: 'center', gap: 10 }]}>
          <View style={{ padding: 12, backgroundColor: colors.white, borderRadius: radius.md }} accessibilityLabel={`QR code for receipt ${o.code}`}>
            <QRCode value={o.qr} size={200} color="#18221D" backgroundColor="#FFFFFF" ecl="M" />
          </View>
          <Text variant="small">Receipt</Text>
          <Text weight="bold" style={{ fontSize: 22, letterSpacing: 1, marginTop: -8 }}>{o.code}</Text>
          <View style={{ backgroundColor: colors.cream, borderRadius: radius.md, paddingVertical: 8, paddingHorizontal: 18, alignItems: 'center' }}>
            <Text variant="tiny">Pickup code, if the QR will not scan</Text>
            <Text weight="bold" style={{ fontSize: 24, letterSpacing: 4 }}>{o.pickup_code}</Text>
          </View>
          <Text variant="small" style={{ textAlign: 'center', fontSize: 13 }}>
            {o.status === 'ready' ? `Show this at ${o.collect_warehouse.name}. Bring your ID.` : 'Keep this. You will show it when you collect.'}
          </Text>
        </View>
      )}

      <View style={[card, { padding: 14, gap: 10 }]}>
        <Text variant="h2">Who collects</Text>
        {o.collector ? (
          <>
            <Text><Text weight="bold">{o.collector.name}</Text>{o.collector.phone ? `, ${o.collector.phone}` : ''}</Text>
            <Text variant="small">You asked for this person to collect. They must show this QR code and an ID with the same name.</Text>
          </>
        ) : (
          <Text>You, {o.buyer.name}. Bring an ID.</Text>
        )}
      </View>

      <View style={[card, { padding: 14, gap: 10 }]}>
        <Text variant="h2">What you bought</Text>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Photo uri={o.item.image_url} style={{ width: 72, height: 72, borderRadius: radius.md }} />
          <View style={{ flex: 1 }}>
            <Text weight="semibold">{o.item.name}</Text>
            <Text variant="small">{o.item.label}{o.item.subtitle ? `, ${o.item.subtitle}` : ''}</Text>
            <Text variant="tiny">Ref {o.item.ref}</Text>
            <Text variant="tiny">From {o.from_warehouse.name}, {whereIs(o.from_warehouse)}</Text>
          </View>
        </View>
        <Divider />
        <Row label={`${o.qty} x ${money(o.unit_price)}`} value={money(o.item_total)} />
        <Row label={o.logistics_fee > 0 ? `Moving it to ${o.collect_warehouse.area || o.collect_warehouse.district}` : 'Moving it'} value={o.logistics_fee > 0 ? money(o.logistics_fee) : 'Nothing to pay'} />
        <Divider />
        <Row label="Total paid" value={money(o.total)} bold />
        <Text variant="tiny">{o.payment.method}, reference {o.payment.reference}. Paid {fmtDateTime(o.created_at)}. No real money was taken at this stage.</Text>
      </View>

      <View style={[card, { padding: 14, gap: 8 }]}>
        <Text variant="h2">Collect from</Text>
        <Text weight="semibold">{o.collect_warehouse.name}, {whereIs(o.collect_warehouse)}</Text>
        {o.collect_warehouse.address ? <View style={{ flexDirection: 'row', gap: 8 }}><MapPin size={16} color={colors.muted} strokeWidth={1.75} style={{ marginTop: 2 }} /><Text style={{ flex: 1, fontSize: 14 }}>{o.collect_warehouse.address}</Text></View> : null}
        {o.collect_warehouse.hours ? <View style={{ flexDirection: 'row', gap: 8 }}><Clock size={16} color={colors.muted} strokeWidth={1.75} style={{ marginTop: 2 }} /><Text style={{ flex: 1, fontSize: 14 }}>{o.collect_warehouse.hours}</Text></View> : null}
        <Directions url={o.collect_warehouse.maps_url} />
        {o.collect_warehouse.phone ? <Button compact variant="secondary" icon={Phone} label={`Call ${o.collect_warehouse.phone}`} onPress={() => Linking.openURL(`tel:${o.collect_warehouse.phone}`)} style={{ alignSelf: 'flex-start' }} /> : null}
      </View>

      <View style={[card, { padding: 14, gap: 10 }]}>
        <Text variant="h2">Where it is</Text>
        {o.events.map((e, n) => (
          <View key={n} style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ alignItems: 'center' }}>
              <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: n === o.events.length - 1 ? STATUS[o.status].color : colors.lineStrong, marginTop: 4 }} />
              {n < o.events.length - 1 ? <View style={{ width: 2, flex: 1, backgroundColor: colors.line, marginTop: 2 }} /> : null}
            </View>
            <View style={{ flex: 1, paddingBottom: 6 }}>
              <Text weight="semibold" style={{ fontSize: 14 }}>{e.note}</Text>
              <Text variant="tiny">{fmtDateTime(e.created_at)}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={{ gap: 4 }}>
        <Text weight="semibold" style={{ fontSize: 13 }}>Before you go</Text>
        <Text variant="tiny">Bring this QR code and a valid ID. If someone else collects, they need both too, and the name must match.</Text>
        <Text variant="tiny">Please collect within {plural(o.collection_days, 'day')} of it being ready. Questions? Message us on WhatsApp and quote {o.code}.</Text>
      </View>
      <Button variant="secondary" icon={Share2} label="Share the receipt" onPress={() => Share.share({ message: receiptText(o) })} />
    </ScrollView>
  );
}
