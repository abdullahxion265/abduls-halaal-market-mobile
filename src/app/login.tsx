import { useState } from 'react';
import { Linking, ScrollView } from 'react-native';
import { router, type Href } from 'expo-router';
import { Button, Field, Notice, Text } from '@/components/ui';
import { login } from '@/lib/api';
import { colors } from '@/lib/theme';
import { waLink } from '@/lib/whatsapp';
import { useAccount } from '@/state/account';
import { useShop } from '@/state/shop';

export const leave = () => (router.canGoBack() ? router.back() : router.replace('/' as Href));

export default function Login() {
  const { signIn } = useAccount();
  const { shop } = useShop();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      await signIn(await login({ phone, password }));
      leave();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not sign in.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 16 }}>
      <Text variant="small" style={{ fontSize: 14, lineHeight: 20 }}>An account is optional. It lets you see what is near you and fills in your details in the cart.</Text>
      <Field label="Phone number" keyboardType="phone-pad" autoComplete="tel" placeholder="0999 123 456" value={phone} onChangeText={setPhone} />
      <Field label="Password" secureTextEntry autoComplete="current-password" value={password} onChangeText={setPassword} onSubmitEditing={submit} />
      {!!error && <Notice tone="error">{error}</Notice>}
      <Button label="Sign in" loading={busy} disabled={!phone || !password} onPress={submit} />
      <Text variant="small" style={{ fontSize: 14 }}>New here? <Text weight="semibold" color={colors.brand} onPress={() => router.replace('/register' as Href)} style={{ textDecorationLine: 'underline' }}>Create an account</Text></Text>
      <Text variant="small" style={{ fontSize: 14 }}>
        Forgot your password?{' '}
        <Text weight="semibold" color={colors.brand} onPress={() => Linking.openURL(waLink(shop.whatsapp, `Hello Abdul's Halaal Market, I forgot my password. My phone number is ${phone || '...'}.`))} style={{ textDecorationLine: 'underline' }}>Message us on WhatsApp</Text>{' '}
        and we will reset it.
      </Text>
    </ScrollView>
  );
}
