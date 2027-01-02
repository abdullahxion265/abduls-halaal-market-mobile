import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { pushRegister, pushTest, pushUnregister } from '@/lib/api';
import { getJSON, removeKey, setJSON } from '@/lib/storage';

export type PushPrefs = { deals: boolean; arrivals: boolean; farm: boolean; district: string };
export const DEFAULT_PREFS: PushPrefs = { deals: true, arrivals: true, farm: false, district: '' };
export type Permission = 'granted' | 'denied' | 'undetermined' | 'unsupported';

type Saved = { enabled: boolean; token: string; prefs: PushPrefs };
const KEY = 'ahm_push';

export const CHANNELS = [
  { id: 'deals', name: 'Daily deals', description: 'Special prices for today.' },
  { id: 'arrivals', name: 'New arrivals', description: 'New stock in the shop.' },
  { id: 'farm', name: 'Farm inputs', description: 'Fertilizer, seed and farm supplies.' },
] as const;

// Push notifications do not work on the web preview, in an emulator without Google services, or in Expo Go on Android.
export function unsupportedReason(): string {
  if (Platform.OS === 'web') return 'Notifications are only available in the phone app.';
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient && Platform.OS === 'android') {
    return 'Notifications need the real AHM app. Expo Go cannot receive them on Android. Install a development or preview build.';
  }
  if (!Device.isDevice) return 'Notifications only work on a real phone, not a simulator.';
  return '';
}

export const loadSaved = () => getJSON<Saved>(KEY, { enabled: false, token: '', prefs: DEFAULT_PREFS });
const save = (s: Saved) => setJSON(KEY, s);

export async function readPermission(): Promise<Permission> {
  if (unsupportedReason()) return 'unsupported';
  const p = await Notifications.getPermissionsAsync();
  return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
}

// One channel per kind of notification, so the phone's own settings can switch each one off separately.
async function ensureChannels() {
  if (Platform.OS !== 'android') return;
  // Order updates always come through, so they have a channel of their own that is not one of the toggles above.
  await Notifications.setNotificationChannelAsync('orders', { name: 'Your orders', description: 'Where your order is, and when it is ready.', importance: Notifications.AndroidImportance.HIGH, lightColor: '#23533A' });
  for (const c of CHANNELS) {
    await Notifications.setNotificationChannelAsync(c.id, {
      name: c.name,
      description: c.description,
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: '#23533A',
    });
  }
}

const projectId = () => (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ?? Constants.easConfig?.projectId;

async function tellServer(token: string, prefs: PushPrefs) {
  await pushRegister({
    token,
    platform: Platform.OS === 'ios' ? 'ios' : 'android',
    district: prefs.district,
    deals: prefs.deals,
    arrivals: prefs.arrivals,
    farm: prefs.farm,
    appVersion: Constants.expoConfig?.version ?? '',
  });
}

export type EnableResult = { ok: true; token: string } | { ok: false; reason: 'unsupported' | 'denied' | 'no-project' | 'error'; message: string };

// Asks the phone for permission, gets this phone's push token, and tells the shop which notifications it wants.
export async function enablePush(prefs: PushPrefs): Promise<EnableResult> {
  const why = unsupportedReason();
  if (why) return { ok: false, reason: 'unsupported', message: why };
  try {
    await ensureChannels();
    let p = await Notifications.getPermissionsAsync();
    if (!p.granted && p.canAskAgain) p = await Notifications.requestPermissionsAsync();
    if (!p.granted) return { ok: false, reason: 'denied', message: 'Notifications are switched off for AHM in your phone settings.' };
    const id = projectId();
    if (!id) {
      return { ok: false, reason: 'no-project', message: 'This build is not linked to an Expo project yet. Run "eas init" in the mobile folder, then build again.' };
    }
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: id });
    await tellServer(token, prefs);
    await save({ enabled: true, token, prefs });
    return { ok: true, token };
  } catch (e) {
    return { ok: false, reason: 'error', message: e instanceof Error ? e.message : 'Could not turn notifications on. Try again.' };
  }
}

// Sends the current choices to the shop again: when they change, and each time the app opens (it also refreshes last seen).
export async function syncPush(prefs: PushPrefs): Promise<void> {
  const s = await loadSaved();
  if (!s.enabled || !s.token) return;
  await tellServer(s.token, prefs);
  await save({ ...s, prefs });
}

export async function disablePush(): Promise<void> {
  const s = await loadSaved();
  if (s.token) await pushUnregister(s.token).catch(() => {});
  await removeKey(KEY);
}

export async function sendTestPush(): Promise<boolean> {
  const s = await loadSaved();
  if (!s.token) return false;
  return (await pushTest(s.token)).ok;
}

// Only these places can be opened from a notification, whatever the message says.
export function safePath(p: unknown): string | null {
  if (typeof p !== 'string') return null;
  if (p === '/' || p === '/farm' || p === '/snacks' || p === '/reservations' || p === '/orders' || p === '/inbox' || p === '/request' || p === '/buying' || p === '/?filter=deals') return p;
  if (/^\/(item|product)\/[a-z0-9-]+$/.test(p)) return p;
  if (/^\/orders\/\d+$/.test(p)) return p;
  return null;
}
