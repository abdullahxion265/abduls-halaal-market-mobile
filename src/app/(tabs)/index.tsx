import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Search } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Catalog } from '@/components/Catalog';
import { InboxBell } from '@/components/InboxBell';
import { FeatureCarousel } from '@/components/FeatureCarousel';
import { PushPrompt } from '@/components/PushPrompt';
import { Text } from '@/components/ui';
import { colors, radius } from '@/lib/theme';

// A short photo header with the shop name and the search box. The featured card overlaps its bottom edge.
function HomeHeader() {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ gap: 16 }}>
      <View style={{ paddingTop: insets.top + 10, paddingBottom: 64, paddingHorizontal: 16, overflow: 'hidden', backgroundColor: '#16241b' }}>
        <Image source={require('@/assets/images/hero-photo.webp')} contentFit="cover" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
        <LinearGradient colors={['rgba(10,20,14,0.84)', 'rgba(10,20,14,0.62)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.white, padding: 4 }}>
            <Image source={require('@/assets/images/logo.png')} contentFit="contain" style={{ width: '100%', height: '100%' }} accessibilityLabel="AHM" />
          </View>
          <Text weight="bold" style={{ flex: 1, color: colors.white, fontSize: 18 }}>Abdul's Halaal Market</Text>
          <InboxBell />
        </View>
        <Text style={{ color: 'rgba(255,255,255,0.88)', marginTop: 10, fontSize: 14 }}>Halaal food and everyday essentials, ordered on WhatsApp.</Text>
        <Pressable
          accessibilityRole="search"
          accessibilityLabel="Search products or places"
          onPress={() => router.push('/search' as Href)}
          style={{ marginTop: 14, minHeight: 48, borderRadius: radius.pill, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 }}
        >
          <Search size={18} color={colors.muted} strokeWidth={1.75} />
          <Text style={{ color: colors.muted }}>Search products or places</Text>
        </Pressable>
      </View>
      <View style={{ marginTop: -52, gap: 14 }}>
        <FeatureCarousel />
        <PushPrompt />
      </View>
    </View>
  );
}

export default function Home() {
  const { filter } = useLocalSearchParams<{ filter?: string }>();
  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <Catalog scope="home" deals={filter === 'deals'} header={<HomeHeader />} />
    </View>
  );
}
