jest.mock('../../lib/api', () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
    delete: jest.fn(),
  },
}));

import { api } from '../../lib/api';
import {
  getFavorites,
  addFavorite,
  removeFavorite,
  categorizeFavorites,
} from '../favoriteService';

const mockGet = api.get as jest.Mock;
const mockPost = api.post as jest.Mock;
const mockDelete = api.delete as jest.Mock;

const makeMapped = (overrides = {}) => ({
  productName: 'Ürün',
  price: '',
  imageUrl: '',
  description: '',
  platformName: '',
  productUrl: '',
  productPlatformId: '',
  favoriteId: '',
  currency: 'TRY',
  lastPriceCheckedAt: null,
  category: 'Diğer',
  ...overrides,
});

beforeEach(() => jest.clearAllMocks());

describe('getFavorites', () => {
  it('doğru endpoint ile GET çağırır', async () => {
    mockGet.mockResolvedValueOnce({ data: [] });
    await getFavorites();
    expect(mockGet).toHaveBeenCalledWith('/api/favorite');
  });

  it('data doğrudan array ise map edip döner', async () => {
    const raw = [{ productName: 'Laptop', price: '100', currency: 'TRY' }];
    mockGet.mockResolvedValueOnce({ data: raw });

    const result = await getFavorites();

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      productName: 'Laptop',
      price: '100',
      currency: 'TRY',
    });
  });

  it('data.data array ise onu map edip döner', async () => {
    const raw = [{ productName: 'Phone', price: '200' }];
    mockGet.mockResolvedValueOnce({ data: { data: raw } });

    const result = await getFavorites();

    expect(result).toHaveLength(1);
    expect(result[0].productName).toBe('Phone');
  });

  it('ne array ne data.data varsa boş array döner', async () => {
    mockGet.mockResolvedValueOnce({ data: { message: 'ok' } });
    const result = await getFavorites();
    expect(result).toEqual([]);
  });

  it('map sonucu BackendProduct shape içerir', async () => {
    const raw = [{ id: 'abc', productUrl: 'https://x.com', category: 'Elektronik' }];
    mockGet.mockResolvedValueOnce({ data: raw });

    const result = await getFavorites();

    expect(result[0]).toMatchObject(
      makeMapped({
        productPlatformId: 'abc',
        favoriteId: 'abc',
        productUrl: 'https://x.com',
        category: 'Elektronik',
      })
    );
  });
});

describe('addFavorite', () => {
  it("toggle endpoint'ini ProductPlatformId ile çağırır", async () => {
    mockPost.mockResolvedValueOnce({ data: { toggled: true } });

    await addFavorite('PROD-123');

    expect(mockPost).toHaveBeenCalledWith('/api/favorite/toggle', {
      ProductPlatformId: 'PROD-123',
    });
  });

  it('başarılı çağrıda response data döner', async () => {
    mockPost.mockResolvedValueOnce({ data: { toggled: true } });

    const result = await addFavorite('PROD-123');

    expect(result).toEqual({ toggled: true });
  });

  it('productPlatformId boşsa productUrl regex ile ID parse eder', async () => {
    mockPost.mockResolvedValueOnce({ data: {} });

    await addFavorite('', 'https://trendyol.com/some-product-p-987654');

    expect(mockPost).toHaveBeenCalledWith('/api/favorite/toggle', {
      ProductPlatformId: '987654',
      ProductUrl: 'https://trendyol.com/some-product-p-987654',
    });
  });

  it('hem productPlatformId hem productUrl yoksa throw eder', async () => {
    await expect(addFavorite('')).rejects.toThrow('ProductPlatformId bulunamadı');
  });

  it('API hatasında throw eder', async () => {
    mockPost.mockRejectedValueOnce({ response: { data: { error: 'bad' } } });

    await expect(addFavorite('PROD-999')).rejects.toBeTruthy();
  });
});

describe('removeFavorite', () => {
  it('doğru ID ile delete çağırır', async () => {
    mockDelete.mockResolvedValueOnce({});

    await removeFavorite('fav-123');

    expect(mockDelete).toHaveBeenCalledWith('/api/favorite/fav-123');
  });

  it('farklı ID ile doğru URL oluşturur', async () => {
    mockDelete.mockResolvedValueOnce({});

    await removeFavorite('abc-999');

    expect(mockDelete).toHaveBeenCalledWith('/api/favorite/abc-999');
  });
});

describe('categorizeFavorites', () => {
  it('doğru endpoint çağırır', async () => {
    mockPost.mockResolvedValueOnce({});

    await categorizeFavorites();

    expect(mockPost).toHaveBeenCalledWith('/api/favorite/categorize');
  });

  it('hata olsa bile throw etmez', async () => {
    mockPost.mockRejectedValueOnce(new Error('server error'));

    await expect(categorizeFavorites()).resolves.toBeUndefined();
  });

  it('başarılı çağrıda undefined döner', async () => {
    mockPost.mockResolvedValueOnce({ data: {} });

    await expect(categorizeFavorites()).resolves.toBeUndefined();
  });
});