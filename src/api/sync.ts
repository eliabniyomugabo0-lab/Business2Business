import { api } from './client';
import { useOutbox } from '../store/outbox';
import { log, reportError } from '../utils/logger';

// Flush queued offline mutations to ACL. Called from SyncStatus screen + auto on reconnect.
export async function flushOutbox(): Promise<{ ok: number; failed: number }> {
  const store = useOutbox.getState();
  const snapshot = [...store.ops];
  let ok = 0, failed = 0;
  for (const op of snapshot) {
    try {
      if (op.type === 'quote') await api.post('/quotes', op.payload);
      else if (op.type === 'checkout') await api.post('/checkout', op.payload);
      else if (op.type === 'approval') {
        // Approvals carry a full checkout payload; prefer a dedicated endpoint
        // but fall back to quote creation when no quoteId exists yet.
        if (op.payload?.quoteId) await api.post(`/quotes/${op.payload.quoteId}/approve`, op.payload);
        else await api.post('/quotes', { ...op.payload, status: 'pending-approval' });
      }
      await useOutbox.getState().remove(op.id);
      ok++;
    } catch (e) {
      failed++;
      reportError(e, `flush:${op.type}`);
      await useOutbox.getState().bumpRetry(op.id).catch(() => {});
    }
  }
  log('outbox.flush', { ok, failed });
  return { ok, failed };
}

// Nightly reconciliation: compare counts legacy vs new.
export async function reconcile() {
  const { data } = await api.get('/admin/reconcile'); // { legacyOrders, newOrders, diff }
  return data as { legacyOrders: number; newOrders: number; diff: number };
}
