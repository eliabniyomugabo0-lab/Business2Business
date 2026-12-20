import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const CONSENT_VERSION = 'v1.2';
const KEY = 'b2b-privacy-consent';

export type Consent = {
  necessary: true; // always on — login, cart, offline sync
  analytics: boolean; // spend insights, usage metrics
  crashReports: boolean; // error logs for stability
  marketing: boolean; // offers, vendor promos, notifications
  consentedAt: string | null;
  version: string | null;
};

type PrivacyState = Consent & {
  loaded: boolean;
  load: () => Promise<void>;
  acceptAll: () => Promise<void>;
  rejectAll: () => Promise<void>;
  saveCustom: (c: Partial<Consent>) => Promise<void>;
  reset: () => Promise<void>;
};

const OFF: Consent = { necessary: true, analytics: false, crashReports: false, marketing: false, consentedAt: null, version: null };

export const usePrivacy = create<PrivacyState>((set, get) => ({
  ...OFF,
  loaded: false,
  load: async () => {
    const raw = await AsyncStorage.getItem(KEY).catch(() => null);
    if (raw) {
      const saved = JSON.parse(raw) as Consent;
      // Re-prompt when policy version changes.
      if (saved.version !== CONSENT_VERSION) { set({ ...OFF, loaded: true }); return; }
      set({ ...saved, necessary: true, loaded: true });
    } else set({ ...OFF, loaded: true });
  },
  acceptAll: async () => {
    const next: Consent = { necessary: true, analytics: true, crashReports: true, marketing: true, consentedAt: new Date().toISOString(), version: CONSENT_VERSION };
    set({ ...next });
    await AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  },
  rejectAll: async () => {
    const next: Consent = { ...OFF, consentedAt: new Date().toISOString(), version: CONSENT_VERSION };
    set({ ...next });
    await AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  },
  saveCustom: async (c) => {
    const next: Consent = { ...get(), ...c, necessary: true, consentedAt: new Date().toISOString(), version: CONSENT_VERSION };
    set({ ...next });
    await AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  },
  reset: async () => {
    await AsyncStorage.removeItem(KEY).catch(() => {});
    set({ ...OFF, loaded: true });
  },
}));

// Keys owned by the app — used by Privacy screen Export / Delete.
export const APP_STORAGE_KEYS = [
  'b2b-auth-token', 'b2b-cart-v1', 'b2b-outbox-v1', 'b2b-addresses-v1',
  'b2b-chat-v1', 'b2b-chat-v2', 'b2b-chat-pin', 'b2b-auto-reorder', 'b2b-privacy-consent',
];

export async function exportMyData(): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = {};
  for (const k of APP_STORAGE_KEYS) {
    const v = await AsyncStorage.getItem(k).catch(() => null);
    out[k] = v ? (() => { try { return JSON.parse(v); } catch { return v; } })() : null;
  }
  return { exportedAt: new Date().toISOString(), data: out };
}

export async function deleteMyData(): Promise<void> {
  await AsyncStorage.multiRemove(APP_STORAGE_KEYS).catch(() => {});
}
