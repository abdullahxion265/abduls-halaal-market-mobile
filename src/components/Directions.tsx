import { Linking } from 'react-native';
import { Navigation } from 'lucide-react-native';
import { Button } from '@/components/ui';

// Hands the warehouse's map pin to Google Maps (the app if it is installed, otherwise the browser).
export function Directions({ url }: { url?: string | null }) {
  if (!url) return null;
  return <Button compact variant="secondary" icon={Navigation} label="Get directions" onPress={() => Linking.openURL(url)} style={{ alignSelf: 'flex-start' }} />;
}
