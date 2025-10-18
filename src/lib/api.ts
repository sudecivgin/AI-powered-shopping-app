import axios from 'axios';
import { BASE_URL } from '../services/config';
import { fbGetIdToken } from '../services/firebaseAuth';

const api = axios.create({
  baseURL: BASE_URL,
 timeout: 20000,
});

api.interceptors.request.use(async (cfg) => {
  const token = await fbGetIdToken();
  if (token) {
    cfg.headers = cfg.headers ?? {};
    (cfg.headers as any).Authorization = `Bearer ${token}`;
  }
  return cfg;
});

export default api;
