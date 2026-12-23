import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { FlatList, Pressable, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, Search, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ItemCard } from '@/components/Cards';
import { Notice, Text } from '@/components/ui';
import { getItems } from '@/lib/api';
import { colors, fonts, radius } from '@/lib/theme';
import { useAccount } from '@/state/account';
import { useNear } from '@/state/near';

// Search matches product names, what makes an offer different, areas and districts. Typing "Limbe" finds what is sold there.
export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const near = useNear();
  const { profile } = useAccount();
  const [text, setText] = useState('');
  const [term, setTerm] = useState('');
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  useEffect(() => { const t = setTimeout(() => setTerm(text.trim()), 300); return () => clearTimeout(t); }, [text]);
  useEffect(() => { const t = setTimeout(() => input.current?.focus(), 150); return () => clearTimeout(t); }, []);
  const q = useQuery({ queryKey: ['search', term, near.key, !!profile], queryFn: () => getItems({ q: term, limit: 30 }, near.coords), enabled: term.length > 0 });

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream, paddingTop: insets.top + 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingBottom: 8 }}>
        <Pressable accessibilityLabel="Back" onPress={() => router.back()} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}><ChevronLeft size={24} color={colors.ink} strokeWidth={1.75} /></Pressable>
        <View style={{ flex: 1, minHeight: 48, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 8 }}>
          <Search size={18} color={colors.muted} strokeWidth={1.75} />
          <TextInput ref={input} value={text} onChangeText={setText} returnKeyType="search" placeholder="Search products or places" placeholderTextColor={colors.muted} accessibilityLabel="Search" style={{ flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.ink }} />
          {text ? <Pressable accessibilityLabel="Clear search" onPress={() => setText('')} hitSlop={10}><X size={18} color={colors.muted} strokeWidth={1.75} /></Pressable> : null}
        </View>
      </View>
      <FlatList
        data={q.data?.items ?? []}
        keyExtractor={(i) => i.slug}
        numColumns={2}
        keyboardShouldPersistTaps="handled"
        columnWrapperStyle={{ gap: 12, paddingHorizontal: 16 }}
        contentContainerStyle={{ gap: 12, paddingBottom: 40, paddingTop: 4 }}
        renderItem={({ item }) => <ItemCard item={item} />}
        ListHeaderComponent={q.data && q.data.total > 0 ? <Text variant="small" style={{ paddingHorizontal: 16, paddingBottom: 4 }}>{`${q.data.total} ${q.data.total === 1 ? 'result' : 'results'}`}</Text> : undefined}
        ListEmptyComponent={
          <View style={{ paddingHorizontal: 16 }}>
            {!term ? <Text variant="small" style={{ fontSize: 14 }}>Type a product, a district or an area, for example Moringa, Zomba or Limbe.</Text>
            : q.isError ? <Notice tone="error">{(q.error as Error).message}</Notice>
            : q.isLoading ? <Text variant="small">Searching...</Text>
            : <Notice>{`Nothing found for "${term}". Try a shorter word.`}</Notice>}
          </View>
        }
      />
    </View>
  );
}
