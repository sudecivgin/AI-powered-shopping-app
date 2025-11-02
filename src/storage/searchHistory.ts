import { api } from "../lib/api";
import axios, { AxiosError } from "axios";

export type SearchHistoryItem = {
  id: string;     // normalize edilmiş URL ya da key
  value: string;  // ekranda göstereceğin ham değer
  ts: number;     // timestamp (ms)
};

export function normalizeInput(v: string) {
  const s = v.trim();
  try {
    const u = new URL(s);
    u.hash = "";
    u.search = "";
    if (u.pathname.endsWith("/")) u.pathname = u.pathname.slice(0, -1);
    if (u.protocol === "http:") u.protocol = "https:";
    return u.toString();
  } catch {
    return s;
  }
}

const PATHS = {
  add: "/api/SearchHistory/add",       // POST /api/SearchHistory/add
  recent: "/api/SearchHistory/recent", // GET  /api/SearchHistory/recent
} as const;

const safe = (v: any) => {
  try { return typeof v === "string" ? v : JSON.stringify(v); }
  catch { return String(v); }
};

const fullUrlFromApi = (path: string) => {
  const base = (api.defaults.baseURL ?? "").replace(/\/+$/, "");
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${base}${p}`;
};

const fullUrlFromError = (err: AxiosError) => {
  const base = (err.config?.baseURL ?? "").replace(/\/+$/, "");
  const url  = err.config?.url ?? "";
  if (/^https?:\/\//i.test(url)) return url;
  const p = url.startsWith("/") ? url : `/${url}`;
  return `${base}${p}`;
};

(() => {
  const b = api.defaults.baseURL ?? "";
  if (/(^|\/)api\/?$/i.test(b)) {
    console.warn(
      "⚠️ api.defaults.baseURL '/api' ile bitiyor. " +
      "PATHS de '/api/...' içeriyor. Çifte '/api' olmasın."
    );
  }
})();

export async function getHistory(): Promise<SearchHistoryItem[]> {
  try {
    const url = fullUrlFromApi(PATHS.recent);
    console.log("⏩ GET", url);

    const res = await api.get(PATHS.recent);

    if (Array.isArray(res.data)) {
      return res.data as SearchHistoryItem[];
    }
    console.warn("⚠️ getHistory: Beklenen array gelmedi:", res.data);
    return [];
  } catch (e) {
    const err = e as AxiosError;
    if (axios.isAxiosError(err)) {
      console.error(
        `❌ getHistory error | status=${err.response?.status ?? "no-response"} | url=${fullUrlFromError(err)} | data=${safe(err.response?.data ?? err.message)}`
      );
    } else {
      console.error("❌ getHistory unknown:", e);
    }
    return [];
  }
}

export async function addToHistory(input: string) {
  const value = input.trim();
  if (!value) return;

  const id = normalizeInput(value);
  const payload: SearchHistoryItem = { id, value, ts: Date.now() };

  try {
    const url = fullUrlFromApi(PATHS.add);
    console.log("⏩ POST", url, payload);

    await api.post(PATHS.add, payload);

    console.log("✅ Search history added");
  } catch (e) {
    const err = e as AxiosError;
    if (axios.isAxiosError(err)) {
      console.error(
        `❌ addToHistory error | status=${err.response?.status ?? "no-response"} | url=${fullUrlFromError(err)} | data=${safe(err.response?.data ?? err.message)}`
      );
    } else {
      console.error("❌ addToHistory unknown:", e);
    }
  }
}
