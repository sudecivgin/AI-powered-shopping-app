jest.mock('../../lib/api', () => ({
  api: { post: jest.fn(), get: jest.fn() },
}));

jest.mock('../scrape', () => ({
  ...jest.requireActual('../scrape'),
  sleep: () => Promise.resolve(),
}));

import { api } from '../../lib/api';
import { fetchScrapedProducts } from '../scrape';

const mockPost = api.post as jest.Mock;
const mockGet = api.get as jest.Mock;

beforeEach(() => jest.clearAllMocks());

describe('fetchScrapedProducts', () => {
  it('geçersiz URL\'de hata fırlatır', async () => {
    await expect(fetchScrapedProducts('geçersiz-url')).rejects.toThrow('https://');
  });

  it('boş string\'de hata fırlatır', async () => {
    await expect(fetchScrapedProducts('')).rejects.toThrow();
  });

  it('jobId dönmezse hata fırlatır', async () => {
    mockPost.mockResolvedValueOnce({ data: {} });
    await expect(fetchScrapedProducts('https://trendyol.com/urun')).rejects.toThrow('Job başlatılamadı');
  });

  it('job failed durumunda hata fırlatır', async () => {
    mockPost.mockResolvedValueOnce({ data: { jobId: 'j-1' } });
    mockGet.mockResolvedValueOnce({
      data: { status: 'failed', data: { error: 'Scrape hatası' } },
    });
    await expect(fetchScrapedProducts('https://trendyol.com/urun')).rejects.toThrow('Scrape hatası');
  });

  it('başarılı scrape sonucunda ürünleri döner', async () => {
    mockPost.mockResolvedValueOnce({ data: { jobId: 'j-2' } });
    mockGet.mockResolvedValueOnce({
      data: {
        status: 'completed',
        data: [{ name: 'Test Ürün', price: 299, currency: 'TRY', platformName: 'Trendyol' }],
      },
    });
    const result = await fetchScrapedProducts('https://trendyol.com/urun');
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Test Ürün');
  });

  it('platforms array içeren ürünleri flatten eder', async () => {
    mockPost.mockResolvedValueOnce({ data: { jobId: 'j-3' } });
    mockGet.mockResolvedValueOnce({
      data: {
        status: 'completed',
        data: [{
          name: 'Ürün Ana',
          platforms: [
            { name: 'Ürün A', price: 100, platformName: 'Trendyol' },
            { name: 'Ürün B', price: 120, platformName: 'Hepsiburada' },
          ],
        }],
      },
    });
    const result = await fetchScrapedProducts('https://trendyol.com/urun');
    expect(result).toHaveLength(2);
    expect(result[0].platformName).toBe('Trendyol');
  });

  it('data boş array ise boş döner', async () => {
    mockPost.mockResolvedValueOnce({ data: { jobId: 'j-4' } });
    mockGet.mockResolvedValueOnce({ data: { status: 'completed', data: [] } });
    const result = await fetchScrapedProducts('https://trendyol.com/urun');
    expect(result).toEqual([]);
  });
});