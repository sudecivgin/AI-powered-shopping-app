jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn().mockResolvedValue(undefined),
  getItem: jest.fn().mockResolvedValue(null),
}));

jest.mock('../../lib/api', () => ({
  api: {
    post: jest.fn(),
  },
}));

import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../../lib/api';
import * as llm from '../llm';

const mockPost = api.post as jest.Mock;
const mockGetItem = AsyncStorage.getItem as jest.Mock;
const mockSetItem = AsyncStorage.setItem as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
});


describe('LLM Mode', () => {
  it('default cloud', () => {
    expect(llm.getLlmMode()).toBe('cloud');
  });

  it('setLlmMode works', async () => {
    await llm.setLlmMode('local');
    expect(llm.getLlmMode()).toBe('local');
    expect(mockSetItem).toHaveBeenCalledWith('@llm_mode', 'local');
  });

  it('setLlmMode hata olsa bile çökmez', async () => {
    mockSetItem.mockRejectedValueOnce(new Error('fail'));
    await expect(llm.setLlmMode('local')).resolves.not.toThrow();
  });

  it('initLlmMode cloud', async () => {
    mockGetItem.mockResolvedValueOnce('cloud');
    await llm.initLlmMode();
    expect(llm.getLlmMode()).toBe('cloud');
  });

  it('initLlmMode local', async () => {
    mockGetItem.mockResolvedValueOnce('local');
    await llm.initLlmMode();
    expect(llm.getLlmMode()).toBe('local');
  });

  it('init invalid → cloud', async () => {
    mockGetItem.mockResolvedValueOnce('xxx');
    await llm.initLlmMode();
    expect(llm.getLlmMode()).toBe('cloud');
  });

  it('init error → cloud', async () => {
    mockGetItem.mockRejectedValueOnce(new Error());
    await llm.initLlmMode();
    expect(llm.getLlmMode()).toBe('cloud');
  });
});


describe('helper functions', () => {
  const anyLlm: any = llm;

  it('tryParseAny object döner', () => {
    const obj = { a: 1 };
    expect(anyLlm.tryParseAny(obj)).toEqual(obj);
  });

  it('tryParseAny JSON parse eder', () => {
    const input = '{"a":1}';
    const result = anyLlm.tryParseAny(input);
    expect(result.a).toBe(1);
  });

  it('tryParseAny double JSON parse eder', () => {
    const input = '"{\\"a\\":2}"';
    const result = anyLlm.tryParseAny(input);
    expect(result.a).toBe(2);
  });

  it('tryParseAny parse edilemez string döner', () => {
    const input = 'random text';
    const result = anyLlm.tryParseAny(input);
    expect(result).toBe('random text');
  });

  it('extractJsonCandidate json block', () => {
    const input = '```json {"a":1} ```';
    const result = anyLlm.extractJsonCandidate(input);
    expect(result).toContain('"a":1');
  });

  it('extractJsonCandidate normal block', () => {
    const input = '``` {"b":2} ```';
    const result = anyLlm.extractJsonCandidate(input);
    expect(result).toContain('"b":2');
  });

  it('extractJsonCandidate plain text', () => {
    const input = 'plain';
    const result = anyLlm.extractJsonCandidate(input);
    expect(result).toBe('plain');
  });
});


describe('compareProducts', () => {
  it('2den az URL → hata', async () => {
    await expect(llm.compareProducts(['a'])).rejects.toThrow();
  });

  it('invalid URL → hata', async () => {
    await expect(llm.compareProducts(['abc', 'ftp://x'])).rejects.toThrow();
  });

  it('başarılı products', async () => {
    mockPost.mockResolvedValueOnce({
      data: {
        sessionId: '1',
        durationMs: 100,
        products: [{ name: 'A' }],
      },
    });

    const res = await llm.compareProducts([
      'https://a.com',
      'https://b.com',
    ]);

    expect(res.products?.length).toBe(1);
  });

  it('wrapper unwrap', async () => {
    mockPost.mockResolvedValueOnce({
      data: {
        sessionId: 'x',
        data: {
          products: [{ name: 'B' }],
        },
      },
    });

    const res = await llm.compareProducts([
      'https://a.com',
      'https://b.com',
    ]);

    expect(res.products).toBeDefined();
  });

  it('root object değil', async () => {
    mockPost.mockResolvedValueOnce({
      data: 'string response',
    });

    const res = await llm.compareProducts([
      'https://a.com',
      'https://b.com',
    ]);

    expect(res.raw_text).toBeDefined();
  });

  it('fallback raw_text', async () => {
    mockPost.mockResolvedValueOnce({
      data: { unknown: 1 },
    });

    const res = await llm.compareProducts([
      'https://a.com',
      'https://b.com',
    ]);

    expect(res.raw_text).toContain('unknown');
  });

  it('api error → throw etmez', async () => {
    mockPost.mockRejectedValueOnce({ message: 'fail' });

    const res = await llm.compareProducts([
      'https://a.com',
      'https://b.com',
    ]);

    expect(res.raw_text).toContain('fail');
  });

  it('url trim çalışır', async () => {
    mockPost.mockResolvedValueOnce({
      data: { products: [] },
    });

    await llm.compareProducts([
      '  https://a.com  ',
      '  https://b.com  ',
    ]);

    const args = mockPost.mock.calls[0][1];
    expect(args.urls[0]).toBe('https://a.com');
  });
});


describe('compareProductsLocal', () => {
  const products = [
    { name: 'A', price: '1', description: 'x', platform: 't' },
    { name: 'B', price: '2', description: 'y', platform: 't' },
  ];

  it('2den az ürün → hata', async () => {
    await expect(llm.compareProductsLocal([products[0]])).rejects.toThrow();
  });

  it('başarılı', async () => {
    mockPost.mockResolvedValueOnce({
      data: {
        sessionId: 'l',
        products: [{ name: 'A' }],
      },
    });

    const res = await llm.compareProductsLocal(products);
    expect(res.products?.length).toBe(1);
  });

  it('comparison string', async () => {
    mockPost.mockResolvedValueOnce({
      data: { comparison: 'iyi' },
    });

    const res = await llm.compareProductsLocal(products);
    expect(res.comparison).toBe('iyi');
  });

  it('response field', async () => {
    mockPost.mockResolvedValueOnce({
      data: { response: 'cevap' },
    });

    const res = await llm.compareProductsLocal(products);
    expect(res.raw_text).toBe('cevap');
  });

  it('root object değil', async () => {
    mockPost.mockResolvedValueOnce({
      data: 'string',
    });

    const res = await llm.compareProductsLocal(products);
    expect(res.raw_text).toBeDefined();
  });

  it('api error', async () => {
    mockPost.mockRejectedValueOnce({
      message: 'err',
      response: { data: { e: 1 } },
    });

    const res = await llm.compareProductsLocal(products);
    expect(res.raw_text).toBeDefined();
  });
});