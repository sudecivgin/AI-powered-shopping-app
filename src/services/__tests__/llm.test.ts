// src/services/__tests__/llm.test.ts

// AsyncStorage mock
jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn().mockResolvedValue(undefined),
  getItem: jest.fn().mockResolvedValue(null),
}));

// api mock
jest.mock('../../lib/api', () => ({
  api: {
    post: jest.fn(),
  },
}));

import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../../lib/api';
import {
  getLlmMode,
  setLlmMode,
  initLlmMode,
  compareProducts,
  compareProductsLocal,
} from '../llm';

const mockPost = api.post as jest.Mock;
const mockGetItem = AsyncStorage.getItem as jest.Mock;
const mockSetItem = AsyncStorage.setItem as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
});

// ─── LLM MODE ─────────────────────────────────────────────────────────────────

describe('getLlmMode', () => {
  it('varsayılan olarak cloud döner', () => {
    expect(getLlmMode()).toBe('cloud');
  });
});

describe('setLlmMode', () => {
  it('modu değiştirir ve AsyncStorage\'a kaydeder', async () => {
    await setLlmMode('local');
    expect(getLlmMode()).toBe('local');
    expect(mockSetItem).toHaveBeenCalledWith('@llm_mode', 'local');
    await setLlmMode('cloud'); // geri al
  });

  it('AsyncStorage hatası olsa bile çökmez', async () => {
    mockSetItem.mockRejectedValueOnce(new Error('storage error'));
    await expect(setLlmMode('local')).resolves.not.toThrow();
    await setLlmMode('cloud');
  });
});

describe('initLlmMode', () => {
  it('storage\'da cloud varsa cloud atar', async () => {
    mockGetItem.mockResolvedValueOnce('cloud');
    await initLlmMode();
    expect(getLlmMode()).toBe('cloud');
  });

  it('storage\'da local varsa local atar', async () => {
    mockGetItem.mockResolvedValueOnce('local');
    await initLlmMode();
    expect(getLlmMode()).toBe('local');
    await setLlmMode('cloud');
  });

  it('storage\'da geçersiz değer varsa cloud atar', async () => {
    mockGetItem.mockResolvedValueOnce('invalid-value');
    await initLlmMode();
    expect(getLlmMode()).toBe('cloud');
  });

  it('storage hatası olursa cloud atar', async () => {
    mockGetItem.mockRejectedValueOnce(new Error('read error'));
    await initLlmMode();
    expect(getLlmMode()).toBe('cloud');
  });
});

// ─── compareProducts ───────────────────────────────────────────────────────────

describe('compareProducts', () => {
  it('2\'den az geçerli URL ile hata fırlatır', async () => {
    await expect(compareProducts(['https://site.com'])).rejects.toThrow(
      'en az iki geçerli URL',
    );
  });

  it('geçersiz URL\'leri filtreler, yeterli kalmayınca hata fırlatır', async () => {
    await expect(compareProducts(['not-a-url', 'ftp://invalid'])).rejects.toThrow();
  });

  it('başarılı yanıtta products döner', async () => {
    mockPost.mockResolvedValueOnce({
      data: {
        sessionId: 'ses-1',
        durationMs: 500,
        products: [{ name: 'Ürün A', price: '100' }],
      },
    });

    const result = await compareProducts([
      'https://site1.com/urun',
      'https://site2.com/urun',
    ]);

    expect(result.products).toHaveLength(1);
    expect(result.sessionId).toBe('ses-1');
    expect(result.durationMs).toBe(500);
  });

  it('API hatasında raw_text ile döner, throw etmez', async () => {
    mockPost.mockRejectedValueOnce({ message: 'Network Error' });

    const result = await compareProducts([
      'https://site1.com/urun',
      'https://site2.com/urun',
    ]);

    expect(result.raw_text).toContain('Network Error');
  });

  it('wrapper { data: {...} } formatını unwrap eder', async () => {
    mockPost.mockResolvedValueOnce({
      data: {
        sessionId: 'outer-ses',
        data: {
          products: [{ name: 'Ürün B' }],
          comparison: 'Ürün B daha iyi',
        },
      },
    });

    const result = await compareProducts([
      'https://a.com/p',
      'https://b.com/p',
    ]);

    expect(result.products).toBeDefined();
  });

  it('trailing boşluklu URL\'leri temizler', async () => {
    mockPost.mockResolvedValueOnce({
      data: { products: [{ name: 'X' }] },
    });

    await compareProducts([
      '  https://site1.com/urun  ',
      '  https://site2.com/urun  ',
    ]);

    const calledWith = mockPost.mock.calls[0][1];
    expect(calledWith.urls[0]).toBe('https://site1.com/urun');
  });
});

// ─── compareProductsLocal ──────────────────────────────────────────────────────

describe('compareProductsLocal', () => {
  const products = [
    { name: 'Ürün A', price: '100', description: 'Açıklama A', platform: 'Trendyol' },
    { name: 'Ürün B', price: '200', description: 'Açıklama B', platform: 'Hepsiburada' },
  ];

  it('2\'den az ürünle hata fırlatır', async () => {
    await expect(compareProductsLocal([products[0]])).rejects.toThrow(
      'en az iki ürün',
    );
  });

  it('boş array ile hata fırlatır', async () => {
    await expect(compareProductsLocal([])).rejects.toThrow();
  });

  it('başarılı yanıtta products döner', async () => {
    mockPost.mockResolvedValueOnce({
      data: {
        sessionId: 'local-ses',
        durationMs: 1000,
        products: [{ name: 'Ürün A' }, { name: 'Ürün B' }],
      },
    });

    const result = await compareProductsLocal(products);

    expect(result.products).toHaveLength(2);
    expect(result.sessionId).toBe('local-ses');
  });

  it('API hatasında raw_text ile döner, throw etmez', async () => {
    mockPost.mockRejectedValueOnce({
      message: 'timeout',
      response: { data: { error: 'zaman aşımı' } },
    });

    const result = await compareProductsLocal(products);
    expect(result.raw_text).toBeDefined();
  });

  it('comparison string olduğunda döner', async () => {
    mockPost.mockResolvedValueOnce({
      data: {
        comparison: 'Ürün A daha ucuz',
      },
    });

    const result = await compareProductsLocal(products);
    expect(result.comparison).toBe('Ürün A daha ucuz');
  });
});