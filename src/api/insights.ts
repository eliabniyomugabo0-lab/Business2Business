import { fetchProducts, fetchOrders } from './client';
import { unitPriceForQty } from './pricing';

// Spend by vendor + reorder predictions from mock history.
// Prod: computed server-side from ERP invoices; here derived locally.
export type Insight = {
  spendByVendor: { vendor: string; total: number }[];
  predictions: { productId: string; name: string; sku: string; suggestedQty: number; reason: string; unitPrice: number }[];
  alerts: string[];
};

export async function getInsights(): Promise<Insight> {
  const [products, orders] = await Promise.all([
    fetchProducts().catch(() => []),
    fetchOrders().catch(() => []) as Promise<any[]>,
  ]);

  const spend = new Map<string, number>();
  for (const o of orders ?? []) spend.set(o.vendor, (spend.get(o.vendor) ?? 0) + Number(o.total ?? 0));

  // Prediction heuristic: low stock (<25) or frequently ordered SKUs -> suggest MOQ top-up.
  const orderedQty = new Map<string, number>();
  for (const o of orders ?? []) for (const l of o.items ?? []) orderedQty.set(l.productId, (orderedQty.get(l.productId) ?? 0) + l.qty);

  const predictions = (products as any[])
    .filter((p) => p.stock < 25 || (orderedQty.get(p.id) ?? 0) > 0)
    .slice(0, 4)
    .map((p) => {
      const suggestedQty = Math.max(p.moq ?? 1, Math.ceil(((orderedQty.get(p.id) ?? p.moq ?? 10) * 0.5) / (p.packSize ?? 1)) * (p.packSize ?? 1));
      return {
        productId: p.id, name: p.name, sku: p.sku, suggestedQty,
        unitPrice: unitPriceForQty(p, suggestedQty),
        reason: p.stock < 25 ? `Low stock (${p.stock} left)` : 'Reorder cycle due (based on history)',
      };
    });

  const alerts = (products as any[])
    .filter((p) => p.stock <= 0 || p.stock < (p.moq ?? 0))
    .map((p) => `${p.sku}: ${p.stock <= 0 ? 'out of stock — backorder only' : `below MOQ (${p.stock}/${p.moq})`}`);

  return {
    spendByVendor: [...spend.entries()].map(([vendor, total]) => ({ vendor, total })),
    predictions,
    alerts,
  };
}
