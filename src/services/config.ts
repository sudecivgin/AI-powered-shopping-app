import Config from 'react-native-config';

export const BASE_URL =
  Config.BASE_URL?.trim().replace(/\/+$/, '') || 'http://10.0.2.2:5147';