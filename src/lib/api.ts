import axios from 'axios';
import { Platform } from 'react-native';
import auth from '@react-native-firebase/auth';


const PORT = 5039;

const DEV_BASE =
  Platform.OS === 'android'
    ? `http://10.0.2.2:${PORT}`
    : `http://localhost:${PORT}`;

export const api = axios.create({
  baseURL: __DEV__ ? DEV_BASE : `http://172.16.1.39:${PORT}`,
 timeout:  120000 ,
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
