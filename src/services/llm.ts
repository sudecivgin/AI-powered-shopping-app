// src/services/llm.ts
import { api } from '../lib/api';

export type ComparedProduct = {
  name?: string;
  price?: string;
  features?: Record<string, string>;
  rating?: string;
  summary?: string;
};

export type CompareResponse = {
  products?: ComparedProduct[];
  comparison?: Record<string, any>;
  raw_text?: string;
};

// ```json ... ``` veya string içinde JSON dönerse temizle
function extractJsonCandidate(text: string): string {
  const fenceJson = /```json([\s\S]*?)```/i.exec(text);
  if (fenceJson?.[1]) return fenceJson[1].trim();
  const fenceAny = /```([\s\S]*?)```/i.exec(text);
  if (fenceAny?.[1]) return fenceAny[1].trim();
  return text.trim();
}

function tryParseAny(input: any): any {
  if (input && typeof input === 'object') return input;
  if (typeof input === 'string') {
    const candidate = extractJsonCandidate(input);
    try {
      const once = JSON.parse(candidate);
      if (typeof once === 'string') {
        try { return JSON.parse(once); } catch { return once; }
      }
      return once;
    } catch {
      return input;
    }
  }
  return input;
}

export async function compareProducts(urls: string[]): Promise<CompareResponse> {
  const clean = urls
    .map(u => (typeof u === 'string' ? u.trim() : ''))
    .filter(u => /^https?:\/\/.+/i.test(u));

  if (clean.length < 2) {
    throw new Error('Karşılaştırma için en az iki geçerli URL seçmelisin.');
  }

  // Tek kesin rota (Swagger’a göre)
  const PATH = '/api/ProductCompare/compare';

  try {
    const res = await api.post(PATH, { urls: clean }, { timeout: 120000 });

    // (İstersen debug) console.log('[LLM] STATUS:', res.status, 'PATH:', PATH);
    const normalized = tryParseAny(res.data);

    if (!normalized || typeof normalized !== 'object') {
      return { raw_text: String(res.data ?? '') };
    }

    const products = Array.isArray((normalized as any).products) ? (normalized as any).products : undefined;
    const comparison = (normalized as any).comparison ?? undefined;
    const raw_text = typeof (normalized as any).raw_text === 'string' ? (normalized as any).raw_text : undefined;

    return (products || comparison || raw_text)
      ? { products, comparison, raw_text }
      : { raw_text: JSON.stringify(normalized) };

  } catch (e: any) {
    // (İstersen debug) console.log('[LLM ERR]', e?.response?.status, e?.response?.data);
    throw e;
  }
}
