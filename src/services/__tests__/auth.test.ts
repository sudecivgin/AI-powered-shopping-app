// src/services/__tests__/auth.test.ts

const mockSignIn = jest.fn();
const mockCreateUser = jest.fn();
const mockGetIdToken = jest.fn().mockResolvedValue('token-123');

jest.mock('@react-native-firebase/auth', () => () => ({
  signInWithEmailAndPassword: mockSignIn,
  createUserWithEmailAndPassword: mockCreateUser,
  currentUser: { getIdToken: mockGetIdToken },
}));

jest.mock('../../lib/api', () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

import { api } from '../../lib/api';
import { login, register, refreshTokens } from '../auth';

const mockGet = api.get as jest.Mock;
const mockPost = api.post as jest.Mock;

beforeEach(() => jest.clearAllMocks());

describe('login', () => {
  it('firebase ile giriş yapıp kullanıcı bilgisi döner', async () => {
    mockSignIn.mockResolvedValueOnce({});
    mockGet.mockResolvedValueOnce({ data: { id: '1', email: 'test@test.com' } });

    const result = await login({ email: 'test@test.com', password: '123456' });

    expect(result).toEqual({ id: '1', email: 'test@test.com' });
    expect(mockSignIn).toHaveBeenCalledWith('test@test.com', '123456');
    expect(mockGet).toHaveBeenCalledWith('/api/users/me');
  });

  it('firebase hatası fırlatırsa propagate eder', async () => {
    mockSignIn.mockRejectedValueOnce(new Error('wrong-password'));
    await expect(login({ email: 'x@x.com', password: 'yanlış' })).rejects.toThrow('wrong-password');
  });
});

describe('register', () => {
  it('kullanıcı oluşturur, upsert çağırır ve me döner', async () => {
    mockCreateUser.mockResolvedValueOnce({ user: { uid: 'uid-123' } });
    mockPost.mockResolvedValueOnce({});
    mockGet.mockResolvedValueOnce({ data: { id: 'uid-123', email: 'new@test.com' } });

    const result = await register({
      firstName: 'Ali',
      lastName: 'Veli',
      email: 'new@test.com',
      password: 'pass123',
    });

    expect(result.email).toBe('new@test.com');
    expect(mockPost).toHaveBeenCalledWith('/api/users/upsert', expect.objectContaining({
      firebaseUid: 'uid-123',
      firstName: 'Ali',
    }));
  });
});

describe('refreshTokens', () => {
  it('currentUser varsa token döner', async () => {
    const result = await refreshTokens();
    expect(result.accessToken).toBe('token-123');
  });
});