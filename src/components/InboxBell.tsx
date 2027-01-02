import { Pressable, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Bell } from 'lucide-react-native';
import { Text } from '@/components/ui';
import { getInbox } from '@/lib/api';
import { colors } from '@/lib/theme';
import { useAccount } from '@/state/account';

export const useInbox = () => {
  const { profile } = useAccount();
  return useQuery({ queryKey: ['inbox'], queryFn: getInbox, enabled: !!profile, refetchInterval: 60000 });
};

// Quiet bell for signed-in shoppers, with the number of unread messages.
export function InboxBell() {
  const { profile } = useAccount();
  const unread = useInbox().data?.unread ?? 0;
  if (!profile) return null;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Inbox, ${unread} unread`} onPress={() => router.push('/inbox' as Href)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      <Bell size={22} color={colors.white} strokeWidth={1.75} />
      {unread > 0 ? (
        <View style={{ position: 'absolute', top: 4, right: 4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#FBBF24', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
          <Text weight="bold" style={{ fontSize: 11, lineHeight: 14, color: '#18221D' }}>{unread > 9 ? '9+' : unread}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}
