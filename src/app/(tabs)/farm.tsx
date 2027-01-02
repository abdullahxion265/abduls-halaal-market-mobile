import { Linking, View } from 'react-native';
import { MessageCircle } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BuyingStrip } from '@/components/BuyingStrip';
import { Catalog } from '@/components/Catalog';
import { Button, Text } from '@/components/ui';
import { waBulkGeneral } from '@/lib/whatsapp';
import { colors } from '@/lib/theme';
import { useShop } from '@/state/shop';

// Fertilizer, seed, tools and other farm supplies. The same shop and the same WhatsApp cart: only the list is different.
export default function Farm() {
  const insets = useSafeAreaInsets();
  const { shop } = useShop();
  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <Catalog
        scope="farm"
        section="farm"
        header={
          <View style={{ backgroundColor: colors.sand, paddingTop: insets.top + 16, paddingBottom: 20, paddingHorizontal: 16, gap: 10 }}>
            <Text variant="title">Farm inputs</Text>
            <Text style={{ color: 'rgba(24,34,29,0.8)' }}>Fertilizer, seed, tools and other farm supplies. The same product often comes from several suppliers at different prices, so open an item to compare the offers by price and place.</Text>
            <Text variant="small">Fertilizer is heavy and cuttings are fresh, so not every courier carries them. In Filters, "Can be delivered to" shows what reaches you. We arrange the rest with you on WhatsApp.</Text>
            <Button compact variant="secondary" icon={MessageCircle} label="Ask for a bulk price" onPress={() => Linking.openURL(waBulkGeneral(shop.whatsapp))} style={{ alignSelf: 'flex-start' }} />
            <BuyingStrip />
          </View>
        }
      />
    </View>
  );
}
