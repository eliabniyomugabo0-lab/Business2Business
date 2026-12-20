import type { Product } from './client';

export type PriceTier = { minQty: number; price: number };
export type VendorOffer = {
  vendorId: string;
  vendorName: string;
  price: number;
  leadTimeDays: number;
  moq: number;
  rating: number; // 0-5 delivery reliability
};

// Tiered contract pricing: highest applicable break wins.
export function unitPriceForQty(p: Product, qty: number): number {
  if (!p.tiers?.length) return p.price;
  let best = p.price;
  for (const t of [...p.tiers].sort((a, b) => a.minQty - b.minQty)) {
    if (qty >= t.minQty) best = t.price;
  }
  return best;
}

// MOQ + pack-size validation. Returns blocking issues (empty = ok).
export function qtyIssues(p: Product, qty: number): string[] {
  const issues: string[] = [];
  const moq = p.moq ?? 1;
  const pack = p.packSize ?? 1;
  if (qty < moq) issues.push(`Below MOQ — minimum ${moq} ${p.unit ?? 'units'}`);
  if (qty % pack !== 0) issues.push(`Sold in packs of ${pack} — qty must be a multiple`);
  if (qty > p.stock) issues.push(`Only ${p.stock} in stock — remainder backordered`);
  return issues;
}

export function bestOffer(p: Product): VendorOffer | null {
  if (!p.offers?.length) return null;
  return [...p.offers].sort((a, b) => a.price - b.price)[0];
}

export function tierHint(p: Product, qty?: number): string | null {
  if (!p.tiers?.length) return null;
  const sorted = [...p.tiers].sort((a, b) => a.minQty - b.minQty);
  if (qty === undefined) {
    const best = sorted[sorted.length - 1];
    return `${best.minQty}+ → $${best.price.toFixed(2)}`;
  }
  const next = sorted.find((t) => t.minQty > qty);
  if (!next) return null; // already at best tier
  const cur = unitPriceForQty(p, qty);
  const saving = (cur - next.price) * next.minQty;
  return saving > 0
    ? `Add ${next.minQty - qty} more → $${next.price.toFixed(2)}/u (save $${saving.toFixed(0)})`
    : `${next.minQty}+ → $${next.price.toFixed(2)}/u`;
}

export const APPROVAL_THRESHOLD = 500; // orders above need manager sign-off
export function needsApproval(total: number, role: string | null): boolean {
  return total > APPROVAL_THRESHOLD && role !== 'manager';
}
