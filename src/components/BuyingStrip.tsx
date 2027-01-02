import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react-native';
import { Text } from '@/components/ui';
import { getBuying } from '@/lib/api';
import { money } from '@/lib/format';
import { colors, radius } from '@/lib/theme';
import { useAccount } from '@/state/account';

// One slim card in the farm area, for testers only, and it can be closed.
export function BuyingStrip() {
  const { profile } = useAccount();
  const [hidden, setHidden] = useState(false);
  const board = useQuery({ queryKey: ['buying'], queryFn: getBuying, enabled: !!profile?.beta });
  if (!profile?.beta || hidden) return null;
  const posts = board.data?.posts.slice(0, 2) ?? [];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, paddingLeft: 14 }}>
      <View style={{ flex: 1, paddingVertical: 10, gap: 6 }}>
        {posts.map((p) => <Text key={p.id} variant="small"><Text variant="small" weight="bold">We are buying:</Text> {p.item}, {money(p.price)} per {p.unit}</Text>)}
        <View style={{ flexDirection: 'row', gap: 18 }}>
          {posts.length ? <Text weight="semibold" style={{ color: colors.brand, paddingVertical: 8 }} onPress={() => router.push('/buying' as Href)}>I have some</Text> : null}
          <Text weight="semibold" style={{ color: colors.brand, paddingVertical: 8 }} onPress={() => router.push('/request?kind=bulk' as Href)}>Need bulk produce?</Text>
        </View>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => setHidden(true)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
        <X size={16} color={colors.muted} />
      </Pressable>
    </View>
  );
}
