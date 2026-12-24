export const CAP_AI = false;
export const CAP_REWARD = false;
export const CAP_RANKING = false;
export const CAP_SHARE = true;

export const CLIENT_MIN = {
  storage: 9460,
  windowInfo: 9490,
  comment: 9490,
  vibrate: 9500,
  share: 9530,
  worker: 9530,
  keepScreenOn: 9550,
  saveMedia: 9560,
  postNote: 9420,
  saveImage: 9420,
} as const;

export interface MenuButtonRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface WindowInfo {
  safeArea?: { top?: number };
  menuButtons?: {
    capsule?: MenuButtonRect | null;
    back?: MenuButtonRect | null;
    me?: MenuButtonRect | null;
    share?: MenuButtonRect | null;
  };
}

export interface ScanResultItem {
  index: number;
  errCode: number;
  errMsg: string;
}

export interface MiniTool {
  getLaunchOptions?: () => Promise<unknown>;
  getWindowInfo?: () => Promise<WindowInfo>;
  getStorage?: (opts: { key: string; encrypt?: boolean }) => Promise<{ data?: unknown }>;
  setStorage?: (opts: { key: string; data: string; encrypt?: boolean }) => Promise<{ errMsg?: string }>;
  removeStorage?: (opts: { key: string }) => Promise<unknown>;
  vibrateShort?: (opts: { type: 'heavy' | 'medium' | 'light' }) => Promise<unknown>;
  vibrateLong?: () => Promise<unknown>;
  setKeepScreenOn?: (opts: { keepScreenOn: boolean }) => Promise<unknown>;
  share?: (opts: { type: 'card' | 'image'; image_resource?: string }) => Promise<unknown>;
  postNote?: (opts: unknown) => Promise<unknown>;
  writeTempFile?: (opts: { data: string }) => Promise<{ filePath?: string }>;
  saveMediaToPhotosAlbum?: (opts: {
    items: { type: 'image'; filePath: string }[];
  }) => Promise<{ results?: ScanResultItem[] }>;
  saveImageToPhotosAlbum?: (opts: { filePath: string }) => Promise<unknown>;
  interactionOpenApi?: (opts: unknown) => Promise<unknown>;
}

declare global {
  interface Window {
    xhs?: {
      launchOptions?: { miniToolEnv?: { buildVersion?: number | string } };
      miniTool?: MiniTool;
    };
  }
}

export const getMiniTool = (): MiniTool | null => {
  const xhs = typeof window === 'undefined' ? undefined : window.xhs;
  return xhs && xhs.miniTool ? xhs.miniTool : null;
};

export const readBuildVersion = (launchOptions: unknown): number | null => {
  const env = launchOptions && typeof launchOptions === 'object'
    ? (launchOptions as { miniToolEnv?: { buildVersion?: unknown } }).miniToolEnv
    : undefined;
  const value = env ? env.buildVersion : undefined;
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (!/^[1-9]\d{6,}$/.test(String(value))) return null;
  const version = Number(value);
  return Number.isSafeInteger(version) ? version : null;
};

const readSyncBuildVersion = (): number | null => {
  if (typeof window === 'undefined') return null;
  const xhs = window.xhs;
  return readBuildVersion(xhs && xhs.launchOptions);
};

let cachedBuildVersion: number | null = readSyncBuildVersion();
let versionPromise: Promise<number | null> | null = null;

export const getCachedBuildVersion = (): number | null => {
  if (cachedBuildVersion === null) cachedBuildVersion = readSyncBuildVersion();
  return cachedBuildVersion;
};

export const getClientVersion = (buildVersion: number | null): number | null =>
  buildVersion !== null && buildVersion > 0 ? Math.floor(buildVersion / 1000) : null;

export const getCachedClientVersion = (): number | null => getClientVersion(getCachedBuildVersion());

export const getBuildVersion = (): Promise<number | null> => {
  if (!versionPromise) {
    const syncVersion = getCachedBuildVersion();
    if (syncVersion !== null) {
      versionPromise = Promise.resolve(syncVersion);
    } else {
      versionPromise = (async () => {
        const xhs = typeof window === 'undefined' ? undefined : window.xhs;
        const miniTool = xhs && xhs.miniTool;
        if (!miniTool || typeof miniTool.getLaunchOptions !== 'function') return null;
        try {
          const launchOptions = await miniTool.getLaunchOptions();
          const resolved = readBuildVersion(launchOptions);
          if (resolved !== null) cachedBuildVersion = resolved;
          return resolved;
        } catch {
          return null;
        }
      })();
    }
  }
  return versionPromise;
};

export const isClientAtLeast = async (minimumClientVersion: number): Promise<boolean> => {
  const clientVersion = getClientVersion(await getBuildVersion());
  return clientVersion !== null && clientVersion >= minimumClientVersion;
};

export const getMiniToolForClient = async (
  minimumClientVersion: number,
  methodNames: string[]
): Promise<MiniTool | null> => {
  if (!(await isClientAtLeast(minimumClientVersion))) return null;
  const miniTool = getMiniTool();
  if (!miniTool) return null;
  const api = miniTool as unknown as Record<string, unknown>;
  if (!methodNames.every((name) => typeof api[name] === 'function')) return null;
  return miniTool;
};
