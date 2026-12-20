import { api, Product } from './client';

// Pro search: tries ACL Meilisearch proxy first, falls back to local filter.
// ACL endpoint: GET /search?q=&vendorId= -> Product[] (Meilisearch <150ms).
export async function searchProductsRemote(q: string, vendorId?: string): Promise<Product[] | null> {
  try {
    const { data } = await api.get('/search', { params: { q, vendorId } });
    return data;
  } catch {
    return null; // offline -> local filter in CatalogScreen
  }
}

export function searchProductsLocal(products: Product[], q: string, vendorId?: string): Product[] {
  const tokens = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return products.filter((p) => {
    if (vendorId) {
      const soldByVendor = p.vendorId === vendorId || (p.offers ?? []).some((o) => o.vendorId === vendorId);
      if (!soldByVendor) return false;
    }
    if (!tokens.length) return true;
    const hay = [p.name, p.sku, p.category ?? '', p.vendorId, ...(p.offers ?? []).map((o) => o.vendorName)]
      .join(' ')
      .toLowerCase();
    return tokens.every((t) => hay.includes(t));
  });
}
