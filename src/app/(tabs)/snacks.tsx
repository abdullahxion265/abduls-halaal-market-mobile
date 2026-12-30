import { Linking, View } from 'react-native';
import { MessageCircle } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Catalog } from '@/components/Catalog';
import { Button, Text } from '@/components/ui';
import { colors } from '@/lib/theme';
import { waLink } from '@/lib/whatsapp';
import { useShop } from '@/state/shop';

// Chips, biscuits, sweets, popcorn and roasted nuts. The same shop and the same WhatsApp cart, with a page of its own.
export default function Snacks() {
  const insets = useSafeAreaInsets();
  const { shop } = useShop();
  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <Catalog
        scope="snacks"
        section="snacks"
        header={
          <View style={{ backgroundColor: colors.sand, paddingTop: insets.top + 16, paddingBottom: 20, paddingHorizontal: 16, gap: 10 }}>
            <Text variant="title">Snacks</Text>
            <Text style={{ color: 'rgba(24,34,29,0.8)' }}>Chips, biscuits, sweets, popcorn and roasted nuts. The same snack often comes from several suppliers at different prices, so open an item to compare the offers.</Text>
            <Button compact variant="secondary" icon={MessageCircle} label="Buying in bulk? Ask for a price" onPress={() => Linking.openURL(waLink(shop.whatsapp, "Hello Abdul's Halaal Market, I would like a bulk price for snacks.\n\nProduct:\nQuantity:\nMy district:"))} style={{ alignSelf: 'flex-start' }} />
          </View>
        }
      />
    </View>
  );
}
