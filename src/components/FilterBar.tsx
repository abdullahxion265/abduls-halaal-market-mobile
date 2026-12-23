import { useState } from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { Loader, LocateFixed, SlidersHorizontal } from 'lucide-react-native';
import { useFilters, type Scope } from '@/state/filters';
import { useNear } from '@/state/near';
import { colors } from '@/lib/theme';
import { OptionSheet } from './OptionSheet';
import { Chip, Notice, Text } from './ui';

export function NearChip() {
  const near = useNear();
  if (!near.signedIn) return <Chip icon={LocateFixed} label="Sign in to see what is near you" onPress={() => router.push('/login' as Href)} />;
  if (near.status === 'asking') return <Chip icon={Loader} label="Finding you..." />;
  return <Chip icon={LocateFixed} selected={near.active} label={near.active ? 'Near me is on' : 'Show what is near me'} onPress={near.active ? near.turnOff : near.turnOn} />;
}

const NEAR_HELP: Record<string, string> = {
  denied: 'Location is blocked for AHM. Allow it in your phone settings, then try again.',
  failed: 'We could not find your location. Check that location is switched on, then try again.',
};

// Sort, Near me and Filters in one scrolling row. The Filters button opens a full screen.
export function FilterBar({ scope }: { scope: Scope }) {
  const near = useNear();
  const { filters, count, patch, reset } = useFilters(scope);
  const [sorting, setSorting] = useState(false);
  const base = near.active ? 'nearest' : 'newest';
  const sort = filters.sort || base;
  const labels: Record<string, string> = { nearest: 'Nearest first', newest: 'Newest first', price_asc: 'Price: low to high', price_desc: 'Price: high to low' };
  const dirty = count > 0 || (filters.sort && filters.sort !== base);

  return (
    <View style={{ gap: 8 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
        <Chip label={labels[sort]} onPress={() => setSorting(true)} />
        <NearChip />
        <Chip icon={SlidersHorizontal} label="Filters" badge={count} onPress={() => router.push(`/filters?scope=${scope}` as Href)} />
        {dirty ? <Chip label="Clear" onPress={reset} /> : null}
      </ScrollView>
      {NEAR_HELP[near.status] ? (
        <View style={{ paddingHorizontal: 16 }}>
          <Notice tone="error">
            <Text style={{ color: colors.danger, fontSize: 14, lineHeight: 20 }}>{NEAR_HELP[near.status]}</Text>
            {near.status === 'denied' ? <Text weight="semibold" onPress={() => Linking.openSettings()} style={{ color: colors.danger, marginTop: 6, textDecorationLine: 'underline' }}>Open settings</Text> : null}
          </Notice>
        </View>
      ) : null}
      <OptionSheet
        visible={sorting}
        title="Sort by"
        value={sort}
        onClose={() => setSorting(false)}
        onSelect={(v) => patch({ sort: v === base ? '' : v })}
        options={[...(near.active ? [{ value: 'nearest', label: labels.nearest }] : []), { value: 'newest', label: labels.newest }, { value: 'price_asc', label: labels.price_asc }, { value: 'price_desc', label: labels.price_desc }]}
      />
    </View>
  );
}
