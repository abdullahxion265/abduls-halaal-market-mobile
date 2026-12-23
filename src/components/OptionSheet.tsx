import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, TextInput, View } from 'react-native';
import { Check, Search, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, radius, TAP } from '@/lib/theme';
import { Text } from './ui';

export type Option = { value: string; label: string; hint?: string };

// A list that slides up from the bottom: for choosing a district, or how to sort.
export function OptionSheet({
  visible, title, options, value, onSelect, onClose, searchable,
}: {
  visible: boolean; title: string; options: Option[]; value: string; onSelect: (v: string) => void; onClose: () => void; searchable?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const shown = useMemo(() => options.filter((o) => !q.trim() || o.label.toLowerCase().includes(q.trim().toLowerCase())), [options, q]);
  const done = (v: string) => { setQ(''); onSelect(v); onClose(); };
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable accessibilityLabel="Close" onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(10,20,14,0.45)' }} />
      <View style={{ backgroundColor: colors.cream, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, maxHeight: '75%', paddingBottom: insets.bottom + 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 20, paddingRight: 8, paddingTop: 8 }}>
          <Text variant="h2">{title}</Text>
          <Pressable accessibilityLabel="Close" onPress={onClose} style={{ width: TAP, height: TAP, alignItems: 'center', justifyContent: 'center' }}><X size={22} color={colors.ink} strokeWidth={1.75} /></Pressable>
        </View>
        {searchable && (
          <View style={{ marginHorizontal: 16, marginBottom: 8, minHeight: 44, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 8 }}>
            <Search size={16} color={colors.muted} strokeWidth={1.75} />
            <TextInput value={q} onChangeText={setQ} placeholder="Search" placeholderTextColor={colors.muted} style={{ flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.ink }} />
          </View>
        )}
        <FlatList
          data={shown}
          keyExtractor={(o) => o.value || '_none'}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item: o }) => (
            <Pressable accessibilityRole="button" accessibilityState={{ selected: o.value === value }} onPress={() => done(o.value)} style={({ pressed }) => ({ minHeight: TAP + 4, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: pressed ? colors.sand : 'transparent' })}>
              <View style={{ flex: 1 }}>
                <Text weight={o.value === value ? 'bold' : 'medium'}>{o.label}</Text>
                {o.hint ? <Text variant="tiny">{o.hint}</Text> : null}
              </View>
              {o.value === value ? <Check size={20} color={colors.brand} strokeWidth={2} /> : null}
            </Pressable>
          )}
          ListEmptyComponent={<Text variant="small" style={{ padding: 20 }}>Nothing matches.</Text>}
        />
      </View>
    </Modal>
  );
}

// Looks like a text field, opens an OptionSheet.
export function SelectField({ label, value, placeholder, options, onSelect, searchable, title }: { label: string; value: string; placeholder: string; options: Option[]; onSelect: (v: string) => void; searchable?: boolean; title?: string }) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <View>
      <Text weight="semibold" style={{ fontSize: 13, marginBottom: 6 }}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${current?.label ?? placeholder}`} onPress={() => setOpen(true)} style={{ minHeight: TAP, borderRadius: radius.md, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.white, paddingHorizontal: 14, justifyContent: 'center' }}>
        <Text style={{ color: current ? colors.ink : colors.muted }}>{current?.label ?? placeholder}</Text>
      </Pressable>
      <OptionSheet visible={open} title={title ?? label} options={options} value={value} onSelect={onSelect} onClose={() => setOpen(false)} searchable={searchable} />
    </View>
  );
}
