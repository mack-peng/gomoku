import { useCallback, useRef, useState } from 'react';
import type { AchievementDef, GameMode, Difficulty, Player, ProfileData } from '../types';

const STORAGE_KEY = 'cute-gomoku:profile';

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first-game', name: '初出茅庐', description: '完成第一局', glyph: '★' },
  { id: 'first-win', name: '首尝胜果', description: '首次获胜', glyph: '♥' },
  { id: 'tengen', name: '天元开局', description: '首手落在中心', glyph: '◎' },
  { id: 'fast-win', name: '速战速决', description: '30 手内获胜', glyph: '⚡' },
  { id: 'streak-3', name: '三连胜', description: '连续获胜 3 局', glyph: '♛' },
  { id: 'hard-win', name: '防守大师', description: '战胜困难 AI', glyph: '♞' },
];

const EMPTY_PROFILE: ProfileData = {
  games: 0,
  wins: 0,
  losses: 0,
  currentStreak: 0,
  bestStreak: 0,
  unlocked: [],
  lastReport: null,
};

const loadProfile = (): ProfileData => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_PROFILE;
    const parsed = JSON.parse(raw) as Partial<ProfileData>;
    return {
      games: Number(parsed.games) || 0,
      wins: Number(parsed.wins) || 0,
      losses: Number(parsed.losses) || 0,
      currentStreak: Number(parsed.currentStreak) || 0,
      bestStreak: Number(parsed.bestStreak) || 0,
      unlocked: Array.isArray(parsed.unlocked) ? parsed.unlocked.filter((x) => typeof x === 'string') : [],
      lastReport: typeof parsed.lastReport === 'string' ? parsed.lastReport : null,
    };
  } catch {
    return EMPTY_PROFILE;
  }
};

const saveProfile = (profile: ProfileData) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage failures
  }
};

export interface RecordGameInput {
  mode: GameMode;
  difficulty: Difficulty;
  userColor: Player;
  winner: Player | null;
  reason: 'five' | 'draw';
  moves: number;
  seconds: number;
  firstMoveCenter: boolean;
}

const formatDuration = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export const buildReportText = (input: RecordGameInput): string => {
  const modeText = input.mode === 'PvP' ? '本地双人' : `AI 对战（${input.difficulty}）`;
  const resultText = input.winner === null ? '平局' : input.winner === 'black' ? '黑方胜' : '白方胜';
  return `CuteGomoku · ${modeText} · ${resultText} · ${input.moves} 手 · 用时 ${formatDuration(input.seconds)}`;
};

export const useLocalProfile = () => {
  const [profile, setProfile] = useState<ProfileData>(loadProfile);
  const [unlockedQueue, setUnlockedQueue] = useState<AchievementDef[]>([]);
  const profileRef = useRef(profile);
  profileRef.current = profile;

  const recordGame = useCallback((input: RecordGameInput) => {
    const prev = profileRef.current;
    const isPvP = input.mode === 'PvP';
    const userWon = isPvP ? input.winner !== null : input.winner === input.userColor;
    const userLost = isPvP ? false : input.winner !== null && input.winner !== input.userColor;
    const next: ProfileData = {
      ...prev,
      games: prev.games + 1,
      wins: prev.wins + (isPvP ? (input.winner ? 1 : 0) : userWon ? 1 : 0),
      losses: prev.losses + (userLost ? 1 : 0),
      currentStreak: userWon ? prev.currentStreak + 1 : 0,
      bestStreak: Math.max(prev.bestStreak, userWon ? prev.currentStreak + 1 : prev.bestStreak),
      lastReport: buildReportText(input),
    };

    const newlyUnlocked: AchievementDef[] = [];
    const unlock = (id: string) => {
      if (!next.unlocked.includes(id)) {
        next.unlocked = [...next.unlocked, id];
        const def = ACHIEVEMENTS.find((a) => a.id === id);
        if (def) newlyUnlocked.push(def);
      }
    };

    if (next.games >= 1) unlock('first-game');
    if (userWon) unlock('first-win');
    if (input.firstMoveCenter) unlock('tengen');
    if (userWon && input.moves <= 30) unlock('fast-win');
    if (next.currentStreak >= 3) unlock('streak-3');
    if (userWon && !isPvP && input.difficulty === 'Hard') unlock('hard-win');

    saveProfile(next);
    profileRef.current = next;
    setProfile(next);
    if (newlyUnlocked.length > 0) setUnlockedQueue((q) => [...q, ...newlyUnlocked]);
  }, []);

  const shiftToast = useCallback(() => {
    setUnlockedQueue((q) => q.slice(1));
  }, []);

  return { profile, recordGame, unlockedToast: unlockedQueue[0] ?? null, shiftToast, achievements: ACHIEVEMENTS };
};

export const formatSeconds = formatDuration;
