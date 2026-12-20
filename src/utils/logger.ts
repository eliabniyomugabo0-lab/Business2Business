// Minimal observability shim — swap with Sentry + OpenTelemetry in prod.
// Usage: log('checkout.failed', { method, error })
export function log(event: string, data?: Record<string, unknown>) {
  const ts = new Date().toISOString();
  // eslint-disable-next-line no-console
  console.log(`[${ts}] ${event}`, data ?? '');
}

export function reportError(e: unknown, ctx?: string) {
  const ts = new Date().toISOString();
  // eslint-disable-next-line no-console
  console.error(`[${ts}] ERROR${ctx ? ` (${ctx})` : ''}:`, e);
}
