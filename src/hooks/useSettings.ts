import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameSettings } from '../types';
import { BOARD_THEMES, STONE_THEMES } from '../utils/themes';
import { STORAGE_KEYS, storageGet, storageSet } from '../xhs/storage';

const STORAGE_KEY = STORAGE_KEYS.settings;

export const DEFAULT_SETTINGS: GameSettings = {
  difficulty: 'Easy',
  userColor: 'black',
  boardSkin: 'wood',
  stoneSkin: 'classic',
  volume: 0.4,
  muted: false,
  bgmEnabled: false,
  showCoordinates: false,
  showWinRate: false,
  haptics: true,
};

const normalizeSettings = (parsed: Partial<GameSettings> | null): GameSettings => {
  if (!parsed || typeof parsed !== 'object') return DEFAULT_SETTINGS;
  const difficulty = parsed.difficulty === 'Medium' || parsed.difficulty === 'Hard' ? parsed.difficulty : 'Easy';
  const userColor = parsed.userColor === 'white' ? 'white' : 'black';
  const boardSkin = parsed.boardSkin && parsed.boardSkin in BOARD_THEMES ? parsed.boardSkin : 'wood';
  const stoneSkin = parsed.stoneSkin && parsed.stoneSkin in STONE_THEMES ? parsed.stoneSkin : 'classic';
  return {
    difficulty,
    userColor,
    boardSkin,
    stoneSkin,
    volume: typeof parsed.volume === 'number' ? Math.min(1, Math.max(0, parsed.volume)) : DEFAULT_SETTINGS.volume,
    muted: Boolean(parsed.muted),
    bgmEnabled: Boolean(parsed.bgmEnabled),
    showCoordinates: Boolean(parsed.showCoordinates),
    showWinRate: Boolean(parsed.showWinRate),
    haptics: parsed.haptics !== false,
  };
};

export const useSettings = () => {
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const hydratedRef = useRef(false);
  const dirtyRef = useRef(false);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const stored = await storageGet<Partial<GameSettings>>(STORAGE_KEY);
      if (cancelled) return;
      if (stored !== null && !dirtyRef.current) setSettings(normalizeSettings(stored));
      hydratedRef.current = true;
      if (dirtyRef.current) void storageSet(STORAGE_KEY, settingsRef.current);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    void storageSet(STORAGE_KEY, settings);
  }, [settings]);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    dirtyRef.current = true;
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  return { settings, updateSettings };
};
