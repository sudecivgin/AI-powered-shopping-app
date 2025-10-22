import type { AxiosInstance, AxiosRequestConfig } from 'axios';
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

const seed: BackendProduct[] = [
  {
    platformName: 'Trendyol',
    productName: 'Apple iPhone 15 128 GB Mavi',
    description: 'Apple iPhone 15 128 GB Mavi yorumlarını inceleyin...',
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
    description: 'Apple iPhone 15 128 GB Mavi yorumlarını inceleyin...',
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
    description: 'Apple iPhone 15 128 GB Mavi yorumlarını inceleyin...',
    productUrl:
      'https://www.hepsiburada.com/apple-iphone-15-128-gb-mavi-pm-HBC00004J9UGX',
    price: 49500,
    currency: 'TRY',
    imageUrl:
      'https://cdn.dsmcdn.com/ty1609/prod/QC/20241202/09/d1662cea-116d-3e2c-9a7a-66c6204ea0a3/1_org_zoom.jpg',
    scrapedDate: '2025-10-18T18:21:59.682Z',
  },
];

const sortAscByPrice = (xs: BackendProduct[]) =>
  [...xs].sort((a, b) => (a.price ?? 0) - (b.price ?? 0));

const filterByUrl = (xs: BackendProduct[], url?: string) => {
  if (!url) return xs;
  const q = url.toLowerCase();
  return xs.filter((p) => p.productUrl.toLowerCase().includes(q));
};

function readBody<T = any>(config: AxiosRequestConfig): T | undefined {
  try {
    if (typeof config.data === 'string') return JSON.parse(config.data) as T;
    return config.data as T;
  } catch {
    return undefined;
  }
}

export function register(api: AxiosInstance) {
  const mock = new MockAdapter(api, { delayResponse: 400 });

  // Auth örnekleri
  mock.onPost('/api/authentication/login').reply(200, {
    accessToken: 'demo-access',
    refreshToken: 'demo-refresh',
    user: { id: '1', email: 'demo@demo.com', firstName: 'Demo', lastName: 'User' },
  });

  mock.onPost('/api/authentication').reply(200, {
    accessToken: 'demo-access',
    refreshToken: 'demo-refresh',
    user: { id: '2', email: 'new@user.com' },
  });

  mock.onPost('/api/authentication/refresh').reply(200, {
    accessToken: 'demo-access-2',
    refreshToken: 'demo-refresh-2',
  });

  // GET /scrape?productUrl=...
  mock.onGet('/api/ProductScraping/scrape').reply((config) => {
    const productUrl = (config.params?.productUrl ?? '') as string;
    console.log('🧪 MOCK GET /scrape productUrl =', productUrl);
    return [200, sortAscByPrice(filterByUrl(seed, productUrl))];
  });

  // POST /scrape  body:{ productUrl }
  mock.onPost('/api/ProductScraping/scrape').reply((config) => {
    const body = readBody<{ productUrl?: string }>(config);
    const productUrl = body?.productUrl ?? '';
    console.log('🧪 MOCK POST /scrape productUrl =', productUrl);
    return [200, sortAscByPrice(filterByUrl(seed, productUrl))];
  });

  // Diğer istekler gerçek backend'e gitsin
  mock.onAny().passThrough();

  console.log('✅ MockAdapter register edildi.');
}

export default { register };
