import type { AxiosInstance } from 'axios';
import MockAdapter from 'axios-mock-adapter';

type BackendProduct = {
  platformName: string;
  productName: string;
  description: string;
  productUrl: string;
  price: number;
  currency: string;
  imageUrl: string;
  scrapedDate: string;
};

// 🔹 Sahte veri (örnek ürünler)
const products: BackendProduct[] = [
  {
    platformName: 'Trendyol',
    productName: 'Apple iPhone 15 128 GB Mavi',
    description: "Apple iPhone 15 128 GB Mavi yorumlarını inceleyin...",
    productUrl: 'https://www.trendyol.com/apple/iphone-15-128-gb-mavi-p-762254881',
    price: 49490,
    currency: 'TRY',
    imageUrl:
      'https://cdn.dsmcdn.com/ty1609/prod/QC/20241202/09/d1662cea-116d-3e2c-9a7a-66c6204ea0a3/1_org_zoom.jpg',
    scrapedDate: '2025-10-18T18:21:59.682Z',
  },
  {
    platformName: 'Amazon',
    productName: 'Apple iPhone 15 128 GB Mavi',
    description: "Apple iPhone 15 128 GB Mavi yorumlarını inceleyin...",
    productUrl: 'https://www.amazon.com/dp/B0CHX29R4T',
    price: 49990,
    currency: 'TRY',
    imageUrl:
      'https://cdn.dsmcdn.com/ty1609/prod/QC/20241202/09/d1662cea-116d-3e2c-9a7a-66c6204ea0a3/1_org_zoom.jpg',
    scrapedDate: '2025-10-18T18:21:59.682Z',
  },
  {
    platformName: 'Hepsiburada',
    productName: 'Apple iPhone 15 128 GB Mavi',
    description: "Apple iPhone 15 128 GB Mavi yorumlarını inceleyin...",
    productUrl: 'https://www.hepsiburada.com/apple-iphone-15-128-gb-mavi-pm-HBC00004J9UGX',
    price: 49500,
    currency: 'TRY',
    imageUrl:
      'https://cdn.dsmcdn.com/ty1609/prod/QC/20241202/09/d1662cea-116d-3e2c-9a7a-66c6204ea0a3/1_org_zoom.jpg',
    scrapedDate: '2025-10-18T18:21:59.682Z',
  },
];

export function register(api: AxiosInstance) {
  const mock = new MockAdapter(api, { delayResponse: 600 });

  mock.onPost('/api/authentication/login').reply(() => [
    200,
    {
      accessToken: 'demo-access',
      refreshToken: 'demo-refresh',
      user: { id: '1', email: 'demo@demo.com', firstName: 'Demo', lastName: 'User' },
    },
  ]);

  mock.onPost('/api/authentication').reply(() => [
    200,
    {
      accessToken: 'demo-access',
      refreshToken: 'demo-refresh',
      user: { id: '2', email: 'new@user.com' },
    },
  ]);

  mock.onPost('/api/authentication/refresh').reply(() => [
    200,
    { accessToken: 'demo-access-2', refreshToken: 'demo-refresh-2' },
  ]);

  // 🔹 Yeni eklenen mock: ürün kazıma endpoint'i
  mock.onGet('/api/ProductScraping/scrape').reply((_config) => {
    return [200, products];
  });
}

export default { register };
