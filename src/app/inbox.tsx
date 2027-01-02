import { useEffect } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useInbox } from '@/components/InboxBell';
import { Notice, Text } from '@/components/ui';
import { readInbox } from '@/lib/api';
import { fmtDateTime } from '@/lib/format';
import { colors, radius } from '@/lib/theme';
import { safePath } from '@/push';

export default function InboxScreen() {
  const inbox = useInbox();
  const client = useQueryClient();
  const unread = inbox.data?.unread ?? 0;
  // Read on leaving, so the new ones stay marked while you look at them.
  useEffect(() => () => { if (unread) readInbox().then(() => client.invalidateQueries({ queryKey: ['inbox'] })).catch(() => {}); }, [unread, client]);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 10 }}>
      {inbox.error ? <Notice tone="error">{inbox.error.message}</Notice> : null}
      {inbox.data && !inbox.data.items.length ? <Notice>Nothing yet. Answers and updates from the shop show here.</Notice> : null}
      {inbox.data?.items.map((n) => {
        const path = safePath(n.path);
        return (
          <Pressable key={n.id} disabled={!path || path === '/'} onPress={() => router.push(path as Href)} style={{ backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: n.read ? colors.line : colors.brand, padding: 14, gap: 4 }}>
            <View><Text weight="bold">{n.title}</Text></View>
            <Text variant="small">{n.body}</Text>
            <Text variant="tiny">{fmtDateTime(n.created_at)}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
