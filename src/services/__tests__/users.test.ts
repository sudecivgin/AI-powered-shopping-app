// src/services/__tests__/users.test.ts

jest.mock('../../lib/api', () => ({
  api: { get: jest.fn() },
}));

import { api } from '../../lib/api';
import { getUsers } from '../users';

const mockGet = api.get as jest.Mock;

beforeEach(() => jest.clearAllMocks());

describe('getUsers', () => {
  it('kullanıcı listesini döner', async () => {
    const fakeUsers = [{ id: '1', email: 'a@a.com' }, { id: '2', email: 'b@b.com' }];
    mockGet.mockResolvedValueOnce({ data: fakeUsers });

    const result = await getUsers();
    expect(result).toEqual(fakeUsers);
    expect(mockGet).toHaveBeenCalledWith('/api/Users');
  });

  it('boş array döner', async () => {
    mockGet.mockResolvedValueOnce({ data: [] });
    const result = await getUsers();
    expect(result).toEqual([]);
  });
});