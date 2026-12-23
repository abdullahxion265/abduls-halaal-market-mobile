import { ScrollView, Switch, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SelectField } from '@/components/OptionSheet';
import { Button, Field, Text } from '@/components/ui';
import { usePlaces } from '@/lib/queries';
import { colors, radius } from '@/lib/theme';
import { useAccount } from '@/state/account';
import { useFilters, type Scope } from '@/state/filters';
import { useShop } from '@/state/shop';

// Shown as a full screen from the Filters button. Changes apply as you make them: "Show results" just closes it.
export default function FiltersScreen() {
  const { scope = 'home' } = useLocalSearchParams<{ scope?: Scope }>();
  const { filters, patch, reset } = useFilters(scope);
  const { shop } = useShop();
  const { profile } = useAccount();
  const places = usePlaces();
  const stocked = (places.data ?? []).map((p) => ({ value: p.district, label: p.district, hint: `${p.offers} ${p.offers === 1 ? 'offer' : 'offers'}` }));
  const any = (label: string) => ({ value: '', label });

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 20 }} keyboardShouldPersistTaps="handled">
        <SelectField label="Dispatched from" value={filters.district} placeholder="Any district" options={[any('Any district'), ...stocked]} onSelect={(v) => patch({ district: v })} searchable />
        <View style={{ gap: 6 }}>
          <SelectField label="Can be delivered to" value={filters.reach} placeholder="Anywhere" options={[any('Anywhere'), ...shop.districts.map((d) => ({ value: d, label: d }))]} onSelect={(v) => patch({ reach: v })} searchable />
          {profile?.district && filters.reach !== profile.district ? (
            <Text weight="semibold" color={colors.brand} onPress={() => patch({ reach: profile.district! })} style={{ textDecorationLine: 'underline', minHeight: 32 }}>Use my district, {profile.district}</Text>
          ) : null}
        </View>
        <View style={{ gap: 6 }}>
          <Text weight="semibold" style={{ fontSize: 13 }}>Price in MK</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Field label="Minimum" keyboardType="number-pad" placeholder="Min" value={filters.min} onChangeText={(v) => patch({ min: v.replace(/\D/g, '') })} style={{ flex: 1 }} />
            <Field label="Maximum" keyboardType="number-pad" placeholder="Max" value={filters.max} onChangeText={(v) => patch({ max: v.replace(/\D/g, '') })} style={{ flex: 1 }} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 16, minHeight: 56 }}>
          <Text weight="semibold">In stock only</Text>
          <Switch value={filters.instock} onValueChange={(v) => patch({ instock: v })} trackColor={{ true: colors.brand, false: colors.lineStrong }} thumbColor={colors.white} accessibilityLabel="In stock only" />
        </View>
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 10, padding: 16, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.line }}>
        <Button variant="secondary" label="Reset" onPress={reset} style={{ flex: 1 }} />
        <Button label="Show results" onPress={() => router.back()} style={{ flex: 2 }} />
      </View>
    </View>
  );
}
