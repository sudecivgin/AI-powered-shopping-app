import { api } from '../lib/api';
import type { BackendProduct } from '../types/product';

function parsePriceLike(val: any): number | undefined {
  if (typeof val === 'number') return val;
  if (typeof val !== 'string') return undefined;

  const s = val
    .replace(/[^\d,.\-]/g, '')
    .replace(/\.(?=\d{3}(\D|$))/g, '')
    .replace(',', '.');

  const n = Number(s);
  return isFinite(n) ? n : undefined;
}

export async function fetchScrapedProducts(url: string): Promise<BackendProduct[]> {
  const res = await api.post(
    '/api/compare',   // 🔴 /api/scrape yerine burası
    { url },
    { timeout: 60000 },
  );

  console.log('📩 /api/compare RESPONSE:', res.data);

  const list = Array.isArray(res.data) ? res.data : [];

  const mapped: BackendProduct[] = list.map((raw: any) => ({
    productUrl: raw.productUrl ?? url,
    productName: raw.productName,
    imageUrl: raw.imageUrl,
    price: parsePriceLike(raw.price),
    currency: raw.currency ?? 'TRY',
    platformName: raw.platformName ?? raw.platform ?? '—',
  }));

  console.log('🟢 MAPPED PRODUCTS COUNT:', mapped.length);
  return mapped;
}
