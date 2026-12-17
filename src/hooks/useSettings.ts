import { useCallback, useEffect, useState } from 'react';
import type { GameSettings } from '../types';
import { BOARD_THEMES, STONE_THEMES } from '../utils/themes';

const STORAGE_KEY = 'cute-gomoku:settings';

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

const loadSettings = (): GameSettings => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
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
  } catch {
    return DEFAULT_SETTINGS;
  }
};

export const useSettings = () => {
  const [settings, setSettings] = useState<GameSettings>(loadSettings);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage failures
    }
  }, [settings]);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  return { settings, updateSettings };
};
