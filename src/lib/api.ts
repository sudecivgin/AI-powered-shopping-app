import axios from 'axios';
import { Platform } from 'react-native';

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
