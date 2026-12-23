import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as Location from 'expo-location';
import { getJSON, removeKey, setJSON } from '@/lib/storage';
import { useAccount } from './account';

// "Near me": a signed-in shopper can turn their location on to see what is closest.
// The position stays on the phone. It is sent with each page of products only to sort them, and the shop does not keep it.
type Status = 'idle' | 'asking' | 'denied' | 'failed';
type Ctx = {
  signedIn: boolean;
  active: boolean;
  coords: { lat: number; lng: number } | null;
  key: string;
  status: Status;
  turnOn: () => Promise<void>;
  turnOff: () => void;
};
const NearCtx = createContext<Ctx | null>(null);
export const useNear = () => useContext(NearCtx)!;

const KEY = 'ahm_loc';
const STALE = 15 * 60 * 1000;
type Saved = { lat: number; lng: number; t: number };
const round = (n: number) => Math.round(n * 1000) / 1000; // about 100 m: plenty for choosing between nearby suppliers

export function NearProvider({ children }: { children: ReactNode }) {
  const { profile, ready } = useAccount();
  const [pos, setPos] = useState<Saved | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const busy = useRef(false);

  const locate = useCallback(async (quiet: boolean) => {
    if (busy.current) return;
    busy.current = true;
    if (!quiet) setStatus('asking');
    try {
      let perm = await Location.getForegroundPermissionsAsync();
      if (!perm.granted && perm.canAskAgain && !quiet) perm = await Location.requestForegroundPermissionsAsync();
      if (!perm.granted) {
        if (!quiet) setStatus('denied');
        return;
      }
      const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const v = { lat: round(p.coords.latitude), lng: round(p.coords.longitude), t: Date.now() };
      await setJSON(KEY, v);
      setPos(v);
      setStatus('idle');
    } catch {
      if (!quiet) setStatus('failed');
    } finally {
      busy.current = false;
    }
  }, []);

  const turnOff = useCallback(() => {
    removeKey(KEY);
    setPos(null);
    setStatus('idle');
  }, []);

  useEffect(() => { getJSON<Saved | null>(KEY, null).then((v) => v && setPos(v)); }, []);
  // Signing out also forgets the position.
  useEffect(() => { if (ready && !profile && pos) turnOff(); }, [ready, profile, pos, turnOff]);
  // A position older than 15 minutes is refreshed quietly when the app opens.
  useEffect(() => { if (profile && pos && Date.now() - pos.t > STALE) locate(true); }, [profile]); // eslint-disable-line

  const value = useMemo<Ctx>(() => {
    const active = !!profile && !!pos;
    return {
      signedIn: !!profile, active, coords: active && pos ? { lat: pos.lat, lng: pos.lng } : null,
      key: active && pos ? `${pos.lat},${pos.lng}` : '', status, turnOn: () => locate(false), turnOff,
    };
  }, [profile, pos, status, locate, turnOff]);

  return <NearCtx.Provider value={value}>{children}</NearCtx.Provider>;
}
