import { Tabs } from 'expo-router';
import { Cookie, House, ShoppingBag, Sprout, User } from 'lucide-react-native';
import { colors, fonts } from '@/lib/theme';
import { useCart } from '@/state/cart';
import { useShop } from '@/state/shop';

export default function TabsLayout() {
  const { count } = useCart();
  const { shop } = useShop();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 11 },
        tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.line },
        sceneStyle: { backgroundColor: colors.cream },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Shop', tabBarIcon: ({ color, size }) => <House size={size} color={color} strokeWidth={1.75} /> }} />
      <Tabs.Screen name="snacks" options={{ title: 'Snacks', href: shop.hasSnacks ? undefined : null, tabBarIcon: ({ color, size }) => <Cookie size={size} color={color} strokeWidth={1.75} /> }} />
      {/* The Farm tab appears once something in a farm category is on sale, the same as the website's menu link. */}
      <Tabs.Screen name="farm" options={{ title: 'Farm', href: shop.hasFarm ? undefined : null, tabBarIcon: ({ color, size }) => <Sprout size={size} color={color} strokeWidth={1.75} /> }} />
      <Tabs.Screen
        name="cart"
        options={{
          title: 'Cart',
          tabBarBadge: count > 0 ? count : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.brand, color: colors.white, fontFamily: fonts.bold, fontSize: 11 },
          tabBarIcon: ({ color, size }) => <ShoppingBag size={size} color={color} strokeWidth={1.75} />,
        }}
      />
      <Tabs.Screen name="account" options={{ title: 'Account', tabBarIcon: ({ color, size }) => <User size={size} color={color} strokeWidth={1.75} /> }} />
    </Tabs>
  );
}
