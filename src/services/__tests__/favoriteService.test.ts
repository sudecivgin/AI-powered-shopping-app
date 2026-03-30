// src/services/__tests__/favoriteService.test.ts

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

beforeEach(() => jest.clearAllMocks());

describe('getFavorites', () => {
  it('data doğrudan array ise döner', async () => {
    const fakeData = [{ id: '1', productUrl: 'https://x.com' }];
    mockGet.mockResolvedValueOnce({ data: fakeData });

    const result = await getFavorites();
    expect(result).toEqual(fakeData);
  });

  it('data.data array ise onu döner', async () => {
    const fakeData = [{ id: '2', productUrl: 'https://y.com' }];
    mockGet.mockResolvedValueOnce({ data: { data: fakeData } });

    const result = await getFavorites();
    expect(result).toEqual(fakeData);
  });

  it('ne array ne data.data varsa boş array döner', async () => {
    mockGet.mockResolvedValueOnce({ data: { message: 'ok' } });
    const result = await getFavorites();
    expect(result).toEqual([]);
  });
});

describe('addFavorite', () => {
  it('toggle endpoint\'ini çağırır', async () => {
    mockPost.mockResolvedValueOnce({ data: { toggled: true } });
    await addFavorite('https://product.com');
    expect(mockPost).toHaveBeenCalledWith('/api/favorite/toggle', {
      productUrl: 'https://product.com',
    });
  });

  it('API hatasında throw eder', async () => {
    mockPost.mockRejectedValueOnce({ response: { data: { error: 'bad' } } });
    await expect(addFavorite('https://bad.com')).rejects.toBeDefined();
  });
});

describe('removeFavorite', () => {
  it('doğru ID ile delete çağırır', async () => {
    mockDelete.mockResolvedValueOnce({});
    await removeFavorite('fav-123');
    expect(mockDelete).toHaveBeenCalledWith('/api/favorite/fav-123');
  });
});

describe('categorizeFavorites', () => {
  it('hata olsa bile throw etmez', async () => {
    mockPost.mockRejectedValueOnce(new Error('server error'));
    await expect(categorizeFavorites()).resolves.not.toThrow();
  });

  it('başarılı çağrıda resolve eder', async () => {
    mockPost.mockResolvedValueOnce({});
    await expect(categorizeFavorites()).resolves.not.toThrow();
  });
});