import { Image, Text, View } from 'react-native';
import { MOTTO, NAME } from '@/lib/brand';
import { colors } from '@/lib/theme';

// The loading screen drawn by the app itself: the logo, the name and the motto on the brand's cream.
// The phone's own splash screen only shows in a real build, so this keeps it the same in Expo Go and while testing.
export function BrandSplash({ onShown }: { onShown?: () => void }) {
  return (
    <View onLayout={onShown} style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
      <Image source={require('@/assets/images/logo.png')} resizeMode="contain" style={{ width: 150, height: 160 }} accessibilityLabel="AHM" />
      {/* The brand font is not loaded yet at this point, so these two lines use the phone's own font. */}
      <Text style={{ fontSize: 22, fontWeight: '700', marginTop: 20, color: colors.brand }}>{NAME}</Text>
      <Text style={{ marginTop: 6, color: colors.muted, fontSize: 14, fontWeight: '500' }}>{MOTTO}</Text>
    </View>
  );
}
