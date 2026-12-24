jest.mock('../../lib/api', () => ({
  api: {
    post: jest.fn(),
    get: jest.fn(),
  },
}));

import { api } from '../../lib/api';
import * as scrape from '../scrape';

const mockPost = api.post as jest.Mock;
const mockGet = api.get as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
});


describe('parsePriceLike', () => {
  const anyScrape: any = scrape;

  it('number döner', () => {
    expect(anyScrape.parsePriceLike(100)).toBe(100);
  });

  it('string parse eder', () => {
    expect(anyScrape.parsePriceLike('1.234,56')).toBe(1234.56);
  });

  it('geçersiz string undefined döner', () => {
    expect(anyScrape.parsePriceLike('abc')).toBeUndefined();
  });

  it('null → undefined döner', () => {
    expect(anyScrape.parsePriceLike(null)).toBeUndefined();
  });

  it('undefined → undefined döner', () => {
    expect(anyScrape.parsePriceLike(undefined)).toBeUndefined();
  });

  it('integer string parse eder', () => {
    expect(anyScrape.parsePriceLike('500')).toBe(500);
  });
});


describe('sleep', () => {
  it('verilen ms sonra resolve olur', async () => {
    jest.useFakeTimers();
    const promise = scrape.sleep(2000);
    jest.advanceTimersByTime(2000);
    await expect(promise).resolves.toBeUndefined();
    jest.useRealTimers();
  });
});


