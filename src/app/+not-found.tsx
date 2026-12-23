import { View } from 'react-native';
import { Link } from 'expo-router';
import { Text } from '@/components/ui';
import { colors } from '@/lib/theme';

export default function NotFound() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.cream, justifyContent: 'center', padding: 32, gap: 12 }}>
      <Text variant="h1">That page is not here</Text>
      <Link href="/" style={{ minHeight: 48, paddingVertical: 12 }}><Text weight="semibold" color={colors.brand} style={{ textDecorationLine: 'underline' }}>Back to the shop</Text></Link>
    </View>
  );
}
