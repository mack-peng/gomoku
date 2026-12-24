import { CLIENT_MIN, getMiniToolForClient } from './capabilities';
import { emitToast } from './toast';

export const STORAGE_KEYS = {
  settings: 'cute_gomoku_settings',
  profile: 'cute_gomoku_profile',
  onboarded: 'cute_gomoku_onboarded',
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

const SAVE_FAILED_MESSAGE = '保存失败，本局数据仅保存在当前页面';

const getStorageApi = () => getMiniToolForClient(CLIENT_MIN.storage, ['getStorage', 'setStorage', 'removeStorage']);

const parseData = (data: unknown): unknown => {
  if (data === null || data === undefined || data === '') return null;
  if (typeof data !== 'string') return data;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
};

export const storageGet = async <T>(key: StorageKey): Promise<T | null> => {
  const miniTool = await getStorageApi();
  if (!miniTool) return null;
  try {
    const res = await miniTool.getStorage({ key });
    return parseData(res && res.data) as T | null;
  } catch {
    return null;
  }
};

export const storageSet = async (key: StorageKey, value: unknown): Promise<boolean> => {
  const miniTool = await getStorageApi();
  if (!miniTool) {
    emitToast(SAVE_FAILED_MESSAGE);
    return false;
  }
  try {
    const res = await miniTool.setStorage({ key, data: JSON.stringify(value) });
    const ok = Boolean(res) && res.errMsg === 'setStorage:ok';
    if (!ok) emitToast(SAVE_FAILED_MESSAGE);
    return ok;
  } catch {
    emitToast(SAVE_FAILED_MESSAGE);
    return false;
  }
};
