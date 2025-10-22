import { api } from '../lib/api';

export async function getUsers() {
  const res = await api.get('/api/Users');
  return res.data as any[];
}