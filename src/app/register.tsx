import { useState } from 'react';
import { ScrollView } from 'react-native';
import { router, type Href } from 'expo-router';
import { SelectField } from '@/components/OptionSheet';
import { Button, Field, Notice, Text } from '@/components/ui';
import { register } from '@/lib/api';
import { colors } from '@/lib/theme';
import { useAccount } from '@/state/account';
import { useShop } from '@/state/shop';

export default function Register() {
  const { signIn } = useAccount();
  const { shop } = useShop();
  const [f, setF] = useState({ name: '', phone: '', password: '', district: '', area: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k: keyof typeof f) => (v: string) => setF((cur) => ({ ...cur, [k]: v }));
  const ready = f.name.trim().length > 1 && f.phone && f.password.length >= 8 && f.district;

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      await signIn(await register(f));
      router.canGoBack() ? router.back() : router.replace('/' as Href);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create the account.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 16 }}>
      <Text variant="small" style={{ fontSize: 14, lineHeight: 20 }}>Optional. With an account you can turn on your location to see the closest offers first, and your name and place are filled in for you in the cart. You can still order on WhatsApp without one.</Text>
      <Field label="Your name" autoComplete="name" value={f.name} onChangeText={set('name')} />
      <Field label="Phone number" keyboardType="phone-pad" autoComplete="tel" placeholder="0999 123 456" value={f.phone} onChangeText={set('phone')} />
      <Field label="Password" hint="at least 8 characters" secureTextEntry autoComplete="new-password" value={f.password} onChangeText={set('password')} />
      <SelectField label="Your district" value={f.district} placeholder="Choose your district" searchable options={shop.districts.map((d) => ({ value: d, label: d }))} onSelect={set('district')} />
      <Field label="Town, area or landmark" hint="optional" placeholder="For example Machinjiri" value={f.area} onChangeText={set('area')} />
      {!!error && <Notice tone="error">{error}</Notice>}
      <Button label="Create account" loading={busy} disabled={!ready} onPress={submit} />
      <Text variant="tiny">We keep your name, phone number, district and area. Your location is never saved by us: it stays on your phone and is only used to sort the shop.</Text>
      <Text variant="small" style={{ fontSize: 14 }}>Already have an account? <Text weight="semibold" color={colors.brand} onPress={() => router.replace('/login' as Href)} style={{ textDecorationLine: 'underline' }}>Sign in</Text></Text>
    </ScrollView>
  );
}
