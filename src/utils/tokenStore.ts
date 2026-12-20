import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Web-safe token storage: SecureStore on native, AsyncStorage fallback on web.
export async function saveToken(key: string, value: string) {
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    await AsyncStorage.setItem(key, value);
  }
}

export async function getToken(key: string): Promise<string | null> {
  try {
    const v = await SecureStore.getItemAsync(key);
    if (v) return v;
  } catch {
    // web: fall through
  }
  return AsyncStorage.getItem(key);
}

export async function deleteToken(key: string) {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // ignore
  }
  await AsyncStorage.removeItem(key).catch(() => {});
}
