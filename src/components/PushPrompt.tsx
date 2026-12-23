import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Bell } from 'lucide-react-native';
import { usePush } from '@/state/push';
import { getJSON, setJSON } from '@/lib/storage';
import { colors, radius } from '@/lib/theme';
import { Button, Text } from './ui';

const KEY = 'ahm_push_prompt';

// A gentle one-time question on the home screen. The phone's own permission box only appears if the shopper says yes.
export function PushPrompt() {
  const push = usePush();
  const [hidden, setHidden] = useState(true);
  useEffect(() => { getJSON<boolean>(KEY, false).then((done) => setHidden(done)); }, []);
  if (hidden || push.enabled || push.unsupported || push.permission !== 'undetermined') return null;
  const close = () => { setHidden(true); setJSON(KEY, true); };
  return (
    <View style={{ marginHorizontal: 16, padding: 16, borderRadius: radius.lg, backgroundColor: colors.sand, gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
        <Bell size={22} color={colors.brand} strokeWidth={1.75} style={{ marginTop: 2 }} />
        <View style={{ flex: 1 }}>
          <Text weight="bold">Hear about daily deals</Text>
          <Text variant="small" style={{ color: colors.ink }}>We tell you when there is a special price or new stock. You choose what you get, and you can switch it off any time.</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button compact label="Turn on" loading={push.busy} onPress={async () => { await push.enable(); close(); }} />
        <Button compact variant="ghost" label="Not now" onPress={close} />
      </View>
    </View>
  );
}
