// src/services/__tests__/firebaseAuth.test.ts

const mockGetIdToken = jest.fn().mockResolvedValue('token-abc');
const mockSignIn = jest.fn();
const mockCreateUser = jest.fn();
const mockSendPasswordReset = jest.fn();

jest.mock('@react-native-firebase/auth', () => () => ({
  signInWithEmailAndPassword: mockSignIn,
  createUserWithEmailAndPassword: mockCreateUser,
  sendPasswordResetEmail: mockSendPasswordReset,
  currentUser: { getIdToken: mockGetIdToken },
}));

import { fbLogin, fbRegister, fbForgotPassword, fbGetIdToken } from '../firebaseAuth';

beforeEach(() => jest.clearAllMocks());

describe('fbLogin', () => {
  it('başarılı girişte user ve idToken döner', async () => {
    const fakeUser = { uid: 'u1', email: 'a@a.com', getIdToken: mockGetIdToken };
    mockSignIn.mockResolvedValueOnce({ user: fakeUser });

    const result = await fbLogin({ email: 'a@a.com', password: '123' });

    expect(result.user).toEqual(fakeUser);
    expect(result.idToken).toBe('token-abc');
    expect(mockSignIn).toHaveBeenCalledWith('a@a.com', '123');
  });

  it('yanlış şifrede hata fırlatır', async () => {
    mockSignIn.mockRejectedValueOnce(new Error('auth/wrong-password'));
    await expect(fbLogin({ email: 'a@a.com', password: 'yanlış' })).rejects.toThrow();
  });
});

describe('fbRegister', () => {
  it('yeni kullanıcı oluşturur ve idToken döner', async () => {
    const fakeUser = { uid: 'u2', email: 'b@b.com', getIdToken: mockGetIdToken };
    mockCreateUser.mockResolvedValueOnce({ user: fakeUser });

    const result = await fbRegister({ email: 'b@b.com', password: 'pass' });

    expect(result.user.uid).toBe('u2');
    expect(result.idToken).toBe('token-abc');
  });
});

describe('fbForgotPassword', () => {
  it('şifre sıfırlama emaili gönderir', async () => {
    mockSendPasswordReset.mockResolvedValueOnce(undefined);
    await expect(fbForgotPassword('a@a.com')).resolves.not.toThrow();
    expect(mockSendPasswordReset).toHaveBeenCalledWith('a@a.com');
  });
});

describe('fbGetIdToken', () => {
  it('currentUser varsa token döner', async () => {
    const token = await fbGetIdToken();
    expect(token).toBe('token-abc');
  });
});