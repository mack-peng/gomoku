import {
  CLIENT_MIN,
  getBuildVersion,
  getCachedClientVersion,
  getClientVersion,
  getMiniTool,
  getMiniToolForClient,
  isClientAtLeast,
  type MenuButtonRect,
  type ScanResultItem,
  type WindowInfo,
} from './capabilities';

const DEFAULT_CONTENT_TOP = 104;

const isRect = (rect: MenuButtonRect | null | undefined): rect is MenuButtonRect =>
  Boolean(rect) && typeof rect!.width === 'number' && rect!.width > 0 && typeof rect!.height === 'number' && rect!.height > 0;

const rectBottom = (rect: MenuButtonRect): number => {
  if (typeof rect.bottom === 'number') return rect.bottom;
  return (typeof rect.top === 'number' ? rect.top : 0) + rect.height;
};

const readContentTop = async (): Promise<number> => {
  const miniTool = getMiniTool();
  if (!miniTool || typeof miniTool.getWindowInfo !== 'function') return DEFAULT_CONTENT_TOP;
  if (!(await isClientAtLeast(CLIENT_MIN.windowInfo))) return DEFAULT_CONTENT_TOP;
  let info: WindowInfo | null = null;
  try {
    info = await miniTool.getWindowInfo();
  } catch {
    return DEFAULT_CONTENT_TOP;
  }
  if (!info) return DEFAULT_CONTENT_TOP;
  const safeTop = info.safeArea && typeof info.safeArea.top === 'number' ? info.safeArea.top : 0;
  const buttons = info.menuButtons || {};
  const rects = [buttons.capsule, buttons.back, buttons.me, buttons.share].filter(isRect);
  if (rects.length > 0) {
    const bottom = Math.max(...rects.map(rectBottom));
    return Math.max(safeTop, bottom) + 8;
  }
  return Math.max(safeTop + 44, DEFAULT_CONTENT_TOP);
};

export const initSafeArea = async (): Promise<void> => {
  const top = await readContentTop();
  document.documentElement.style.setProperty('--content-top', `${top}px`);
};

let lastHapticAt = 0;

export const hapticShort = async (type: 'light' | 'medium' | 'heavy' = 'light'): Promise<void> => {
  const now = Date.now();
  if (now - lastHapticAt < 100) return;
  lastHapticAt = now;
  const clientVersion = getCachedClientVersion();
  const miniTool = getMiniTool();
  if (clientVersion === null || clientVersion < CLIENT_MIN.vibrate) return;
  if (!miniTool || typeof miniTool.vibrateShort !== 'function') return;
  try {
    await miniTool.vibrateShort({ type });
  } catch {
    // haptics are best effort
  }
};

let keepScreenOnState: boolean | null = null;

export const setScreenAwake = async (shouldKeep: boolean): Promise<void> => {
  if (keepScreenOnState === shouldKeep) return;
  const miniTool = getMiniTool();
  if (!miniTool || typeof miniTool.setKeepScreenOn !== 'function') {
    keepScreenOnState = shouldKeep;
    return;
  }
  const clientVersion = getCachedClientVersion() ?? getClientVersion(await getBuildVersion());
  if (clientVersion === null || clientVersion < CLIENT_MIN.keepScreenOn) {
    keepScreenOnState = shouldKeep;
    return;
  }
  keepScreenOnState = shouldKeep;
  try {
    await miniTool.setKeepScreenOn({ keepScreenOn: shouldKeep });
  } catch {
    // screen wake lock is best effort
  }
};

export interface ActionResult {
  ok: boolean;
  message: string;
}

export interface ShareMeta {
  title: string;
  content: string;
}

const errCodeOf = (error: unknown): number | null => {
  if (error && typeof error === 'object' && 'errCode' in error) {
    const code = (error as { errCode?: unknown }).errCode;
    if (typeof code === 'number') return code;
  }
  return null;
};

export const postResultNote = (dataUrl: string, meta: ShareMeta): Promise<ActionResult> => {
  const miniTool = getMiniTool();
  if (!miniTool || typeof miniTool.postNote !== 'function') {
    return Promise.resolve({ ok: false, message: '当前版本不支持发笔记，请先保存图片分享' });
  }
  const title = meta.title.slice(0, 20);
  const content = meta.content.slice(0, 1000);
  try {
    const request = miniTool.postNote({
      title,
      content,
      pageType: 'photo_publish',
      mediaInfo: { image_resources: [{ url: dataUrl }] },
    });
    return Promise.resolve(request).then(
      () => ({ ok: true, message: '已打开笔记发布页' }),
      () => ({ ok: false, message: '无法唤起发布页，请稍后重试' })
    );
  } catch {
    return Promise.resolve({ ok: false, message: '无法唤起发布页，请稍后重试' });
  }
};

