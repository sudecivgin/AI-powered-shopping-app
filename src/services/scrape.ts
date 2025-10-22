import { api } from '../lib/api';
import type { BackendProduct } from '../types/product';

export async function fetchScrapedProducts(url: string): Promise<BackendProduct[]> {
  const res = await api.post('/api/ProductScraping/scrape', null, {
    params: { productUrl: url },
     timeout: 210000,
  });

  console.log('STATUS:', res.status);
  console.log('RAW DATA:', res.data);

  const raw = res.data;
  const arr =
    Array.isArray(raw) ? raw :
    Array.isArray(raw?.$values) ? raw.$values :
    Array.isArray(raw?.data) ? raw.data :
    [];

  console.log('PARSED LENGTH:', arr.length);
  return arr;
}
