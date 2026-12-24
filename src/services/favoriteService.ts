import { api } from "../lib/api";
import type { BackendProduct } from "../types/product";


function mapToBackendProduct(item: any): BackendProduct {
  console.log("FULL:", item);
  return {
    productName: item.productName ?? item.name ?? item.title ?? "Ürün",
    price: item.price ?? item.currentPrice ?? "",
    imageUrl: item.imageUrl ?? item.image ?? item.img ?? "",
    description: item.description ?? item.productDescription ?? "",
    platformName: item.platformName ?? item.platform ?? "",
    productUrl: item.productUrl ?? item.url ?? "",
productPlatformId:
  item.productPlatformId ??
  item.id ??
  item.productUrl ?? "",   
   favoriteId: item.favoriteId ?? item.id ?? "",
    currency: item.currency ?? "TRY",
    lastPriceCheckedAt: item.lastPriceCheckedAt ?? null,
    category: item.category ?? "Diğer",
    
  };
}


export async function getFavorites(): Promise<BackendProduct[]> {
const res = await api.get("/api/favorite");
  console.log("RAW FAVORITES:", res.data);

  const rawList =
    Array.isArray(res.data) ? res.data :
    Array.isArray(res.data?.data) ? res.data.data :
    [];


  const mapped = rawList.map(mapToBackendProduct);

  console.log("MAPPED FAVORITES:", mapped);

  return mapped;
}


export async function addFavorite(productPlatformId: string, productUrl?: string) {
  // Eğer ID undefined ise URL'den parse et
  let finalId = productPlatformId;

  if (!finalId && productUrl) {
    const match = productUrl.match(/-p-(\d+)/);
    if (match) finalId = match[1];
  }

  console.log("GİDEN ID:", finalId);

  if (!finalId) {
    throw new Error("ProductPlatformId bulunamadı");
  }

  try {
    const res = await api.post("/api/favorite/toggle", {
      ProductPlatformId: finalId,
            ProductUrl: productUrl,  

    });
    console.log("addFavorite success:", res.data);
    return res.data;
  } catch (e: any) {
    console.log("FULL RESPONSE:", e?.response?.data);
    throw e;
  }
}


export async function removeFavorite(favoriteId: string) {
  await api.delete(`/api/favorite/${favoriteId}`);
}

export async function categorizeFavorites() {
  try {
    await api.post("/api/favorite/categorize");
  } catch (e) {
    console.log("categorizeFavorites error:", e);
  }
}