import { Platform } from 'react-native';

// Where the AHM server is. Set EXPO_PUBLIC_API_URL in .env (see .env.example). In development it falls back to the
// computer the app is running on, which only works for an emulator, not for a real phone.
const fromEnv = (process.env.EXPO_PUBLIC_API_URL || '').replace(/\/+$/, '');
const devDefault = Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';

export const API_URL = fromEnv || (__DEV__ ? devDefault : '');
export const SITE_URL = (process.env.EXPO_PUBLIC_SITE_URL || API_URL).replace(/\/+$/, '');

export const configProblem = !API_URL
  ? 'This build has no server address. Set EXPO_PUBLIC_API_URL and build again.'
  : /CHANGE-ME/i.test(API_URL)
    ? 'The server address in eas.json is still the placeholder. Put your real address there and build again.'
    : '';

export const assetUrl = (u?: string | null) => (u ? (u.startsWith('/uploads/') ? API_URL + u : u) : null);
