import { useEffect } from 'react';
import { AppState, Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { BrandSplash } from '@/components/BrandSplash';
import { Text } from '@/components/ui';
import { configProblem } from '@/lib/config';
import { colors, fonts } from '@/lib/theme';
import { AccountProvider } from '@/state/account';
import { CartProvider } from '@/state/cart';
import { FiltersProvider } from '@/state/filters';
import { NearProvider } from '@/state/near';
import { PushProvider } from '@/state/push';

SplashScreen.preventAutoHideAsync().catch(() => {});

// A notification that arrives while the app is open is still shown, quietly.
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30 * 1000 } } });
// Coming back to the app counts as focus: anything stale is fetched again, so changes made in Admin show up.
AppState.addEventListener('change', (s) => focusManager.setFocused(s === 'active'));

export default function RootLayout() {
  const [loaded] = useFonts({ PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold });
  useEffect(() => { if (loaded) SplashScreen.hideAsync().catch(() => {}); }, [loaded]);
  // Until the fonts are ready, show the logo ourselves. The phone's own splash hides as soon as this is on screen, so there is no blank gap.
  if (!loaded) return <BrandSplash onShown={() => SplashScreen.hideAsync().catch(() => {})} />;

  if (configProblem) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream, justifyContent: 'center', padding: 32 }}>
        <Text variant="h1">AHM is not set up yet</Text>
        <Text variant="small" style={{ marginTop: 8, fontSize: 15, lineHeight: 22 }}>{configProblem}</Text>
      </View>
    );
  }

  const header = {
    headerStyle: { backgroundColor: colors.cream },
    headerTintColor: colors.ink,
    headerTitleStyle: { fontFamily: fonts.bold, fontSize: 17 },
    headerShadowVisible: false,
    headerBackButtonDisplayMode: 'minimal' as const,
    contentStyle: { backgroundColor: colors.cream },
  };

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AccountProvider>
          <CartProvider>
            <NearProvider>
              <FiltersProvider>
                <PushProvider>
                  <StatusBar style="dark" />
                  <Stack screenOptions={header}>
                    <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                    <Stack.Screen name="item/[slug]" options={{ title: '' }} />
                    <Stack.Screen name="product/[slug]" options={{ title: '' }} />
                    <Stack.Screen name="search" options={{ headerShown: false, animation: 'fade' }} />
                    <Stack.Screen name="filters" options={{ title: 'Filters', presentation: 'modal' }} />
                    <Stack.Screen name="login" options={{ title: 'Sign in', presentation: 'modal' }} />
                    <Stack.Screen name="register" options={{ title: 'Create an account', presentation: 'modal' }} />
                    <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
                    <Stack.Screen name="reserve" options={{ title: 'Reserve' }} />
                    <Stack.Screen name="reservations" options={{ title: 'My reservations' }} />
                    <Stack.Screen name="buy" options={{ title: 'Pay and collect' }} />
                    <Stack.Screen name="orders/index" options={{ title: 'My warehouse orders' }} />
                    <Stack.Screen name="request" options={{ title: 'Request a product' }} />
                    <Stack.Screen name="buying" options={{ title: 'We are buying' }} />
                    <Stack.Screen name="inbox" options={{ title: 'Inbox' }} />
                    <Stack.Screen name="orders/[id]" options={{ title: 'Receipt' }} />
                  </Stack>
                </PushProvider>
              </FiltersProvider>
            </NearProvider>
          </CartProvider>
        </AccountProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
