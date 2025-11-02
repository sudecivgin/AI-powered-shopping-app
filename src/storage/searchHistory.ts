import AsyncStorage from '@react-native-async-storage/async-storage';

export const SEARCH_HISTORY_KEY = 'search:history:v1';
const MAX_ITEMS = 15;

export type SearchHistoryItem = {
  id: string;
  value: string;
  ts: number;
};

export function normalizeInput(v: string) {
  const s = v.trim();
  try {
    const u = new URL(s);
    u.hash = '';
    u.search = '';
    if (u.pathname.endsWith('/')) u.pathname = u.pathname.slice(0, -1);
    if (u.protocol === 'http:') u.protocol = 'https:';
    return u.toString();
  } catch {
    return s;
  }
}

export async function getHistory(): Promise<SearchHistoryItem[]> {
  const raw = await AsyncStorage.getItem(SEARCH_HISTORY_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function addToHistory(input: string) {
  const value = input.trim();
  if (!value) return;

  const id = normalizeInput(value);
  const now = Date.now();
  const list = await getHistory();

  const without = list.filter(it => it.id !== id);
  const next: SearchHistoryItem[] = [{ id, value, ts: now }, ...without].slice(0, MAX_ITEMS);

  await AsyncStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(next));
}
