import { api } from './client';
import { useSession } from '../store/session';
import { saveToken, getToken, deleteToken } from '../utils/tokenStore';

const TOKEN_KEY = 'b2b-auth-token';

// DEV-ONLY seed for first-run without backend. Remove before production.
// Keycloak remains source of truth; this is an offline fallback gated by __DEV__.
export const DEV_SEED = {
  username: 'EliabDev',
  password: 'eliabDev@123',
  orgId: 'org-001',
  role: 'manager',
  token: 'dev-seed-token-eliab',
};

// Keycloak OIDC placeholder — swap TOKEN_ENDPOINT with your realm URL.
// POST /auth { orgId, username, password } -> { token, role } via ACL.
export async function login(orgId: string, username: string, password: string, opts?: { persist?: boolean }) {
  const u = username.trim();
  const p = password.trim();
  const persist = opts?.persist ?? true;
  try {
    const { data } = await api.post('/auth/login', { orgId, username: u, password: p });
    if (persist) await saveToken(TOKEN_KEY, data.token);
    useSession.getState().setSession({ token: data.token, orgId, role: data.role });
    return data;
  } catch (e) {
    // Offline/dev fallback: accept seed creds so first run works with no backend.
    if (__DEV__ && u === DEV_SEED.username && p === DEV_SEED.password) {
      const session = { token: DEV_SEED.token, orgId: orgId || DEV_SEED.orgId, role: DEV_SEED.role };
      useSession.getState().setSession(session);
      if (persist) await saveToken(TOKEN_KEY, DEV_SEED.token).catch(() => {});
      return session;
    }
    throw e;
  }
}

export async function logout() {
  await deleteToken(TOKEN_KEY).catch(() => {});
  useSession.getState().clear();
}

export async function restoreSession() {
  const token = await getToken(TOKEN_KEY).catch(() => null);
  if (token) useSession.getState().setSession({ token });
  return token;
}