export const saveResultCard = (dataUrl: string): Promise<ActionResult> => {
  const clientVersion = getCachedClientVersion();
  const miniTool = getMiniTool();
  if (clientVersion !== null && clientVersion >= CLIENT_MIN.saveMedia && miniTool && typeof miniTool.saveMediaToPhotosAlbum === 'function') {
    try {
      const request = miniTool.saveMediaToPhotosAlbum({ items: [{ type: 'image', filePath: dataUrl }] });
      return Promise.resolve(request).then(
        (res) => {
          const items: ScanResultItem[] = res && Array.isArray(res.results) ? res.results : [];
          if (items.length === 0) return { ok: false, message: '保存未确认，请重试' };
          const failed = items.find((item) => item.errCode !== 0);
          if (!failed) return { ok: true, message: '已保存到相册' };
          if (failed.errCode === 10002) return { ok: false, message: '当前设备不支持该图片格式' };
          return { ok: false, message: '图片保存失败，请重试' };
        },
        (error) => {
          const code = errCodeOf(error);
          if (code === 20001) return { ok: false, message: '未获得相册权限，无法保存' };
          if (code === 10001) return { ok: false, message: '图片保存失败，请重试' };
          return { ok: false, message: '保存失败，请稍后重试' };
        }
      );
    } catch {
      return Promise.resolve({ ok: false, message: '保存失败，请稍后重试' });
    }
  }
  if (clientVersion !== null && clientVersion >= CLIENT_MIN.saveImage && miniTool && typeof miniTool.saveImageToPhotosAlbum === 'function') {
    try {
      const request = miniTool.saveImageToPhotosAlbum({ filePath: dataUrl });
      return Promise.resolve(request).then(
        () => ({ ok: true, message: '已保存到相册' }),
        (error) => {
          const code = errCodeOf(error);
          if (code === 20001) return { ok: false, message: '未获得相册权限，无法保存' };
          if (code === 10002) return { ok: false, message: '当前版本不支持保存相册' };
          return { ok: false, message: '保存失败，请稍后重试' };
        }
      );
    } catch {
      return Promise.resolve({ ok: false, message: '保存失败，请稍后重试' });
    }
  }
  return Promise.resolve({ ok: false, message: '当前版本不支持保存相册' });
};

export const commentResultCard = async (dataUrl: string, content: string): Promise<ActionResult> => {
  const clientVersion = getCachedClientVersion();
  const miniTool = getMiniTool();
  if (
    clientVersion === null ||
    clientVersion < CLIENT_MIN.comment ||
    !miniTool ||
    typeof miniTool.interactionOpenApi !== 'function' ||
    typeof miniTool.writeTempFile !== 'function'
  ) {
    return { ok: false, message: '当前版本不支持评论晒图' };
  }
  try {
    const wrote = await miniTool.writeTempFile({ data: dataUrl });
    const filePath = wrote && typeof wrote.filePath === 'string' ? wrote.filePath : '';
    if (!filePath) return { ok: false, message: '图片准备失败，请重试' };
    await miniTool.interactionOpenApi({
      payload: {
        action: 'post_comment',
        content: content.slice(0, 1000),
        media_bean: [{ media_type: 'image', cover_image_url: filePath }],
        miniToolSnapshotInfo: JSON.stringify({ page: 'result' }),
      },
      saveToAlbum: true,
    });
    return { ok: true, message: '已打开评论区' };
  } catch {
    return { ok: false, message: '无法打开评论区，可先保存图片' };
  }
};

const shareFallback = (dataUrl: string, meta: ShareMeta): Promise<ActionResult> =>
  postResultNote(dataUrl, meta).then((fallback) => {
    if (fallback.ok) return fallback;
    return saveResultCard(dataUrl).then((saved) =>
      saved.ok ? { ok: true, message: '已改为保存图片到相册' } : { ok: false, message: saved.message || '分享未完成，请稍后重试' }
    );
  });

export const shareResultCard = (dataUrl: string, meta: ShareMeta): Promise<ActionResult> => {
  const clientVersion = getCachedClientVersion();
  const miniTool = getMiniTool();
  if (clientVersion === null || clientVersion < CLIENT_MIN.share || !miniTool || typeof miniTool.share !== 'function') {
    return shareFallback(dataUrl, meta);
  }
  let request: Promise<unknown>;
  try {
    request = miniTool.share({ type: 'image', image_resource: dataUrl });
  } catch (error) {
    if (errCodeOf(error) === 15503) return Promise.resolve({ ok: false, message: '今日分享次数已达上限，可保存图片分享' });
    return shareFallback(dataUrl, meta);
  }
  return Promise.resolve(request).then(
    () => ({ ok: true, message: '分享面板已打开' }),
    (error) => {
      if (errCodeOf(error) === 15503) return { ok: false, message: '今日分享次数已达上限，可保存图片分享' };
      return shareFallback(dataUrl, meta);
    }
  );
};
