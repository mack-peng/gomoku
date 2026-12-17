export type Player = 'black' | 'white';

export interface Point {
  x: number;
  y: number;
}

export interface Stone {
  color: Player;
  id: string;
  x: number;
  y: number;
}

export type BoardState = (Stone | null)[][];

export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type GameMode = 'PvP' | 'PvAI';
export type BoardThemeId = 'wood' | 'realistic_wood';
export type StoneThemeId = 'classic' | 'skeuomorphic';

export interface GameSettings {
  difficulty: Difficulty;
  userColor: Player;
  boardSkin: BoardThemeId;
  stoneSkin: StoneThemeId;
  volume: number;
  muted: boolean;
  bgmEnabled: boolean;
  showCoordinates: boolean;
  showWinRate: boolean;
  haptics: boolean;
}

export interface HistoryItem {
  board: BoardState;
  currentPlayer: Player;
  lastMove: Point | null;
}

export type GameOverReason = 'five' | 'draw' | null;

export interface GameResult {
  winner: Player | null;
  line: Point[] | null;
  reason: GameOverReason;
  moves: number;
  seconds: number;
}

export interface GameSummary {
  mode: GameMode;
  difficulty: Difficulty;
  userColor: Player;
  winner: Player | null;
  reason: 'five' | 'draw';
  moves: number;
  seconds: number;
  date: string;
}

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  glyph: string;
}

export interface ProfileData {
  games: number;
  wins: number;
  losses: number;
  currentStreak: number;
  bestStreak: number;
  unlocked: string[];
  lastReport: string | null;
}
