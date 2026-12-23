import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as Notifications from 'expo-notifications';
import { router, useRootNavigationState, type Href } from 'expo-router';
import { Platform } from 'react-native';
import { getJSON, setJSON } from '@/lib/storage';
import { DEFAULT_PREFS, disablePush, enablePush, loadSaved, readPermission, safePath, sendTestPush, syncPush, unsupportedReason, type Permission, type PushPrefs } from '@/push';

type Ctx = {
  enabled: boolean;
  prefs: PushPrefs;
  permission: Permission;
  unsupported: string;
  busy: boolean;
  message: string;
  enable: (prefs?: PushPrefs) => Promise<boolean>;
  disable: () => Promise<void>;
  update: (p: Partial<PushPrefs>) => Promise<void>;
  test: () => Promise<void>;
};
const PushCtx = createContext<Ctx | null>(null);
export const usePush = () => useContext(PushCtx)!;

function open(data: unknown) {
  const path = safePath((data as { path?: unknown } | null)?.path);
  if (path) router.push(path as Href);
}

export function PushProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  const [prefs, setPrefs] = useState<PushPrefs>(DEFAULT_PREFS);
  const [permission, setPermission] = useState<Permission>('undetermined');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  // On open: read what was saved, check the phone's permission, and tell the shop this phone is still here.
  useEffect(() => {
    (async () => {
      const s = await loadSaved();
      setPrefs(s.prefs);
      const perm = await readPermission();
      setPermission(perm);
      const on = s.enabled && perm === 'granted';
      setEnabled(on);
      if (on) syncPush(s.prefs).catch(() => {});
    })();
  }, []);

  // A tap on a notification opens the right screen. While the app is open or in the background the listener does it.
  useEffect(() => {
    if (Platform.OS === 'web' || unsupportedReason()) return;
    const sub = Notifications.addNotificationResponseReceivedListener((r) => open(r.notification.request.content.data));
    return () => sub.remove();
  }, []);

  // When the app was closed and a notification started it, wait until the screens exist, then open the right one once.
  const navReady = !!useRootNavigationState()?.key;
  useEffect(() => {
    if (!navReady || Platform.OS === 'web' || unsupportedReason()) return;
    (async () => {
      const r = await Notifications.getLastNotificationResponseAsync();
      if (!r) return;
      const id = r.notification.request.identifier;
      if ((await getJSON<string>('ahm_push_handled', '')) === id) return; // already opened on an earlier start
      await setJSON('ahm_push_handled', id);
      open(r.notification.request.content.data);
    })().catch(() => {});
  }, [navReady]);

  const enable = useCallback(async (p?: PushPrefs) => {
    setBusy(true);
    setMessage('');
    const next = p ?? prefs;
    const r = await enablePush(next);
    setBusy(false);
    setPermission(await readPermission());
    if (r.ok) {
      setPrefs(next);
      setEnabled(true);
      return true;
    }
    setMessage(r.message);
    return false;
  }, [prefs]);

  const disable = useCallback(async () => {
    setBusy(true);
    await disablePush();
    setEnabled(false);
    setBusy(false);
  }, []);

  const update = useCallback(async (p: Partial<PushPrefs>) => {
    const next = { ...prefs, ...p };
    setPrefs(next);
    if (enabled) await syncPush(next).catch(() => setMessage('Could not save that. Check your connection.'));
  }, [prefs, enabled]);

  const test = useCallback(async () => {
    setBusy(true);
    setMessage('');
    try {
      setMessage((await sendTestPush()) ? 'A test notification is on its way.' : 'The test could not be sent.');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'The test could not be sent.');
    }
    setBusy(false);
  }, []);

  const value = useMemo<Ctx>(
    () => ({ enabled, prefs, permission, unsupported: unsupportedReason(), busy, message, enable, disable, update, test }),
    [enabled, prefs, permission, busy, message, enable, disable, update, test]
  );
  return <PushCtx.Provider value={value}>{children}</PushCtx.Provider>;
}
