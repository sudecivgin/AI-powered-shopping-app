import AsyncStorage from '@react-native-async-storage/async-storage';

const ACCESS = 'access_token';
const REFRESH = 'refresh_token';

export async function saveTokens(access: string, refresh: string) {
  await AsyncStorage.multiSet([[ACCESS, access], [REFRESH, refresh]]);
}
export async function getAccessToken() {
  return (await AsyncStorage.getItem(ACCESS)) ?? '';
}
export async function getRefreshToken() {
  return (await AsyncStorage.getItem(REFRESH)) ?? '';
}
export async function clearTokens() {
  await AsyncStorage.multiRemove([ACCESS, REFRESH]);
}
