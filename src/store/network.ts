import { create } from 'zustand';

type NetState = {
  isConnected: boolean | null; // null = unknown / checking
  isInternetReachable: boolean | null;
  lastChanged: string | null;
  wasOffline: boolean; // true if we have seen an offline event this session
  set: (s: Partial<NetState>) => void;
};

export const useNetwork = create<NetState>((set) => ({
  isConnected: null,
  isInternetReachable: null,
  lastChanged: null,
  wasOffline: false,
  set: (s) => set(s),
}));

export const isOffline = (s: NetState) => s.isConnected === false;
