import { Linking, ScrollView, Switch, View } from 'react-native';
import { Bell } from 'lucide-react-native';
import { SelectField } from '@/components/OptionSheet';
import { Button, Divider, Notice, Text } from '@/components/ui';
import { CHANNELS } from '@/push';
import { colors, radius } from '@/lib/theme';
import { usePush } from '@/state/push';
import { useShop } from '@/state/shop';

const card = { backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line } as const;

export default function NotificationsScreen() {
  const push = usePush();
  const { shop } = useShop();

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
      {push.unsupported ? <Notice>{push.unsupported}</Notice> : null}
      {push.permission === 'denied' && !push.unsupported ? (
        <Notice tone="error">
          <Text style={{ color: colors.danger, fontSize: 14, lineHeight: 20 }}>Notifications are blocked for AHM in your phone settings.</Text>
          <Text weight="semibold" onPress={() => Linking.openSettings()} style={{ color: colors.danger, marginTop: 6, textDecorationLine: 'underline' }}>Open settings</Text>
        </Notice>
      ) : null}
      {push.message ? <Notice tone={/blocked|could not|not linked|switched off/i.test(push.message) ? 'error' : undefined}>{push.message}</Notice> : null}

      <View style={[card, { padding: 16, gap: 12 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Bell size={22} color={colors.brand} strokeWidth={1.75} />
          <View style={{ flex: 1 }}>
            <Text variant="h2">{push.enabled ? 'Notifications are on' : 'Notifications are off'}</Text>
            <Text variant="small">{push.enabled ? 'You will hear about what you choose below.' : 'Turn them on to hear about daily deals and new stock.'}</Text>
          </View>
        </View>
        {push.enabled
          ? <Button variant="secondary" label="Turn off" loading={push.busy} onPress={push.disable} />
          : <Button label="Turn on notifications" loading={push.busy} disabled={!!push.unsupported} onPress={() => push.enable()} />}
      </View>

      <View style={card}>
        {CHANNELS.map((c, n) => (
          <View key={c.id}>
            {n > 0 && <Divider />}
            <View style={{ minHeight: 64, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text weight="semibold">{c.name}</Text>
                <Text variant="tiny">{c.description}</Text>
              </View>
              <Switch
                value={push.prefs[c.id]}
                onValueChange={(v) => push.update({ [c.id]: v })}
                trackColor={{ true: colors.brand, false: colors.lineStrong }}
                thumbColor={colors.white}
                accessibilityLabel={c.name}
              />
            </View>
          </View>
        ))}
      </View>

      <View style={[card, { padding: 16, gap: 8 }]}>
        <SelectField
          label="Your district"
          value={push.prefs.district}
          placeholder="Any district"
          searchable
          options={[{ value: '', label: 'Any district' }, ...shop.districts.map((d) => ({ value: d, label: d }))]}
          onSelect={(d) => push.update({ district: d })}
        />
        <Text variant="tiny">Optional. Pick your district and we can tell you about offers there. Leave it empty to hear about everything.</Text>
      </View>

      {push.enabled ? <Button variant="secondary" label="Send me a test notification" loading={push.busy} onPress={push.test} /> : null}
      <Text variant="tiny">We keep a notification address for this phone, your choices above and your district, if you pick one. Turn notifications off and we delete the address. We never store your location from the app.</Text>
    </ScrollView>
  );
}