describe('fetchScrapedProducts', () => {


  beforeEach(() => {
    // Polling beklemelerini atla: sleep modül içinden çağrıldığı için setTimeout mocklanır
    jest.spyOn(globalThis, 'setTimeout').mockImplementation(((cb: () => void) => {
      cb();
      return 0;
    }) as any);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });


  it('http/https olmayan url → throw', async () => {
    await expect(scrape.fetchScrapedProducts('abc')).rejects.toThrow(
      'Lütfen https://'
    );
  });

  it('boş string → throw', async () => {
    await expect(scrape.fetchScrapedProducts('')).rejects.toThrow();
  });

  it('jobId gelmezse → throw', async () => {
    mockPost.mockResolvedValueOnce({ data: {} });

    await expect(
      scrape.fetchScrapedProducts('https://a.com')
    ).rejects.toThrow('Job başlatılamadı');
  });

  it('POST hata fırlatırsa → throw', async () => {
    mockPost.mockRejectedValueOnce(new Error('network fail'));

    await expect(
      scrape.fetchScrapedProducts('https://a.com')
    ).rejects.toThrow('network fail');
  });

  it("doğru endpoint ve payload ile POST çağırır", async () => {
    mockPost.mockResolvedValueOnce({ data: { jobId: '1' } });
    mockGet.mockResolvedValueOnce({
      data: { status: 'completed', data: { products: [] } },
    });

    await scrape.fetchScrapedProducts('https://a.com');

    expect(mockPost).toHaveBeenCalledWith(
      '/api/ProductScraping/scrape',
      { url: 'https://a.com' }
    );
  });


  it('ilk poll completed → ürünleri döner', async () => {
    mockPost.mockResolvedValueOnce({ data: { jobId: '1' } });
    mockGet.mockResolvedValueOnce({
      data: {
        status: 'completed',
        data: { products: [{ name: 'A', price: '100' }] },
      },
    });

    const res = await scrape.fetchScrapedProducts('https://a.com');

    expect(res).toHaveLength(1);
    expect(res[0].name).toBe('A');
    expect(res[0].price).toBe(100);
  });

  it('pending → sonra completed', async () => {
    mockPost.mockResolvedValueOnce({ data: { jobId: '1' } });
    mockGet
      .mockResolvedValueOnce({ data: { status: 'pending' } })
      .mockResolvedValueOnce({
        data: {
          status: 'completed',
          data: { products: [{ name: 'B', price: 200 }] },
        },
      });

    const res = await scrape.fetchScrapedProducts('https://a.com');

    expect(res).toHaveLength(1);
    expect(res[0].name).toBe('B');
  });

 
  it('status failed → data.error mesajı ile throw', async () => {
    mockPost.mockResolvedValueOnce({ data: { jobId: '1' } });
    mockGet.mockResolvedValueOnce({
      data: { status: 'failed', data: { error: 'fail reason' } },
    });

    await expect(
      scrape.fetchScrapedProducts('https://a.com')
    ).rejects.toThrow('fail reason');
  });

  it('status failed, error mesajı yoksa default mesaj', async () => {
    mockPost.mockResolvedValueOnce({ data: { jobId: '1' } });
    mockGet.mockResolvedValueOnce({
      data: { status: 'failed', data: {} },
    });

    await expect(
      scrape.fetchScrapedProducts('https://a.com')
    ).rejects.toThrow('Scrape başarısız');
  });

 
  it('60 poll sonunda hâlâ pending → zaman aşımı throw', async () => {
    mockPost.mockResolvedValueOnce({ data: { jobId: '1' } });
    mockGet.mockResolvedValue({ data: { status: 'pending' } });

    await expect(
      scrape.fetchScrapedProducts('https://a.com')
    ).rejects.toThrow('zaman aşımına');

    
    expect(mockGet).toHaveBeenCalledTimes(60);
  }, 15000);


  it('poll sırasında GET hata fırlatırsa → throw', async () => {
    mockPost.mockResolvedValueOnce({ data: { jobId: '1' } });
    mockGet.mockRejectedValueOnce(new Error('poll fail'));

    await expect(
      scrape.fetchScrapedProducts('https://a.com')
    ).rejects.toThrow('poll fail');
  });


  it('data direkt obje ise tek ürün olarak flatten eder', async () => {
    mockPost.mockResolvedValueOnce({ data: { jobId: '1' } });
    mockGet.mockResolvedValueOnce({
      data: {
        status: 'completed',
        data: { name: 'Ürün', price: '150' },
      },
    });

    const res = await scrape.fetchScrapedProducts('https://a.com');

    expect(res).toHaveLength(1);
    expect(res[0].name).toBe('Ürün');
    expect(res[0].price).toBe(150);
  });


  it('platforms varsa her platform ayrı ürün olur', async () => {
    mockPost.mockResolvedValueOnce({ data: { jobId: '1' } });
    mockGet.mockResolvedValueOnce({
      data: {
        status: 'completed',
        data: {
          products: [
            {
              name: 'Ana Ürün',
              platforms: [
                { name: 'Platform A', price: 100 },
                { name: 'Platform B', price: '200' },
              ],
            },
          ],
        },
      },
    });

    const res = await scrape.fetchScrapedProducts('https://a.com');

    expect(res).toHaveLength(2);
    expect(res[0].name).toBe('Platform A');
    expect(res[0].price).toBe(100);
    expect(res[1].name).toBe('Platform B');
    expect(res[1].price).toBe(200);
  });

  it('platforms boşsa ana ürünün adı kullanılır', async () => {
    mockPost.mockResolvedValueOnce({ data: { jobId: '1' } });
    mockGet.mockResolvedValueOnce({
      data: {
        status: 'completed',
        data: {
          products: [{ name: 'Tek Ürün', price: 99, platforms: [] }],
        },
      },
    });

    const res = await scrape.fetchScrapedProducts('https://a.com');

    expect(res).toHaveLength(1);
    expect(res[0].name).toBe('Tek Ürün');
  });

  // ── Flatten: boş products ──
  it('products boş array ise boş array döner', async () => {
    mockPost.mockResolvedValueOnce({ data: { jobId: '1' } });
    mockGet.mockResolvedValueOnce({
      data: { status: 'completed', data: { products: [] } },
    });

    const res = await scrape.fetchScrapedProducts('https://a.com');

    expect(res).toEqual([]);
  });

  it('url trim edilir ve POST payload olarak gönderilir', async () => {
    mockPost.mockResolvedValueOnce({ data: { jobId: '1' } });
    mockGet.mockResolvedValueOnce({
      data: { status: 'completed', data: { products: [] } },
    });

    await scrape.fetchScrapedProducts('  https://a.com  ');

    expect(mockPost).toHaveBeenCalledWith(
      '/api/ProductScraping/scrape',
      { url: 'https://a.com' }
    );
  });
});