import { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, View } from 'react-native';
import Constants from 'expo-constants';
import { router, type Href } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useInbox } from '@/components/InboxBell';
import { Bell, ChevronRight, Clock, LocateFixed, MessageCircle, Receipt, Handshake, Inbox, Search } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NearChip } from '@/components/FilterBar';
import { SelectField } from '@/components/OptionSheet';
import { Button, Divider, Field, Notice, Text } from '@/components/ui';
import { ApiError, changePassword, deleteMe, updateMe } from '@/lib/api';
import { SITE_URL } from '@/lib/config';
import { colors, radius } from '@/lib/theme';
import { waLink } from '@/lib/whatsapp';
import { MOTTO } from '@/lib/brand';
import { useAccount } from '@/state/account';
import { usePush } from '@/state/push';
import { useShop } from '@/state/shop';

const card = { backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line } as const;

function Row({ label, hint, onPress, icon: Icon }: { label: string; hint?: string; onPress: () => void; icon?: typeof Bell }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ minHeight: 56, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: pressed ? colors.sand : 'transparent' })}>
      {Icon ? <Icon size={20} color={colors.brand} strokeWidth={1.75} /> : null}
      <View style={{ flex: 1 }}>
        <Text weight="semibold">{label}</Text>
        {hint ? <Text variant="tiny">{hint}</Text> : null}
      </View>
      <ChevronRight size={18} color={colors.muted} strokeWidth={1.75} />
    </Pressable>
  );
}

