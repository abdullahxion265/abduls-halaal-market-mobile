import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { ApiError, getMe, setApiToken } from '@/lib/api';
import { secure } from '@/lib/storage';
import type { Profile } from '@/lib/types';

// Optional shopper account. Nothing in the app needs it: browsing, the cart and ordering on WhatsApp work without one.
type Ctx = {
  profile: Profile | null;
  ready: boolean;
  signIn: (d: { token: string; profile: Profile }) => Promise<void>;
  signOut: () => Promise<void>;
  setProfile: (p: Profile) => void;
  setToken: (t: string) => Promise<void>;
};
const AccountCtx = createContext<Ctx | null>(null);
export const useAccount = () => useContext(AccountCtx)!;

const KEY = 'ahm_shopper_token';

export function AccountProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [token, setTokenState] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [ready, setReady] = useState(false);

  const keep = useCallback(async (t: string) => {
    setApiToken(t);
    if (t) await secure.set(KEY, t);
    else await secure.remove(KEY);
    setTokenState(t);
    qc.invalidateQueries({ queryKey: ['items'] });
    qc.invalidateQueries({ queryKey: ['item'] });
    qc.invalidateQueries({ queryKey: ['product'] });
  }, [qc]);

  useEffect(() => {
    secure.get(KEY).then((t) => {
      setApiToken(t || '');
      setTokenState(t || '');
      if (!t) setReady(true);
    });
  }, []);

  useEffect(() => {
    if (token === null) return;
    if (!token) { setProfile(null); setReady(true); return; }
    let live = true;
    getMe()
      .then((p) => live && setProfile(p))
      .catch((e) => { if (e instanceof ApiError && e.status === 401 && live) keep(''); })
      .finally(() => live && setReady(true));
    return () => { live = false; };
  }, [token, keep]);

  // The owner can switch beta or reservations on at any time: ask again whenever the app comes back to the front.
  useEffect(() => {
    if (!token) return;
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') getMe().then(setProfile).catch(() => {}); });
    return () => sub.remove();
  }, [token]);

  const value = useMemo<Ctx>(() => ({
    profile, ready, setProfile,
    setToken: keep,
    signIn: async (d) => { await keep(d.token); setProfile(d.profile); setReady(true); },
    signOut: async () => { await keep(''); setProfile(null); },
  }), [profile, ready, keep]);

  return <AccountCtx.Provider value={value}>{children}</AccountCtx.Provider>;
}
