import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../lib/api';

export type LlmMode = 'cloud' | 'local';

const LLM_MODE_KEY = '@llm_mode';

let currentLlmMode: LlmMode = 'cloud';

export function getLlmMode(): LlmMode {
  return currentLlmMode;
}

export async function setLlmMode(mode: LlmMode) {
  currentLlmMode = mode;
  try {
    await AsyncStorage.setItem(LLM_MODE_KEY, mode);
  } catch (e) {
    console.warn('LLM mode save error', e);
  }
}

export async function initLlmMode() {
  try {
    const saved = await AsyncStorage.getItem(LLM_MODE_KEY);
    if (saved === 'cloud' || saved === 'local') {
      currentLlmMode = saved;
    } else {
      currentLlmMode = 'cloud';
    }
  } catch {
    currentLlmMode = 'cloud';
  }
}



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


export type LocalLlmProductPayload = {
  name: string;
  price: string;
  description: string;
  platform: string;
};


const CLOUD_COMPARE_PATH = '/api/ProductCompare/compare';

const LOCAL_COMPARE_PATH = '/api/ProductCompare/localllmcompare';


function extractJsonCandidate(text: string): string {
  if (!text) return '';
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
        try {
          return JSON.parse(once);
        } catch {
          return once;
        }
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

  try {
    const res = await api.post(
      CLOUD_COMPARE_PATH,
      { urls: clean },
      { timeout: 120000 },
    );

    console.log('CLOUD LLM RAW RESPONSE ==>', res.data);

    const normalized = tryParseAny(res.data);

    if (!normalized || typeof normalized !== 'object') {
      return { raw_text: String(res.data ?? '') };
    }

    const products = Array.isArray((normalized as any).products)
      ? ((normalized as any).products as ComparedProduct[])
      : undefined;

    const comparison =
      (normalized as any).comparison &&
      typeof (normalized as any).comparison === 'object'
        ? ((normalized as any).comparison as Record<string, any>)
        : undefined;

    const raw_text =
      typeof (normalized as any).raw_text === 'string'
        ? ((normalized as any).raw_text as string)
        : undefined;

    return products || comparison || raw_text
      ? { products, comparison, raw_text }
      : { raw_text: JSON.stringify(normalized) };
  } catch (e: any) {
    console.log('CLOUD LLM ERROR ==>', e?.message ?? e);
    return {
      raw_text:
        e?.response?.data
          ? JSON.stringify(e.response.data)
          : String(e?.message ?? e),
    };
  }
}


export async function compareProductsLocal(
  products: LocalLlmProductPayload[],
): Promise<CompareResponse> {
  if (!products || products.length < 2) {
    throw new Error(
      'Yerel LLM karşılaştırması için en az iki ürün göndermelisin.',
    );
  }

  try {
    const res = await api.post(
      LOCAL_COMPARE_PATH,
      { products },
      { timeout: 120000 },
    );

    console.log('LOCAL LLM RAW RESPONSE ==>', res.data);

    const normalized = tryParseAny(res.data);

    if (!normalized || typeof normalized !== 'object') {
      return { raw_text: String(res.data ?? '') };
    }

    const resultProducts = Array.isArray((normalized as any).products)
      ? ((normalized as any).products as ComparedProduct[])
      : undefined;

    const comparison =
      (normalized as any).comparison &&
      typeof (normalized as any).comparison === 'object'
        ? ((normalized as any).comparison as Record<string, any>)
        : undefined;

    const raw_text =
      typeof (normalized as any).raw_text === 'string'
        ? ((normalized as any).raw_text as string)
        : undefined;

    return resultProducts || comparison || raw_text
      ? { products: resultProducts, comparison, raw_text }
      : { raw_text: JSON.stringify(normalized) };
  } catch (e: any) {
    console.log('LOCAL LLM ERROR ==>', e?.message ?? e);
    return {
      raw_text:
        e?.response?.data
          ? JSON.stringify(e.response.data)
          : String(e?.message ?? e),
    };
  }
}
