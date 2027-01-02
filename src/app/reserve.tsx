import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { BadgeCheck } from 'lucide-react-native';
import { Button, Chip, Divider, Notice, Photo, Stepper, Text } from '@/components/ui';
import { getProduct, reservationQuote, reserve } from '@/lib/api';
import { fmtDateTime, money, placeOf, plural } from '@/lib/format';
import { colors, radius } from '@/lib/theme';
import type { Reservation } from '@/lib/types';
import { useAccount } from '@/state/account';

const card = { backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line } as const;

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 4 }}>
      <Text variant={bold ? 'body' : 'small'} weight={bold ? 'bold' : 'regular'} style={{ flex: 1, color: bold ? colors.ink : colors.muted }}>{label}</Text>
      <Text weight={bold ? 'bold' : 'semibold'} style={{ fontSize: bold ? 17 : 14 }}>{value}</Text>
    </View>
  );
}

// Hold some units for a few days, for a fee. More units or more days cost more, and the screen shows exactly how.
export default function Reserve() {
  const { variantId, slug, qty: q0 } = useLocalSearchParams<{ variantId: string; slug: string; qty?: string }>();
  const { profile, ready } = useAccount();
  const qc = useQueryClient();
  const [qty, setQty] = useState(Math.max(1, Number(q0) || 1));
  const [days, setDays] = useState(3);
  const [done, setDone] = useState<Reservation | null>(null);
  const vid = Number(variantId);

  const product = useQuery({ queryKey: ['product', slug, '', !!profile], queryFn: () => getProduct(String(slug), null) });
  const quote = useQuery({
    queryKey: ['rquote', vid, qty, days],
    queryFn: () => reservationQuote({ variantId: vid, qty, days }),
    enabled: !!profile && !!vid,
    placeholderData: (prev) => prev,
    retry: false,
  });
  const pay = useMutation({
    mutationFn: () => reserve({ variantId: vid, qty, days }),
    onSuccess: (r) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setDone(r);
      qc.invalidateQueries({ queryKey: ['product'] });
      qc.invalidateQueries({ queryKey: ['items'] });
      qc.invalidateQueries({ queryKey: ['reservations'] });
    },
  });

  if (ready && !profile) {
    return (
      <View style={{ padding: 16, gap: 12 }}>
        <Text variant="h1">Sign in to reserve</Text>
        <Text variant="small" style={{ fontSize: 14 }}>Reservations belong to an account, so you can find them later and we can tell you when one is about to end.</Text>
        <Button label="Sign in" onPress={() => router.replace('/login' as Href)} />
      </View>
    );
  }

  if (profile && !profile.can_reserve) {
    return <View style={{ padding: 16 }}><Notice>Reservations are not open to your account yet. You can order this on WhatsApp.</Notice></View>;
  }

  const p = product.data;
  const v = p?.variants.find((x) => x.id === vid);
  const q = quote.data;

  if (done) {
    return (
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <View style={[card, { padding: 20, alignItems: 'center', gap: 6 }]}>
          <BadgeCheck size={44} color={colors.brand} strokeWidth={1.5} />
          <Text variant="h1">Reserved</Text>
          <Text variant="small" style={{ textAlign: 'center', fontSize: 14 }}>{done.qty} x {done.item.name}, {done.item.label} is held for you until {fmtDateTime(done.expires_at)}.</Text>
          <View style={{ marginTop: 10, backgroundColor: colors.cream, borderRadius: radius.md, paddingVertical: 10, paddingHorizontal: 20, alignItems: 'center' }}>
            <Text variant="tiny">Reservation code</Text>
            <Text weight="bold" style={{ fontSize: 24, letterSpacing: 1 }}>{done.code}</Text>
          </View>
        </View>
        <View style={[card, { padding: 16 }]}>
          <Row label="Fee paid (test payment)" value={money(done.fee)} bold />
          <Text variant="tiny">Payment reference {done.payment_ref}. No real money was taken.</Text>
        </View>
        <Text variant="small" style={{ fontSize: 14 }}>To buy it, message us on WhatsApp with this code, or visit before the time ends. If the time runs out the items go back on sale.</Text>
        <Button label="See my reservations" onPress={() => router.replace('/reservations' as Href)} />
        <Button variant="ghost" label="Done" onPress={() => router.back()} />
      </ScrollView>
    );
  }

  const maxDays = q?.max_days ?? 7;
  const dayChoices = [1, 2, 3, 4, 5, 6, 7].filter((d) => d <= maxDays);
  const stock = v?.stock ?? q?.available ?? 1;

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }} keyboardShouldPersistTaps="handled">
      {p && v && (
        <View style={[card, { padding: 12, flexDirection: 'row', gap: 12, alignItems: 'center' }]}>
          <Photo uri={p.image_url} style={{ width: 64, height: 64, borderRadius: radius.md }} />
          <View style={{ flex: 1 }}>
            <Text weight="semibold" numberOfLines={2}>{p.name}</Text>
            <Text variant="tiny">{v.label}, {money(v.price)} each</Text>
            <Text variant="tiny">{placeOf(p)}</Text>
          </View>
        </View>
      )}

      <View style={{ gap: 8 }}>
        <Text weight="semibold" style={{ fontSize: 13 }}>How many units?</Text>
        <Stepper value={qty} max={Math.max(1, stock)} onChange={setQty} />
        <Text variant="tiny">{stock} available.</Text>
      </View>

      <View style={{ gap: 8 }}>
        <Text weight="semibold" style={{ fontSize: 13 }}>For how long?</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {dayChoices.map((d) => <Chip key={d} label={plural(d, 'day')} selected={d === days} onPress={() => setDays(d)} />)}
        </View>
      </View>

      {quote.isError ? <Notice tone="error">{(quote.error as Error).message}</Notice> : null}
      {q ? (
        <View style={[card, { padding: 16 }]}>
          <Text variant="h2" style={{ marginBottom: 6 }}>The fee</Text>
          <Row label={`${q.rate_pct}% of ${money(q.item_total)}, for ${plural(q.days, 'day')}`} value={money(q.by_value)} />
          <Row label={`Space: ${money(q.unit_fee)} a unit a day, ${plural(q.qty, 'unit')}, ${plural(q.days, 'day')}`} value={money(q.by_units)} />
          {q.fee > q.by_value + q.by_units ? <Row label="The smallest fee we charge" value={money(q.min_fee)} /> : null}
          <Divider style={{ marginVertical: 8 }} />
          <Row label="Fee to pay now" value={money(q.fee)} bold />
          <Text variant="tiny" style={{ marginTop: 4 }}>About {money(q.per_unit)} for each unit. The more units you hold, and the longer, the higher the fee.</Text>
        </View>
      ) : null}

      <Notice>Test payment: this stage uses a pretend payment, so no real money is taken.</Notice>
      {pay.isError ? <Notice tone="error">{(pay.error as Error).message}</Notice> : null}
      <Button label={q ? `Pay ${money(q.fee)} and reserve` : 'Reserve'} loading={pay.isPending} disabled={!q || quote.isError || stock < 1} onPress={() => pay.mutate()} />
      <Text variant="tiny">Cancelling puts the items back on sale at once, but the fee is not refunded: it paid for the days they were held.</Text>
    </ScrollView>
  );
}
