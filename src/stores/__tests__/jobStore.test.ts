// src/stores/__tests__/jobStore.test.ts

import { useJobStore } from '../jobStore';

// Her testten önce store'u sıfırla
beforeEach(() => {
  useJobStore.getState().reset();
});

describe('jobStore', () => {
  describe('başlangıç state', () => {
    it('tüm değerler null/idle olmalı', () => {
      const state = useJobStore.getState();
      expect(state.jobId).toBeNull();
      expect(state.status).toBe('idle');
      expect(state.result).toBeNull();
      expect(state.startedAt).toBeNull();
      expect(state.error).toBeNull();
      expect(state.sessionId).toBeNull();
    });
  });

  describe('setJob', () => {
    it('jobId ve status atar, startedAt set edilir', () => {
      const before = Date.now();
      useJobStore.getState().setJob('job-123');
      const state = useJobStore.getState();

      expect(state.jobId).toBe('job-123');
      expect(state.status).toBe('pending'); // default
      expect(state.startedAt).toBeGreaterThanOrEqual(before);
      expect(state.result).toBeNull();
      expect(state.error).toBeNull();
    });

    it('özel status ile çağrılabilir', () => {
      useJobStore.getState().setJob('job-456', 'running' as any);
      expect(useJobStore.getState().status).toBe('running');
    });
  });

  describe('setStatus', () => {
    it('sadece status günceller', () => {
      useJobStore.getState().setJob('job-789');
      useJobStore.getState().setStatus('completed' as any);
      expect(useJobStore.getState().status).toBe('completed');
      expect(useJobStore.getState().jobId).toBe('job-789'); // değişmemeli
    });
  });

  describe('setResult', () => {
    it('result, status ve sessionId güncellenir', () => {
      const mockResult = {
        status: 'completed' as any,
        sessionId: 'ses-abc',
        products: [],
      };

      useJobStore.getState().setResult(mockResult as any);
      const state = useJobStore.getState();

      expect(state.result).toEqual(mockResult);
      expect(state.status).toBe('completed');
      expect(state.sessionId).toBe('ses-abc');
      expect(state.error).toBeNull();
    });

    it('sessionId yoksa null kalır', () => {
      const mockResult = { status: 'completed' as any };
      useJobStore.getState().setResult(mockResult as any);
      expect(useJobStore.getState().sessionId).toBeNull();
    });
  });

  describe('setError', () => {
    it('error mesajı ve failed status set edilir', () => {
      useJobStore.getState().setError('Bir hata oluştu');
      const state = useJobStore.getState();
      expect(state.error).toBe('Bir hata oluştu');
      expect(state.status).toBe('failed');
    });
  });

  describe('setSessionId', () => {
    it('sessionId güncellenir', () => {
      useJobStore.getState().setSessionId('ses-xyz');
      expect(useJobStore.getState().sessionId).toBe('ses-xyz');
    });

    it('null atanabilir', () => {
      useJobStore.getState().setSessionId('ses-xyz');
      useJobStore.getState().setSessionId(null);
      expect(useJobStore.getState().sessionId).toBeNull();
    });
  });

  describe('reset', () => {
    it('tüm state başlangıç değerine döner', () => {
      useJobStore.getState().setJob('job-999');
      useJobStore.getState().setError('hata');
      useJobStore.getState().setSessionId('ses-1');
      useJobStore.getState().reset();

      const state = useJobStore.getState();
      expect(state.jobId).toBeNull();
      expect(state.status).toBe('idle');
      expect(state.result).toBeNull();
      expect(state.error).toBeNull();
      expect(state.sessionId).toBeNull();
      expect(state.startedAt).toBeNull();
    });
  });
});