export default function Account() {
  const insets = useSafeAreaInsets();
  const { shop } = useShop();
  const { profile, ready, setProfile, setToken, signOut } = useAccount();
  const push = usePush();
  const unread = useInbox().data?.unread ?? 0;
  const [f, setF] = useState({ name: '', district: '', area: '' });
  const [pw, setPw] = useState({ current: '', next: '' });
  const [del, setDel] = useState('');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState<{ tone?: 'error'; text: string } | null>(null);

  useEffect(() => { if (profile) setF({ name: profile.name, district: profile.district || '', area: profile.area || '' }); }, [profile]);

  const run = (key: string, fn: () => Promise<void>) => async () => {
    setBusy(key);
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      setMsg({ tone: 'error', text: e instanceof ApiError || e instanceof Error ? e.message : 'Something went wrong.' });
    } finally {
      setBusy('');
    }
  };
  const web = (path: string) => WebBrowser.openBrowserAsync(`${SITE_URL}${path}`).catch(() => {});

  return (
    <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 24, paddingHorizontal: 16, paddingBottom: 40, gap: 16 }}>
      <Text variant="title">Account</Text>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}

      {!ready ? null : !profile ? (
        <View style={[card, { padding: 16, gap: 12 }]}>
          <Text variant="h2">Sign in for more</Text>
          <Text variant="small" style={{ fontSize: 14, lineHeight: 20 }}>An account is optional. It shows you the offers closest to you, and fills in your name and place in the cart. You can order on WhatsApp without one.</Text>
          <Button label="Sign in" onPress={() => router.push('/login' as Href)} />
          <Button variant="secondary" label="Create an account" onPress={() => router.push('/register' as Href)} />
        </View>
      ) : (
        <>
          <Text variant="small">Phone number {profile.phone}</Text>
          <View style={[card, { padding: 16, gap: 14 }]}>
            <Text variant="h2">Your details</Text>
            <Text variant="small">These are filled in for you in the cart.</Text>
            <Field label="Name" value={f.name} onChangeText={(v) => setF({ ...f, name: v })} />
            <SelectField label="District" value={f.district} placeholder="Choose your district" searchable options={shop.districts.map((d) => ({ value: d, label: d }))} onSelect={(d) => setF({ ...f, district: d })} />
            <Field label="Town, area or landmark" value={f.area} onChangeText={(v) => setF({ ...f, area: v })} />
            <Button label="Save changes" loading={busy === 'save'} onPress={run('save', async () => { setProfile(await updateMe(f)); setMsg({ text: 'Details saved.' }); })} />
          </View>
          <View style={[card, { padding: 16, gap: 10 }]}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><LocateFixed size={18} color={colors.brand} strokeWidth={1.75} /><Text variant="h2">Near me</Text></View>
            <Text variant="small">Turn on your location to see the closest offers first. It stays on this phone. We do not save it.</Text>
            <View style={{ flexDirection: 'row' }}><NearChip /></View>
          </View>
        </>
      )}

      {profile && (profile.can_reserve || profile.beta) ? (
        <View style={card}>
          {profile.can_reserve ? <Row icon={Clock} label="My reservations" hint="Items you are holding" onPress={() => router.push('/reservations' as Href)} /> : null}
          {profile.beta ? <>{profile.can_reserve ? <Divider /> : null}<Row icon={Receipt} label="My warehouse orders" hint="Beta: receipts, QR codes and tracking" onPress={() => router.push('/orders' as Href)} /></> : null}
        </View>
      ) : null}

      {profile ? (
        <View style={card}>
          <Row icon={Inbox} label="Inbox" hint={unread ? `${unread} unread` : 'Answers and updates'} onPress={() => router.push('/inbox' as Href)} />
          <Divider />
          <Row icon={Search} label="Request a product" hint="Tell us what you cannot find" onPress={() => router.push('/request' as Href)} />
          {profile.beta ? <><Divider /><Row icon={Handshake} label="We are buying" hint="Beta: sell to AHM" onPress={() => router.push('/buying' as Href)} /></> : null}
        </View>
      ) : null}

      <View style={card}>
        <Row icon={Bell} label="Notifications" hint={push.enabled ? 'On' : 'Daily deals, new arrivals, farm inputs'} onPress={() => router.push('/notifications' as Href)} />
        <Divider />
        <Row icon={MessageCircle} label="Message us on WhatsApp" onPress={() => Linking.openURL(waLink(shop.whatsapp))} />
      </View>

      <View style={card}>
        {[['About', '/about'], ['Delivery', '/delivery'], ['Returns', '/returns'], ['Terms', '/terms'], ['Privacy', '/privacy'], ['Contact', '/contact']].map(([label, path], n) => (
          <View key={path}>{n > 0 && <Divider />}<Row label={label} onPress={() => web(path)} /></View>
        ))}
      </View>

      <View style={card}>
        {([['Facebook', shop.social.facebook], ['WhatsApp group', shop.social.whatsappGroup], ['TikTok', shop.social.tiktok]] as const).filter(([, u]) => !!u).map(([label, url], n) => (
          <View key={label}>{n > 0 && <Divider />}<Row label={label} onPress={() => Linking.openURL(url)} /></View>
        ))}
      </View>

      {profile && (
        <>
          <View style={[card, { padding: 16, gap: 12 }]}>
            <Text variant="h2">Change password</Text>
            <Field label="Current password" secureTextEntry autoComplete="current-password" value={pw.current} onChangeText={(v) => setPw({ ...pw, current: v })} />
            <Field label="New password" hint="at least 8 characters" secureTextEntry autoComplete="new-password" value={pw.next} onChangeText={(v) => setPw({ ...pw, next: v })} />
            <Button variant="secondary" label="Change password" loading={busy === 'pw'} onPress={run('pw', async () => { const r = await changePassword(pw); await setToken(r.token); setPw({ current: '', next: '' }); setMsg({ text: 'Password changed. Other devices are signed out.' }); })} />
          </View>
          <Button variant="secondary" label="Sign out" onPress={async () => { await signOut(); }} />
          <View style={[card, { padding: 16, gap: 12 }]}>
            <Text variant="h2">Delete my account</Text>
            <Text variant="small">This removes your name, phone number, district and area from the shop. It cannot be undone.</Text>
            <Field label="Your password" secureTextEntry autoComplete="current-password" value={del} onChangeText={setDel} />
            <Button
              variant="danger"
              label="Delete my account"
              loading={busy === 'del'}
              onPress={() => Alert.alert('Delete your account?', 'This cannot be undone.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: run('del', async () => { await deleteMe({ password: del }); await signOut(); setDel(''); setMsg({ text: 'Your account was deleted.' }); }) },
              ])}
            />
          </View>
        </>
      )}
      <Text weight="semibold" style={{ textAlign: 'center', color: colors.brand, marginTop: 8 }}>{MOTTO}</Text>
      <Text variant="tiny" style={{ textAlign: 'center' }}>AHM {Constants.expoConfig?.version}</Text>
    </ScrollView>
  );
}
