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
  return Number.isFinite(n) ? n : undefined;
}

export async function fetchScrapedProducts(url: string): Promise<BackendProduct[]> {
  const trimmed = (url || '').trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    throw new Error('Lütfen https:// ile başlayan tam ürün linki gir.');
  }

  const res = await api.post(
    '/api/ProductScraping/scrape',
    { url: trimmed },
    { timeout: 120000 },
  );

  console.log('📩 SCRAPE STATUS:', res.status);
  console.log('📩 SCRAPE RAW:', res.data);

  // ✅ Sende gelen format: { sessionId, durationMs, data: [ { name, imageUrl, platforms:[...] } ] }
  const root = res.data;
  const dataArr = Array.isArray(root?.data) ? root.data : [];

  // hiç gelmediyse:
  if (dataArr.length === 0) return [];

  // dataArr birden fazla product dönebilir; her birinin platforms'unu açıyoruz
  const flattened: BackendProduct[] = dataArr.flatMap((p: any) => {
    const baseName = p?.name ?? p?.productName ?? p?.title ?? p?.isim;
    const baseDesc = p?.description ?? p?.summary ?? p?.kısa_özet ?? p?.kisa_ozet;
    const baseImg = p?.imageUrl ?? p?.image ?? p?.image_url;

    const platforms = Array.isArray(p?.platforms) ? p.platforms : [];

    // Eğer platforms yoksa bile tek ürün döndürmek için fallback:
    if (platforms.length === 0) {
      return [{
        productUrl: trimmed,
        imageUrl: baseImg,
        name: baseName,
        description: baseDesc,
        price: parsePriceLike(p?.price ?? p?.fiyat),
        currency: p?.currency ?? 'TRY',
        platformName: p?.platformName ?? p?.platform ?? '—',
      }];
    }

    // ✅ 3 platformu 3 ayrı karta çevir
    return platforms.map((pl: any) => ({
      productUrl: pl?.productUrl ?? trimmed,
      imageUrl: pl?.imageUrl ?? baseImg,          // platformda yoksa genel resmi kullan
      name: pl?.name ?? baseName,                 // platformda yoksa genel ismi kullan
      description: pl?.description ?? baseDesc,   // platformda yoksa genel açıklama
      price: typeof pl?.price === 'number' ? pl.price : parsePriceLike(pl?.price),
      currency: pl?.currency ?? 'TRY',
      platformName: pl?.platformName ?? '—',
    }));
  });

  console.log('🧩 FLATTENED COUNT:', flattened.length);
  console.log('✅ FIRST FLATTENED:', flattened[0]);
  return flattened;
}
