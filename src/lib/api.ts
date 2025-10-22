import axios from 'axios';
import { Platform } from 'react-native';

const PORT = 5147; 

const DEV_BASE =
  Platform.OS === 'android'
    ? `http://10.0.2.2:${PORT}`  
    : `http://localhost:${PORT}`; 

export const api = axios.create({
  baseURL: __DEV__ ? DEV_BASE : 'http://192.168.1.34:5147', 
  timeout: 15000,
    headers: { 'Content-Type': 'application/json' },
});
