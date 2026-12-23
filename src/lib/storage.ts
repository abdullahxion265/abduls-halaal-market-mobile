import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export async function getJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
export const setJSON = (key: string, value: unknown) => AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});
export const removeKey = (key: string) => AsyncStorage.removeItem(key).catch(() => {});

// The login token goes in the phone's secure storage (Keychain / Keystore). The browser build used for previews has none.
const native = Platform.OS !== 'web';
export const secure = {
  get: (key: string) => (native ? SecureStore.getItemAsync(key) : AsyncStorage.getItem(key)).catch(() => null),
  set: (key: string, value: string) => (native ? SecureStore.setItemAsync(key, value) : AsyncStorage.setItem(key, value)).catch(() => {}),
  remove: (key: string) => (native ? SecureStore.deleteItemAsync(key) : AsyncStorage.removeItem(key)).catch(() => {}),
};
