import { api } from '../lib/api';
import type { BackendProduct } from '../types/product';

export function parsePriceLike(val: any): number | undefined {
  if (typeof val === 'number') return val;
  if (typeof val !== 'string') return undefined;
  const s = val
    .replace(/[^\d,.\-]/g, '')
    .replace(/\.(?=\d{3}(\D|$))/g, '')
    .replace(',', '.');
  if (!s) return undefined;
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
}

function extractIdFromUrl(url?: string): string | undefined {
  if (!url) return undefined;
  const trendyol = url.match(/-p-(\d+)/);
  if (trendyol) return trendyol[1];
  const n11 = url.match(/-(\d+)(?:\?|$)/);
  if (n11) return n11[1];
  const general = url.match(/(\d{6,})(?:\?|\/|$)/);
  if (general) return general[1];
  return undefined;
}

export function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function fetchScrapedProducts(url: string): Promise<BackendProduct[]> {
  const trimmed = (url || '').trim();

  if (!/^https?:\/\//i.test(trimmed)) {
    throw new Error('Lütfen https:// ile başlayan tam ürün linki gir.');
  }

  const startRes = await api.post('/api/ProductScraping/scrape', { url: trimmed })
    .catch(err => {
      console.log('❌ START HATA:', err.response?.data);
      throw err;
    });

  const jobId = startRes.data?.jobId;
  if (!jobId) throw new Error('Job başlatılamadı.');

  console.log('🧠 JOB STARTED:', jobId);

  let root: any = null;

  for (let i = 0; i < 60; i++) {
    await sleep(2000);
    try {
      const pollRes = await api.get(`/api/ProductScraping/scrape/${jobId}`);
      const status = pollRes.data?.status;
      console.log('⏳ POLL STATUS:', status);
      if (status === 'pending') continue;
      if (status === 'failed') throw new Error(pollRes.data?.data?.error || 'Scrape başarısız.');
      if (status === 'completed') { root = pollRes.data; break; }
    } catch (err: any) {
      console.log('❌ POLL ERROR:', err?.response?.data);
      throw err;
    }
  }

  if (!root) throw new Error('İşlem zaman aşımına uğradı.');

  const raw = root?.data;
  const dataArr = Array.isArray(raw?.products)
    ? raw.products
    : Array.isArray(raw)
    ? raw
    : raw ? [raw] : [];

  const flattened: BackendProduct[] = dataArr.flatMap((p: any) => {
    const baseName = p?.name ?? p?.productName ?? p?.title ?? p?.isim;
    const baseDesc = p?.description ?? p?.summary ?? p?.kısa_özet ?? p?.kisa_ozet;
    const baseImg = p?.imageUrl ?? p?.image ?? p?.image_url;
    const platforms = Array.isArray(p?.platforms) ? p.platforms : [];

    if (platforms.length === 0) {
      const productUrl = p?.productUrl ?? trimmed;

      const productPlatformId =
        p?.productPlatformId ?? p?.id ?? extractIdFromUrl(productUrl);

      return [{
        productPlatformId,
        productUrl,
        imageUrl: baseImg,
        productName: baseName,
        name: baseName,
        description: baseDesc,
        price: parsePriceLike(p?.price ?? p?.fiyat),
        currency: p?.currency ?? 'TRY',
        platformName: p?.platformName ?? p?.platform ?? '—',
      }];
    }

    return platforms.map((pl: any) => {
      const productUrl = pl?.productUrl ?? trimmed;
      const productPlatformId =
        pl?.productPlatformId ?? pl?.id ?? extractIdFromUrl(productUrl);

      return {
        productPlatformId,
        productUrl,
        imageUrl: pl?.imageUrl ?? baseImg,
        productName: pl?.name ?? baseName,
        name: pl?.name ?? baseName,
        description: pl?.description ?? baseDesc,
        price: typeof pl?.price === 'number' ? pl.price : parsePriceLike(pl?.price),
        currency: pl?.currency ?? 'TRY',
        platformName: pl?.platformName ?? '—',
      };
    });
  });

  console.log('🧩 FLATTENED COUNT:', flattened.length);
  console.log('✅ FIRST FLATTENED:', flattened[0]);

  return flattened;
}