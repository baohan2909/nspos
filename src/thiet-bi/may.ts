// Danh tính của máy: một mã + một khóa bí mật sinh lần đầu, cất trong kho bảo mật của hệ điều hành
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as MayNay from 'expo-device';
import { getRandomBytes, randomUUID } from 'expo-crypto';
export interface May { id: string; khoa: string; ten: string; nen: string }
let nho: May | null = null;
export async function layMay(): Promise<May> {
  if (nho) return nho;
  let id = await SecureStore.getItemAsync('nspos.may.id'); let khoa = await SecureStore.getItemAsync('nspos.may.khoa');
  if (!id || !khoa) {
    id = randomUUID(); khoa = Array.from(getRandomBytes(32), (b) => b.toString(16).padStart(2, '0')).join('');
    const tuy = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
    await SecureStore.setItemAsync('nspos.may.id', id, tuy); await SecureStore.setItemAsync('nspos.may.khoa', khoa, tuy);
  }
  nho = { id, khoa, ten: MayNay.deviceName || MayNay.modelName || 'Điện thoại', nen: Platform.OS };
  return nho;
}
