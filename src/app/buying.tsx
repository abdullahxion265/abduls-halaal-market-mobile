import { useState } from 'react';
import { ScrollView, Switch, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Field, Notice, Text } from '@/components/ui';
import { getBuying, sendOffer, setBuyAlerts } from '@/lib/api';
import { money } from '@/lib/format';
import { colors, radius } from '@/lib/theme';
import type { BuyingPost } from '@/lib/types';
import { useAccount } from '@/state/account';

const card = { backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 14, gap: 10 } as const;

function Post({ p }: { p: BuyingPost }) {
  const client = useQueryClient();
  const [qty, setQty] = useState('');
  const [note, setNote] = useState('');
  const send = useMutation({ mutationFn: () => sendOffer(p.id, { qty: Number(qty), note }), onSuccess: () => { setQty(''); setNote(''); client.invalidateQueries({ queryKey: ['buying'] }); } });
  return (
    <View style={card}>
      <Text variant="h2">{p.item}</Text>
      <Text weight="bold" style={{ fontSize: 20, color: colors.brand }}>{money(p.price)} per {p.unit}</Text>
      <Text variant="small">{[p.qty_wanted && `Wanted: ${p.qty_wanted}`, p.location && `Deliver to ${p.location}`, p.closes_on && `Until ${p.closes_on}`, p.details].filter(Boolean).join('. ')}</Text>
      <Field label={`How many ${p.unit} do you have?`} keyboardType="decimal-pad" value={qty} onChangeText={setQty} />
      <Field label="Where you are, when it is ready" value={note} maxLength={300} onChangeText={setNote} />
      {send.error ? <Notice tone="error">{send.error.message}</Notice> : send.isSuccess ? <Notice>Offer sent. We will answer in your inbox.</Notice> : null}
      <Button label="I have this" disabled={!(Number(qty) > 0)} loading={send.isPending} onPress={() => send.mutate()} />
    </View>
  );
}

export default function Buying() {
  const { profile } = useAccount();
  const client = useQueryClient();
  const board = useQuery({ queryKey: ['buying'], queryFn: getBuying, enabled: !!profile?.beta, staleTime: 0 });
  const alerts = useMutation({ mutationFn: setBuyAlerts, onSettled: () => client.invalidateQueries({ queryKey: ['buying'] }) });

  if (!profile?.beta) return <View style={{ padding: 16 }}><Notice>This is not open to your account yet.</Notice></View>;
  return (
    <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 14 }}>
      <View style={[card, { flexDirection: 'row', alignItems: 'center' }]}>
        <Text style={{ flex: 1 }}>Alert my phone when AHM starts buying something new. Turn notifications on first.</Text>
        <Switch accessibilityLabel="Phone alerts" value={alerts.variables ?? board.data?.alerts ?? false} onValueChange={(v) => alerts.mutate(v)} trackColor={{ true: colors.brand }} />
      </View>
      {board.data?.posts.map((p) => <Post key={p.id} p={p} />)}
      {board.data && !board.data.posts.length ? <Notice>We are not advertising anything right now.</Notice> : null}
      {board.data?.offers.length ? <Text variant="h2">Your offers</Text> : null}
      {board.data?.offers.map((o) => <Text key={o.id} variant="small">{o.item}, {o.qty} {o.unit}: {o.status === 'new' ? 'waiting' : o.status}{o.reply ? `. ${o.reply}` : ''}</Text>)}
    </ScrollView>
  );
}
