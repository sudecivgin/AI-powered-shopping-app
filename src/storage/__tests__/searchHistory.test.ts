import { api } from '../../lib/api';
import * as sh from '../searchHistory';
import axios from 'axios';

jest.mock('../../lib/api', () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
    defaults: { baseURL: 'https://api.example.com' },
  },
}));

jest.mock('axios', () => ({
  ...jest.requireActual('axios'),
  isAxiosError: jest.fn((e) => e?.isAxiosError === true),
}));

const mockGet = api.get as jest.Mock;
const mockPost = api.post as jest.Mock;

describe('Search History Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  describe('normalizeInput', () => {
    it('trim yapar ve geçersiz URL durumunda string döner', () => {
      expect(sh.normalizeInput('  not-a-url  ')).toBe('not-a-url');
    });

    it('URL temizleme ve protokol dönüşümü (http -> https)', () => {
      const input = 'http://example.com/path/?query=1#hash';
      const result = sh.normalizeInput(input);
      expect(result).toBe('https://example.com/path');
      expect(result).not.toContain('?');
      expect(result).not.toContain('#');
    });

    it('Sondaki slash (/) karakterini siler', () => {
      expect(sh.normalizeInput('https://google.com/')).toBe('https://google.com');
    });

    it('URL parse hatasında orijinali döner', () => {
      expect(sh.normalizeInput(':::not-valid:::')).toBe(':::not-valid:::');
    });
  });


  describe('internal helpers', () => {
    const anySh = sh as any;

    it('safe: string ise direkt döner, obje ise stringify yapar', () => {
      expect(anySh.safe('hello')).toBe('hello');
      expect(anySh.safe({ key: 'val' })).toBe('{"key":"val"}');
    });

    it('safe: dairesel referans (circular) hatasında fallback çalışır', () => {
      const circ: any = {};
      circ.self = circ;
      expect(anySh.safe(circ)).toBe('[object Object]');
    });

    it('fullUrlFromApi: baseURL ve path birleştirme varyasyonları', () => {
      api.defaults.baseURL = 'https://api.com/';
      expect(anySh.fullUrlFromApi('test')).toBe('https://api.com/test');
      
      api.defaults.baseURL = 'https://api.com'; // slash yok
      expect(anySh.fullUrlFromApi('/test')).toBe('https://api.com/test');
    });

    it('fullUrlFromError: hata objesinden tam URL üretir', () => {
      const mockErr = {
        config: { baseURL: 'https://base.com', url: '/endpoint' }
      };
      expect(anySh.fullUrlFromError(mockErr)).toBe('https://base.com/endpoint');

      const mockErrAbsolute = {
        config: { url: 'https://absolute.com/path' }
      };
      expect(anySh.fullUrlFromError(mockErrAbsolute)).toBe('https://absolute.com/path');
    });
  });

  describe('getHistory', () => {
    it('başarılı senaryo: array döner', async () => {
      const mockData = [{ id: '1', value: 'test', ts: 123 }];
      mockGet.mockResolvedValueOnce({ data: mockData });
      
      const result = await sh.getHistory();
      expect(result).toEqual(mockData);
      expect(console.log).toHaveBeenCalledWith(expect.stringContaining('⏩ GET'), expect.any(String));
    });

    it('array gelmezse boş liste döner ve warn basar', async () => {
      mockGet.mockResolvedValueOnce({ data: { message: 'not-array' } });
      const result = await sh.getHistory();
      expect(result).toEqual([]);
      expect(console.warn).toHaveBeenCalled();
    });

    it('Axios hatası durumunda log basar ve [] döner', async () => {
      const axiosErr = {
        isAxiosError: true,
        response: { status: 500, data: 'Server Error' },
        config: { url: '/recent' }
      };
      mockGet.mockRejectedValueOnce(axiosErr);

      const result = await sh.getHistory();
      expect(result).toEqual([]);
      expect(console.error).toHaveBeenCalled();
    });

    it('Bilinmeyen hata durumunda log basar ve [] döner', async () => {
      mockGet.mockRejectedValueOnce(new Error('Unknown'));
      const result = await sh.getHistory();
      expect(result).toEqual([]);
    });
  });


  describe('addToHistory', () => {
    it('input boşsa işlem yapmaz', async () => {
      await sh.addToHistory('   ');
      expect(mockPost).not.toHaveBeenCalled();
    });

    it('geçerli input ile post isteği atar', async () => {
      mockPost.mockResolvedValueOnce({ data: 'ok' });
      await sh.addToHistory('my search');
      
      expect(mockPost).toHaveBeenCalledWith(
        '/api/SearchHistory/add', 
        expect.objectContaining({ value: 'my search' })
      );
    });

    it('Axios hatasında (response yokken) hata fırlatmaz', async () => {
      const axiosErr = {
        isAxiosError: true,
        message: 'Network Error',
        config: { url: '/add' }
      };
      mockPost.mockRejectedValueOnce(axiosErr);
      await expect(sh.addToHistory('test')).resolves.not.toThrow();
    });

    it('Genel hata durumunda error logu basar', async () => {
      mockPost.mockRejectedValueOnce(new Error('Normal Error'));
      await sh.addToHistory('test');
      expect(console.error).toHaveBeenCalledWith(expect.stringContaining('unknown'), expect.any(Error));
    });
  });


  it('IIFE: baseURL /api ile bitiyorsa uyarı vermelidir', () => {
    jest.isolateModules(() => {
      const localApi = require('../../lib/api').api;
      localApi.defaults.baseURL = 'https://mysite.com/api';
      
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation();
      require('../searchHistory');
      
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('Çifte \'/api\' olmasın'));
      warnSpy.mockRestore();
    });
  });
});