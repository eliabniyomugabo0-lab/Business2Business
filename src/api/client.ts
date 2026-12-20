import axios from 'axios';
import Constants from 'expo-constants';
import { useSession } from '../store/session';

// Anti-Corruption Layer URL from blueprint Phase 0.
// Resolves to app.json extra.apiUrl or env override.
const baseURL =
  process.env.EXPO_PUBLIC_API_URL ||
  (Constants.expoConfig?.extra as any)?.apiUrl ||
  'http://localhost:3001/api';

export const api = axios.create({
  baseURL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  // session.ts imports nothing, so a static import is cycle-safe and tsc-clean.
  const token = useSession.getState().token as string | null;
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as any).Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (e) => {
    // 401 -> session expired; caller routes to Auth. 5xx -> outbox will retry.
    return Promise.reject(e);
  }
);

export type Product = {
  id: string;
  sku: string;
  name: string;
  price: number; // base unit price (tier 1)
  stock: number;
  vendorId: string;
  unit?: string; // e.g. 'sacks', 'cases'
  packSize?: number; // must order in multiples
  moq?: number; // minimum order quantity
  category?: string;
  tiers?: { minQty: number; price: number }[];
  offers?: { vendorId: string; vendorName: string; price: number; leadTimeDays: number; moq: number; rating: number }[];
};

export async function fetchProducts(): Promise<Product[]> {
  try {
    const { data } = await api.get('/products');
    return data;
  } catch (e) {
    // DEV fallback: seed catalog so UI works with no ACL running.
    if (__DEV__) return MOCK_PRODUCTS;
    throw e;
  }
}

export async function createQuote(payload: { items: { productId: string; qty: number }[] }) {
  const { data } = await api.post('/quotes', payload);
  return data;
}

export async function fetchOrders() {
  try {
    const { data } = await api.get('/orders');
    return data;
  } catch {
    if (__DEV__) return MOCK_ORDERS;
    throw new Error('unreachable');
  }
}

// DEV-ONLY seed data — replaced by ERP CDC import in Phase 0.
const MOCK_PRODUCTS: Product[] = [
  {
    id: 'p1', sku: 'MAIZE-50KG', name: 'Maize Flour 50kg', price: 42.5, stock: 120, vendorId: 'v1',
    unit: 'sacks', packSize: 10, moq: 20, category: 'Staples',
    tiers: [{ minQty: 20, price: 42.5 }, { minQty: 50, price: 40.5 }, { minQty: 100, price: 38.0 }],
    offers: [
      { vendorId: 'v1', vendorName: 'AgriWholesale', price: 42.5, leadTimeDays: 2, moq: 20, rating: 4.8 },
      { vendorId: 'v2', vendorName: 'BulkFoods', price: 43.9, leadTimeDays: 1, moq: 10, rating: 4.5 },
      { vendorId: 'v3', vendorName: 'GrainDirect', price: 41.0, leadTimeDays: 5, moq: 50, rating: 4.2 },
    ],
  },
  {
    id: 'p2', sku: 'RICE-25KG', name: 'Long Grain Rice 25kg', price: 31.0, stock: 18, vendorId: 'v1',
    unit: 'bags', packSize: 5, moq: 10, category: 'Staples',
    tiers: [{ minQty: 10, price: 31.0 }, { minQty: 40, price: 29.5 }],
    offers: [
      { vendorId: 'v1', vendorName: 'AgriWholesale', price: 31.0, leadTimeDays: 2, moq: 10, rating: 4.8 },
      { vendorId: 'v2', vendorName: 'BulkFoods', price: 30.2, leadTimeDays: 3, moq: 20, rating: 4.5 },
    ],
  },
  {
    id: 'p3', sku: 'OIL-20L', name: 'Sunflower Oil 20L', price: 55.0, stock: 45, vendorId: 'v2',
    unit: 'jerrycans', packSize: 1, moq: 5, category: 'Oils',
    tiers: [{ minQty: 5, price: 55.0 }, { minQty: 24, price: 52.0 }],
    offers: [
      { vendorId: 'v2', vendorName: 'BulkFoods', price: 55.0, leadTimeDays: 1, moq: 5, rating: 4.5 },
      { vendorId: 'v3', vendorName: 'GrainDirect', price: 56.5, leadTimeDays: 4, moq: 5, rating: 4.2 },
    ],
  },
  {
    id: 'p4', sku: 'SUGAR-50KG', name: 'Brown Sugar 50kg', price: 48.75, stock: 0, vendorId: 'v2',
    unit: 'sacks', packSize: 10, moq: 10, category: 'Staples',
    tiers: [{ minQty: 10, price: 48.75 }, { minQty: 60, price: 46.0 }],
    offers: [
      { vendorId: 'v2', vendorName: 'BulkFoods', price: 48.75, leadTimeDays: 6, moq: 10, rating: 4.5 },
    ],
  },
];

const MOCK_ORDERS = [
  { id: 'o1', status: 'delivered', total: 1275.0, vendor: 'AgriWholesale Ltd', items: [{ productId: 'p1', qty: 30 }, { productId: 'p2', qty: 10 }], timeline: ['placed', 'confirmed', 'shipped', 'delivered'] },
  { id: 'o2', status: 'shipped (partial 2/3)', total: 1320.0, vendor: 'BulkFoods Co', items: [{ productId: 'p3', qty: 24 }], timeline: ['placed', 'confirmed', 'shipped'] },
];
