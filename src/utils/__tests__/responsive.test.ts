// src/utils/__tests__/responsive.test.ts

jest.mock('react-native', () => ({
  Dimensions: {
    get: jest.fn().mockReturnValue({ width: 375, height: 812 }),
  },
  PixelRatio: {
    roundToNearestPixel: jest.fn((v: number) => Math.round(v)),
  },
}));

import { scaleWidth, scaleHeight, scaleFontSize } from '../responsive';

describe('responsive utils', () => {
  // Referans cihaz 375x812 → scale = 1.0

  describe('scaleWidth', () => {
    it('referans genişlikte aynı değeri döner', () => {
      expect(scaleWidth(100)).toBe(100);
    });

    it('0 için 0 döner', () => {
      expect(scaleWidth(0)).toBe(0);
    });

    it('ondalıklı size ile çalışır', () => {
      expect(scaleWidth(37.5)).toBeCloseTo(37.5);
    });
  });

  describe('scaleHeight', () => {
    it('referans yükseklikte aynı değeri döner', () => {
      expect(scaleHeight(100)).toBe(100);
    });

    it('0 için 0 döner', () => {
      expect(scaleHeight(0)).toBe(0);
    });
  });

  describe('scaleFontSize', () => {
    it('referans ekranda aynı font boyutunu döner', () => {
      expect(scaleFontSize(16)).toBe(16);
    });

    it('number tipinde değer döner', () => {
      expect(typeof scaleFontSize(14)).toBe('number');
    });

    it('0 için 0 döner', () => {
      expect(scaleFontSize(0)).toBe(0);
    });
  });
});