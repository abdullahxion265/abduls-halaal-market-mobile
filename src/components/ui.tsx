import { useState, type ComponentType, type ReactNode } from 'react';
import {
  ActivityIndicator, Pressable, Text as RNText, TextInput, View,
  type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { router, type Href } from 'expo-router';
import { Image } from 'expo-image';
import { ChevronLeft, ImageOff, Minus, Plus } from 'lucide-react-native';
import { assetUrl } from '@/lib/config';
import { colors, fonts, radius, TAP } from '@/lib/theme';

type Variant = 'title' | 'h1' | 'h2' | 'body' | 'small' | 'tiny' | 'price';
const sizes: Record<Variant, { fontSize: number; lineHeight: number; weight: keyof typeof fonts; color?: string }> = {
  title: { fontSize: 28, lineHeight: 33, weight: 'bold' },
  h1: { fontSize: 22, lineHeight: 28, weight: 'bold' },
  h2: { fontSize: 17, lineHeight: 23, weight: 'bold' },
  body: { fontSize: 15, lineHeight: 22, weight: 'regular' },
  small: { fontSize: 13, lineHeight: 18, weight: 'regular', color: colors.muted },
  tiny: { fontSize: 12, lineHeight: 16, weight: 'regular', color: colors.muted },
  price: { fontSize: 15, lineHeight: 20, weight: 'bold', color: colors.brand },
};

export function Text({ variant = 'body', weight, color, style, ...rest }: TextProps & { variant?: Variant; weight?: keyof typeof fonts; color?: string }) {
  const s = sizes[variant];
  return <RNText {...rest} style={[{ fontFamily: fonts[weight ?? s.weight], fontSize: s.fontSize, lineHeight: s.lineHeight, color: color ?? s.color ?? colors.ink }, style]} />;
}

type Icon = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

export function Button({
  label, onPress, variant = 'primary', icon: Icon, loading, disabled, style, compact,
}: {
  label: string; onPress?: () => void; variant?: 'primary' | 'secondary' | 'danger' | 'ghost'; icon?: Icon; loading?: boolean;
  disabled?: boolean; style?: StyleProp<ViewStyle>; compact?: boolean;
}) {
  const off = disabled || loading;
  const fg = variant === 'primary' ? colors.white : variant === 'danger' ? colors.danger : variant === 'ghost' ? colors.brand : colors.ink;
  const box: ViewStyle =
    variant === 'primary' ? { backgroundColor: colors.brand }
    : variant === 'danger' ? { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.danger }
    : variant === 'ghost' ? { backgroundColor: 'transparent' }
    : { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.lineStrong };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      onPress={off ? undefined : onPress}
      style={({ pressed }) => [
        { minHeight: compact ? 40 : TAP, borderRadius: radius.pill, paddingHorizontal: compact ? 16 : 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: off ? 0.4 : pressed ? 0.85 : 1 },
        box, pressed && variant === 'primary' ? { backgroundColor: colors.brandHover } : null, style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : Icon ? <Icon size={18} color={fg} strokeWidth={1.75} /> : null}
      <Text weight="semibold" style={{ color: fg, fontSize: compact ? 13 : 15 }}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, icon: Icon, badge }: { label: string; selected?: boolean; onPress?: () => void; icon?: Icon; badge?: number }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 40, paddingHorizontal: 16, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', gap: 6,
        borderWidth: 1, borderColor: selected ? colors.brand : colors.lineStrong, backgroundColor: selected ? colors.brand : colors.white, opacity: pressed ? 0.85 : 1,
      })}
    >
      {Icon ? <Icon size={16} color={selected ? colors.white : colors.brand} strokeWidth={1.75} /> : null}
      <Text weight="semibold" style={{ fontSize: 13, color: selected ? colors.white : colors.ink }}>{label}</Text>
      {badge ? (
        <View style={{ minWidth: 20, height: 20, borderRadius: 10, backgroundColor: selected ? colors.white : colors.brand, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}>
          <Text weight="bold" style={{ fontSize: 11, lineHeight: 14, color: selected ? colors.brand : colors.white }}>{badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function Notice({ children, tone, style }: { children: ReactNode; tone?: 'error'; style?: StyleProp<ViewStyle> }) {
  const bad = tone === 'error';
  return (
    <View accessibilityRole={bad ? 'alert' : undefined} style={[{ borderRadius: radius.md, borderWidth: 1, padding: 16, backgroundColor: bad ? colors.dangerBg : colors.white, borderColor: bad ? colors.dangerLine : colors.line }, style]}>
      {typeof children === 'string' ? <Text variant="small" style={{ color: bad ? colors.danger : colors.muted, fontSize: 14, lineHeight: 20 }}>{children}</Text> : children}
    </View>
  );
}

export function Field({ label, hint, style, ...input }: TextInputProps & { label: string; hint?: string }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={style as StyleProp<ViewStyle>}>
      <Text weight="semibold" style={{ fontSize: 13, marginBottom: 6 }}>{label}{hint ? <Text variant="small">{`  ${hint}`}</Text> : null}</Text>
      <TextInput
        {...input}
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        onFocus={(e) => { setFocus(true); input.onFocus?.(e); }}
        onBlur={(e) => { setFocus(false); input.onBlur?.(e); }}
        style={[{ minHeight: TAP, borderRadius: radius.md, borderWidth: focus ? 2 : 1, borderColor: focus ? colors.brand : colors.lineStrong, backgroundColor: colors.white, paddingHorizontal: focus ? 13 : 14, fontFamily: fonts.regular, fontSize: 15, color: colors.ink }, input.multiline ? { minHeight: 88, paddingTop: 12, textAlignVertical: 'top' } : null]}
      />
    </View>
  );
}

export function Stepper({ value, max, onChange }: { value: number; max: number; onChange: (n: number) => void }) {
  const btn = (disabled: boolean) => ({ width: TAP, height: TAP, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.3 : 1 }) as const;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.lineStrong, borderRadius: radius.pill, backgroundColor: colors.white, alignSelf: 'flex-start' }}>
      <Pressable accessibilityLabel="Decrease quantity" disabled={value <= 1} onPress={() => onChange(value - 1)} style={btn(value <= 1)}><Minus size={18} color={colors.ink} strokeWidth={1.75} /></Pressable>
      <Text weight="semibold" accessibilityLiveRegion="polite" style={{ minWidth: 28, textAlign: 'center' }}>{value}</Text>
      <Pressable accessibilityLabel="Increase quantity" disabled={value >= max} onPress={() => onChange(value + 1)} style={btn(value >= max)}><Plus size={18} color={colors.ink} strokeWidth={1.75} /></Pressable>
    </View>
  );
}

// A product photo. Without one, a plain tile instead of a broken picture.
export function Photo({ uri, style, label }: { uri?: string | null; style?: StyleProp<ViewStyle>; label?: string }) {
  const src = assetUrl(uri);
  if (!src) {
    return (
      <View accessibilityLabel={label} style={[{ backgroundColor: colors.sandDeep, alignItems: 'center', justifyContent: 'center' }, style]}>
        <ImageOff size={22} color={colors.muted} strokeWidth={1.5} />
      </View>
    );
  }
  return <Image source={{ uri: src }} accessibilityLabel={label} contentFit="cover" transition={150} recyclingKey={src} style={[{ backgroundColor: colors.sandDeep }, style as StyleProp<ViewStyle> as never]} />;
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: 1, backgroundColor: colors.line }, style]} />;
}

export function Skeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ backgroundColor: colors.sandDeep, borderRadius: radius.md }, style]} />;
}

// A round back button that sits on top of a photo. Reads clearly on both light and dark pictures.
export function RoundBack() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back"
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/' as Href))}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.94)', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1 })}
    >
      <ChevronLeft size={24} color={colors.ink} strokeWidth={1.75} />
    </Pressable>
  );
}

export const textStyle = (s: TextStyle) => s;
