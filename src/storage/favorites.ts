import AsyncStorage from '@react-native-async-storage/async-storage';
import type { BackendProduct } from '../types/product';

const KEY = 'favorites:v2';

export type FavItem = BackendProduct & { savedAt: number };

async function read(): Promise<FavItem[]> {
  const raw = await AsyncStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : [];
}

async function write(list: FavItem[]) {
  await AsyncStorage.setItem(KEY, JSON.stringify(list));
}

export async function getFavorites(): Promise<FavItem[]> {
  return read();
}

export async function isFavorite(productUrl?: string) {
  if (!productUrl) return false;
  const list = await read();
  return list.some(x => x.productUrl === productUrl);
}

export async function toggleFavorite(item: BackendProduct): Promise<boolean> {
  if (!item?.productUrl) return false;
  const list = await read();
  const i = list.findIndex(x => x.productUrl === item.productUrl);
  if (i >= 0) {
    list.splice(i, 1);
    await write(list);
    return false; 
  } else {
    list.unshift({ ...item, savedAt: Date.now() });
    await write(list);
    return true; 
  }
}

export async function removeFavorite(productUrl: string) {
  const list = await read();
  const next = list.filter(x => x.productUrl !== productUrl);
  await write(next);
}

export async function clearFavorites() {
  await AsyncStorage.removeItem(KEY);
}
