// src/storage/__tests__/searchHistory.test.ts

jest.mock('../../lib/api', () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
    defaults: { baseURL: 'https://api.example.com' },
  },
}));

jest.mock('axios', () => ({
  ...jest.requireActual('axios'),
  isAxiosError: (e: any) => e?.isAxiosError === true,
}));

import { api } from '../../lib/api';
import { getHistory, addToHistory, normalizeInput } from '../searchHistory';

const mockGet = api.get as jest.Mock;
const mockPost = api.post as jest.Mock;

beforeEach(() => jest.clearAllMocks());

// ─── normalizeInput ────────────────────────────────────────────────────────────

describe('normalizeInput', () => {
  it('düz metin girişi trim\'ler', () => {
    expect(normalizeInput('  telefon  ')).toBe('telefon');
  });

  it('URL\'den hash ve query temizler', () => {
    const result = normalizeInput('https://site.com/urun?ref=abc#top');
    expect(result).not.toContain('#top');
    expect(result).not.toContain('?ref=abc');
  });

  it('http\'yi https\'ye çevirir', () => {
    const result = normalizeInput('http://site.com/urun');
    expect(result.startsWith('https://')).toBe(true);
  });

  it('sondaki slash\'ı kaldırır', () => {
    const result = normalizeInput('https://site.com/urun/');
    expect(result.endsWith('/')).toBe(false);
  });
});

// ─── getHistory ────────────────────────────────────────────────────────────────

describe('getHistory', () => {
  it('array response döner', async () => {
    const fakeHistory = [
      { id: 'https://x.com', value: 'https://x.com', ts: 1000 },
    ];
    mockGet.mockResolvedValueOnce({ data: fakeHistory });

    const result = await getHistory();
    expect(result).toEqual(fakeHistory);
  });

  it('array değil gelirse boş array döner', async () => {
    mockGet.mockResolvedValueOnce({ data: { message: 'empty' } });
    const result = await getHistory();
    expect(result).toEqual([]);
  });

  it('API hatası olursa boş array döner, throw etmez', async () => {
    mockGet.mockRejectedValueOnce({ isAxiosError: true, response: { status: 500 }, message: 'err' });
    const result = await getHistory();
    expect(result).toEqual([]);
  });
});

// ─── addToHistory ──────────────────────────────────────────────────────────────

describe('addToHistory', () => {
  it('boş string\'de hiçbir şey yapmaz', async () => {
    await addToHistory('   ');
    expect(mockPost).not.toHaveBeenCalled();
  });

  it('geçerli girişi POST eder', async () => {
    mockPost.mockResolvedValueOnce({});
    await addToHistory('https://trendyol.com/urun');

    expect(mockPost).toHaveBeenCalledWith(
      '/api/SearchHistory/add',
      expect.objectContaining({
        value: 'https://trendyol.com/urun',
        id: expect.any(String),
        ts: expect.any(Number),
      }),
    );
  });

  it('API hatası olursa throw etmez', async () => {
    mockPost.mockRejectedValueOnce({ isAxiosError: true, response: { status: 400 }, message: 'bad' });
    await expect(addToHistory('arama')).resolves.not.toThrow();
  });
});