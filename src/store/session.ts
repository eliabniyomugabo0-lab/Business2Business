import { create } from 'zustand';

type SessionState = {
  token: string | null;
  orgId: string | null;
  role: string | null;
  setSession: (s: Partial<SessionState>) => void;
  clear: () => void;
};

export const useSession = create<SessionState>((set) => ({
  token: null,
  orgId: null,
  role: null,
  setSession: (s) => set(s),
  clear: () => set({ token: null, orgId: null, role: null }),
}));
