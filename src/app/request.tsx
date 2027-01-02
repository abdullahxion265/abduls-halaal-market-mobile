import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SelectField } from '@/components/OptionSheet';
import { Button, Chip, Field, Notice, Text } from '@/components/ui';
import { getMyRequests, sendRequest } from '@/lib/api';
import { colors, radius } from '@/lib/theme';
import { useAccount } from '@/state/account';
import { useShop } from '@/state/shop';

const STATES = { new: 'Received', looking: 'We are looking', found: 'Found', unavailable: 'Not available for now', closed: 'Closed' };

export default function RequestProduct() {
  const { kind, item } = useLocalSearchParams<{ kind?: string; item?: string }>();
  const { profile } = useAccount();
  const { shop } = useShop();
  const client = useQueryClient();
  const [f, setF] = useState({ kind: kind === 'bulk' ? 'bulk' : 'product', item: item ?? '', qty: '', unit: '', district: '', details: '' });
  const mine = useQuery({ queryKey: ['requests'], queryFn: getMyRequests, enabled: !!profile });
  const bulk = !!profile?.beta && f.kind === 'bulk';
  const send = useMutation({
    mutationFn: () => sendRequest({ ...f, kind: bulk ? 'bulk' : 'product', district: f.district || profile?.district || '' }),
    onSuccess: () => { setF({ ...f, item: '', qty: '', unit: '', details: '' }); client.invalidateQueries({ queryKey: ['requests'] }); },
  });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });

  if (!profile) {
    return (
      <View style={{ padding: 16, gap: 12 }}>
        <Notice>Sign in or create an account to request a product.</Notice>
        <Button label="Sign in" onPress={() => router.push('/login' as Href)} />
      </View>
    );
  }
  return (
    <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 14 }}>
      <Text variant="small">Tell us what you cannot find. We will answer in your inbox.</Text>
      {profile.beta ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="A product" selected={!bulk} onPress={() => set('kind')('product')} />
          <Chip label="Bulk farm produce" selected={bulk} onPress={() => set('kind')('bulk')} />
        </View>
      ) : null}
      <Field label="What do you need?" value={f.item} maxLength={100} onChangeText={set('item')} />
      <Field label="How much?" hint={bulk ? undefined : 'optional'} keyboardType="decimal-pad" value={f.qty} onChangeText={set('qty')} />
      <Field label="Unit" hint="kg, bags, pieces" value={f.unit} onChangeText={set('unit')} />
      <SelectField label="District" value={f.district || profile.district || ''} placeholder="Choose" searchable options={shop.districts.map((d) => ({ value: d, label: d }))} onSelect={set('district')} />
      <Field label="Anything else?" hint="optional" value={f.details} maxLength={500} onChangeText={set('details')} />
      {send.error ? <Notice tone="error">{send.error.message}</Notice> : send.isSuccess ? <Notice>Sent.</Notice> : null}
      <Button label="Send request" loading={send.isPending} disabled={f.item.trim().length < 2 || (bulk && (!f.qty || !f.unit))} onPress={() => send.mutate()} />
      {mine.data?.length ? <Text variant="h2">Your requests</Text> : null}
      {mine.data?.map((q) => (
        <View key={q.id} style={{ backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 14, gap: 4 }}>
          <Text weight="semibold">{q.item}{q.qty ? `, ${q.qty} ${q.unit ?? ''}` : ''}</Text>
          <Text variant="small">{STATES[q.status]}{q.reply ? `. ${q.reply}` : ''}</Text>
        </View>
      ))}
    </ScrollView>
  );
}
