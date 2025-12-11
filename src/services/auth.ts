import { api } from '../lib/api';
import auth from '@react-native-firebase/auth';

export type User = {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
   avatarUrl?: string;
};

export async function login(payload: { email: string; password: string }) {
  await auth().signInWithEmailAndPassword(payload.email, payload.password);

  const me = await api.get<User>('/api/users/me');
  return me.data;
}

export async function register(payload: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phoneNumber?: string;
}) {
  const cred = await auth().createUserWithEmailAndPassword(payload.email, payload.password);
  await api.post('/api/users/upsert', {
    firebaseUid: cred.user.uid,
    firstName: payload.firstName,
    lastName: payload.lastName,
    email: payload.email,
    phoneNumber: payload.phoneNumber,
  });
  const me = await api.get<User>('/api/users/me');
  return me.data;
}

export async function refreshTokens() {
  const token = await auth().currentUser?.getIdToken(true);
  return { accessToken: token ?? '', refreshToken: '' };
}