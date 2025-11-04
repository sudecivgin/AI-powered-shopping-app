import axios from 'axios';
import { Platform } from 'react-native';
import auth from '@react-native-firebase/auth';


const PORT = 7046;

const DEV_BASE =
  Platform.OS === 'android'
    ? `http://10.0.2.2:7046`
    : `http://localhost:${PORT}`;

export const api = axios.create({
  baseURL: __DEV__ ? DEV_BASE : 'http://192.168.1.34:7046',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(async (config) => {
  const user = auth().currentUser;
  if (user) {
    const idToken = await user.getIdToken();
    console.log('🪪 Firebase Token:', idToken.substring(0, 20), '...');
    config.headers.Authorization = `Bearer ${idToken}`;
  } else {
    console.log('🚫 No user logged in — no token sent');
  }
  return config;
});
