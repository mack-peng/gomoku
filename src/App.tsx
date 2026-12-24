import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameBoard } from './components/GameBoard';
import { StartScreen } from './components/StartScreen';
import { SettingsModal } from './components/SettingsModal';
import { ProfileModal } from './components/ProfileModal';
import { ResultScreen } from './components/ResultScreen';
import { PauseModal } from './components/PauseModal';
import { DifficultyPicker } from './components/DifficultyPicker';
import { OnboardingOverlay } from './components/OnboardingOverlay';
import { AchievementToast } from './components/AchievementToast';
import { useSettings } from './hooks/useSettings';
import { useLocalProfile } from './hooks/useLocalProfile';
import { useAudio } from './hooks/useAudio';
import { BOARD_SIZE, calculateGomokuWinRate, createBoard, findWinningLine, getAIMove } from './core/gomokuLogic';
import type { Difficulty, GameMode, GameResult, HistoryItem, Player, Point } from './types';
import { pressHandlers } from './utils/press';
import { CLIENT_MIN, getBuildVersion, isClientAtLeast } from './xhs/capabilities';
import { hapticShort, initSafeArea, setScreenAwake } from './xhs/platform';
import { STORAGE_KEYS, storageGet, storageSet } from './xhs/storage';
import { TOAST_EVENT } from './xhs/toast';

const WORKER_URL = './assets/worker/gomoku-worker.js';
const DIFF_LABEL: Record<string, string> = { Easy: '轻松', Medium: '认真', Hard: '困难' };

const opposite = (p: Player): Player => (p === 'black' ? 'white' : 'black');

interface WorkerMessage {
  type: 'result' | 'error';
  requestId: number;
  move?: Point;
  message?: string;
}

const App = () => {
  const { settings, updateSettings } = useSettings();
  const { profile, recordGame, unlockedToast, shiftToast, achievements } = useLocalProfile();
  const { playSfx } = useAudio(settings.volume, settings.muted, settings.bgmEnabled);

  const [screen, setScreen] = useState<'home' | 'game'>('home');
  const [mode, setMode] = useState<GameMode>('PvP');
  const [board, setBoard] = useState(() => createBoard());
  const [currentPlayer, setCurrentPlayer] = useState<Player>('black');
  const [lastMove, setLastMove] = useState<Point | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [result, setResult] = useState<GameResult | null>(null);
  const [showEnd, setShowEnd] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState<boolean | null>(null);
  const [showDifficulty, setShowDifficulty] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const workerAllowedRef = useRef(false);
  const thinkingRef = useRef(false);
  const requestIdRef = useRef(0);
  const pausedAtRef = useRef(0);
  const boardRef = useRef(board);
  const historyRef = useRef(history);
  const currentPlayerRef = useRef(currentPlayer);
  const resultRef = useRef(result);
  const modeRef = useRef(mode);
  const settingsRef = useRef(settings);
  const startTsRef = useRef(Date.now());
  const firstMoveCenterRef = useRef(false);
  const commitMoveRef = useRef<(x: number, y: number, color: Player) => boolean>(() => false);

  boardRef.current = board;
  historyRef.current = history;
  currentPlayerRef.current = currentPlayer;
  resultRef.current = result;
  modeRef.current = mode;
  settingsRef.current = settings;
  thinkingRef.current = thinking;

  useEffect(() => {
    let cancelled = false;
    void getBuildVersion();
    void initSafeArea();
    void (async () => {
      const value = await storageGet<boolean | number | string>(STORAGE_KEYS.onboarded);
      if (cancelled) return;
      const done = value === true || value === 1 || value === '1';
      setShowOnboarding(!done);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onToast = (event: Event) => {
      const message = (event as CustomEvent<string>).detail;
      if (typeof message === 'string' && message) setToast(message);
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => window.removeEventListener(TOAST_EVENT, onToast);
  }, []);

  const finishOnboarding = useCallback(() => {
    setShowOnboarding(false);
    void storageSet(STORAGE_KEYS.onboarded, true);
  }, []);

  useEffect(() => {
    if (unlockedToast) playSfx('win');
  }, [unlockedToast, playSfx]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (screen !== 'game' || result || paused) return;
    const timer = setInterval(() => {
      setElapsed(Math.max(0, Math.round((Date.now() - startTsRef.current) / 1000)));
    }, 1000);
    return () => clearInterval(timer);
  }, [screen, result, paused]);

  const commitMove = useCallback(
    (x: number, y: number, color: Player): boolean => {
      if (resultRef.current) return false;
      const b = boardRef.current;
      if (x < 0 || y < 0 || x >= BOARD_SIZE || y >= BOARD_SIZE) return false;
      if (b[y][x] !== null) return false;

      if (historyRef.current.length === 0 && x === Math.floor(BOARD_SIZE / 2) && y === Math.floor(BOARD_SIZE / 2)) {
        firstMoveCenterRef.current = true;
      }

      const newBoard = b.map((row) => [...row]);
      newBoard[y][x] = { color, x, y, id: `${color}-${Date.now()}-${x}-${y}` };
      const item: HistoryItem = { board: newBoard, currentPlayer: color, lastMove: { x, y } };
      const nextHistory = [...historyRef.current, item];
      const line = findWinningLine(newBoard, { x, y });
      const full = newBoard.every((row) => row.every((cell) => cell !== null));
      const reason: 'five' | 'draw' | null = line ? 'five' : full ? 'draw' : null;
      const winner: Player | null = line ? color : null;
      const nextPlayer = opposite(color);

      boardRef.current = newBoard;
      historyRef.current = nextHistory;
      setBoard(newBoard);
      setHistory(nextHistory);
      setLastMove({ x, y });
      setCurrentPlayer(nextPlayer);

      if (reason) {
        const seconds = Math.max(0, Math.round((Date.now() - startTsRef.current) / 1000));
        setElapsed(seconds);
        const res: GameResult = { winner, line: line ?? null, reason, moves: nextHistory.length, seconds };
        resultRef.current = res;
        setResult(res);
        setShowEnd(true);
        setThinking(false);
        const isPvP = modeRef.current === 'PvP';
        const userWon = winner !== null && winner === settingsRef.current.userColor;
        if (isPvP) playSfx(winner ? 'win' : 'lose');
        else playSfx(winner === null ? 'win' : userWon ? 'win' : 'lose');
        if (settingsRef.current.haptics) void hapticShort(winner ? 'medium' : 'light');
        recordGame({
          mode: modeRef.current,
          difficulty: settingsRef.current.difficulty,
          userColor: settingsRef.current.userColor,
          winner,
          reason,
          moves: nextHistory.length,
          seconds,
          firstMoveCenter: firstMoveCenterRef.current,
        });
      } else {
        playSfx('move');
        if (settingsRef.current.haptics) void hapticShort('light');
      }
      return true;
    },
    [playSfx, recordGame]
  );

  commitMoveRef.current = commitMove;

  useEffect(() => {
    let cancelled = false;
    const teardown = () => {
      const worker = workerRef.current;
      if (!worker) return;
      worker.onmessage = null;
      worker.onerror = null;
      try {
        worker.terminate();
      } catch {
        // ignore
      }
      workerRef.current = null;
    };
    const setup = () => {
      if (cancelled || !workerAllowedRef.current || typeof Worker === 'undefined') return;
      teardown();
      try {
        const worker = new Worker(WORKER_URL);
        worker.onmessage = (event: MessageEvent<WorkerMessage>) => {
          const msg = event.data;
          if (!msg || msg.requestId !== requestIdRef.current) return;
          setThinking(false);
          if (msg.type === 'error') {
            setAiError(msg.message || 'AI 计算失败');
            return;
          }
          if (msg.type === 'result' && msg.move) {
            const aiColor: Player = settingsRef.current.userColor === 'black' ? 'white' : 'black';
            commitMoveRef.current(msg.move.x, msg.move.y, aiColor);
          }
        };
        worker.onerror = () => {
          workerAllowedRef.current = false;
          teardown();
          setThinking(false);
        };
        workerRef.current = worker;
      } catch {
        teardown();
      }
    };
    void (async () => {
      const allowed = typeof Worker !== 'undefined' && (await isClientAtLeast(CLIENT_MIN.worker));
      if (cancelled) return;
      workerAllowedRef.current = allowed;
      if (allowed) setup();
    })();
    const onVisibility = () => {
      if (document.hidden || !workerAllowedRef.current) return;
      setup();
      if (thinkingRef.current) setThinking(false);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      teardown();
    };
  }, []);

  useEffect(() => {
    const sync = () => {
      const active = screen === 'game' && !result && !paused && !document.hidden;
      void setScreenAwake(active);
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => {
      document.removeEventListener('visibilitychange', sync);
      void setScreenAwake(false);
    };
  }, [screen, result, paused]);

  const startGame = useCallback((nextMode: GameMode) => {
    requestIdRef.current += 1;
    pausedAtRef.current = 0;
    setMode(nextMode);
    const fresh = createBoard();
    boardRef.current = fresh;
    historyRef.current = [];
    resultRef.current = null;
    firstMoveCenterRef.current = false;
    setBoard(fresh);
    setHistory([]);
    setLastMove(null);
    setCurrentPlayer('black');
    setResult(null);
    setShowEnd(false);
    setThinking(false);
    setAiError(null);
    setElapsed(0);
    setPaused(false);
    startTsRef.current = Date.now();
    setScreen('game');
  }, []);

  const restartGame = useCallback(() => {
    startGame(modeRef.current);
  }, [startGame]);

  const pickDifficulty = useCallback(
    (difficulty: Difficulty) => {
      updateSettings({ difficulty });
      setShowDifficulty(false);
      startGame('PvAI');
    },
    [updateSettings, startGame]
  );

  const pauseGame = useCallback(() => {
    if (resultRef.current) return;
    if (thinkingRef.current) {
      requestIdRef.current += 1;
      setThinking(false);
    }
    pausedAtRef.current = Date.now();
    setElapsed(Math.max(0, Math.round((Date.now() - startTsRef.current) / 1000)));
    setPaused(true);
  }, []);

  const resumeGame = useCallback(() => {
    if (pausedAtRef.current) {
      startTsRef.current += Date.now() - pausedAtRef.current;
      pausedAtRef.current = 0;
    }
    setPaused(false);
  }, []);

  const goHome = useCallback(() => {
    requestIdRef.current += 1;
    pausedAtRef.current = 0;
    setPaused(false);
    setShowEnd(false);
    setResult(null);
    resultRef.current = null;
    setThinking(false);
    setAiError(null);
    setScreen('home');
  }, []);

  useEffect(() => {
    if (screen !== 'game' || mode !== 'PvAI' || result || thinking || aiError || paused) return;
    const aiColor: Player = settings.userColor === 'black' ? 'white' : 'black';
    if (currentPlayer !== aiColor) return;
    const requestId = ++requestIdRef.current;
    setThinking(true);
    const worker = workerRef.current;
    if (worker) {
      try {
        worker.postMessage({
          type: 'compute',
          payload: { requestId, board, player: aiColor, difficulty: settings.difficulty },
        });
        return;
      } catch {
        workerRef.current = null;
      }
    }
    const timer = setTimeout(() => {
      if (requestId !== requestIdRef.current) return;
      try {
        const fallbackDifficulty = settings.difficulty === 'Easy' ? 'Easy' : 'Medium';
        const boardCopy = board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
        const move = getAIMove(boardCopy, aiColor, fallbackDifficulty);
        setThinking(false);
        if (move) commitMoveRef.current(move.x, move.y, aiColor);
        else setAiError('AI 没有找到合适落点');
      } catch (error) {
        setThinking(false);
        setAiError(error instanceof Error ? error.message : 'AI 计算异常');
      }
    }, 30);
    return () => clearTimeout(timer);
  }, [screen, mode, result, paused, thinking, aiError, currentPlayer, settings.userColor, settings.difficulty, board]);

  const humanPlace = (x: number, y: number) => {
    if (resultRef.current || paused) return;
    if (thinking) return;
    const aiColor: Player = settings.userColor === 'black' ? 'white' : 'black';
    if (mode === 'PvAI' && currentPlayer === aiColor) return;
    if (board[y][x] !== null) {
      playSfx('error');
      if (settings.haptics) void hapticShort('light');
      return;
    }
    commitMove(x, y, currentPlayer);
  };

  const undo = () => {
    if (thinking || paused || resultRef.current) return;
    const hist = [...historyRef.current];
    if (hist.length === 0) return;
    requestIdRef.current += 1;
    if (modeRef.current === 'PvP') {
      hist.pop();
    } else {
      const userColor = settingsRef.current.userColor;
      while (hist.length > 0) {
        hist.pop();
        const nextToMove: Player = hist.length > 0 ? opposite(hist[hist.length - 1].currentPlayer) : 'black';
        if (nextToMove === userColor) break;
      }
    }
    const prev = hist[hist.length - 1];
    const nextBoard = prev ? prev.board : createBoard();
    const nextLast = prev ? prev.lastMove : null;
    const nextPlayer = prev ? opposite(prev.currentPlayer) : 'black';
    boardRef.current = nextBoard;
    historyRef.current = hist;
    setBoard(nextBoard);
    setHistory(hist);
    setLastMove(nextLast);
    setCurrentPlayer(nextPlayer);
    setResult(null);
    setShowEnd(false);
    setThinking(false);
    setAiError(null);
    if (hist.length === 0) firstMoveCenterRef.current = false;
  };

  const winRate = useMemo(() => calculateGomokuWinRate(board), [board]);
  const userColor = settings.userColor;
  const aiColor: Player = userColor === 'black' ? 'white' : 'black';
  const isThinking = thinking;
  const winner = result?.winner ?? null;
  const moveCount = history.length;
  const blackActive = !result && currentPlayer === 'black';
  const whiteActive = !result && currentPlayer === 'white';
  const modeText = mode === 'PvP' ? '本地双人' : `AI 对战 · ${DIFF_LABEL[settings.difficulty] ?? settings.difficulty}`;

  if (screen === 'home') {
    return (
      <div className="relative min-h-full w-full">
        <StartScreen
          onStartPvP={() => startGame('PvP')}
          onOpenDifficulty={() => setShowDifficulty(true)}
          onOpenSettings={() => setShowSettings(true)}
          onOpenProfile={() => setShowProfile(true)}
          onOpenAbout={() => setShowAbout(true)}
        />
        {showOnboarding === true && <OnboardingOverlay onDone={finishOnboarding} />}
        <DifficultyPicker open={showDifficulty} difficulty={settings.difficulty} onPick={pickDifficulty} onClose={() => setShowDifficulty(false)} />
        <SettingsModal open={showSettings} settings={settings} onChange={updateSettings} onClose={() => setShowSettings(false)} />
        <ProfileModal
          open={showProfile}
          profile={profile}
          achievements={achievements}
          onClose={() => setShowProfile(false)}
          onToast={setToast}
        />
        {showAbout && (
          <div
            className="fixed top-0 right-0 bottom-0 left-0 z-50 flex items-center justify-center bg-black/40 p-4"
            role="dialog"
            aria-modal="true"
            aria-label="关于 可爱五子棋"
            style={{ paddingTop: 'var(--content-top, 104px)' }}
          >
            <div className="fade-in w-full max-w-[340px] rounded-3xl border-4 border-[#cba389] bg-[#f7e7ce] p-5 text-center shadow-2xl">
              <h2 className="text-xl font-black text-[#5c4033]">关于 可爱五子棋</h2>
              <p className="mt-3 text-xs leading-5 text-[#8c6b38]">
                可爱五子棋（CuteGomoku）是一款治愈系五子棋小应用：本地双人、AI 对战、可爱棋子表情、本地战绩与分享。
              </p>
              <p className="mt-2 text-[11px] text-[#8c6b38]">规则与视觉灵感继承自 MIT 项目 cute-go。</p>
              <button
                type="button"
                className="btn-retro mt-4 h-10 w-full rounded-xl border-[#5c4033] bg-[#8c6b38] text-sm font-black text-[#fcf6ea]"
                {...pressHandlers(() => setShowAbout(false))}
              >
                好的
              </button>
            </div>
          </div>
        )}
        {unlockedToast && <AchievementToast achievement={unlockedToast} onClose={shiftToast} />}
        {toast && <div className="fixed bottom-8 left-1/2 z-[70] -translate-x-1/2 rounded-full border-2 border-[#8c6b38] bg-[#5c4033] px-4 py-2 text-xs font-bold text-[#fcf6ea] shadow-lg">{toast}</div>}
      </div>
    );
  }

  if (result && showEnd) {
    return (
      <div className="relative min-h-full w-full">
        <ResultScreen
          result={result}
          mode={mode}
          difficulty={settings.difficulty}
          userColor={userColor}
          bestStreak={profile.bestStreak}
          onRestart={restartGame}
          onHome={goHome}
          onViewBoard={() => setShowEnd(false)}
          onToast={setToast}
        />
        <SettingsModal open={showSettings} settings={settings} onChange={updateSettings} onClose={() => setShowSettings(false)} />
        {unlockedToast && <AchievementToast achievement={unlockedToast} onClose={shiftToast} />}
        {toast && <div className="fixed bottom-8 left-1/2 z-[70] -translate-x-1/2 rounded-full border-2 border-[#8c6b38] bg-[#5c4033] px-4 py-2 text-xs font-bold text-[#fcf6ea] shadow-lg">{toast}</div>}
      </div>
    );
  }

  return (
    <div
      className="relative min-h-full w-full bg-[#f7e7ce] text-[#5c4033]"
      style={{ paddingTop: 'var(--content-top, 104px)' }}
    >
      <div className="mx-auto flex min-h-full w-full max-w-[430px] flex-col px-4 pb-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            aria-label={result ? '查看结果' : '暂停对局'}
            className="btn-retro flex h-10 w-10 items-center justify-center rounded-[13px] border-2 border-[#cba367] bg-[#fcf6ea] text-[10px] font-black text-[#5c4033]"
            {...pressHandlers(result ? () => setShowEnd(true) : pauseGame)}
          >
            {result ? '结果' : '暂停'}
          </button>
          <h1 className="text-center text-[15px] font-black">{modeText}</h1>
          <span className="h-10 w-10" />
        </div>

        <div className="mt-2 grid grid-cols-2 gap-3">
          <div className={`rounded-2xl px-3 py-2 ${blackActive ? 'bg-[#5d4037] text-[#fcf6ea]' : 'border-2 border-[#cba367] bg-[#fcf6ea] text-[#5c4033]'}`}>
            <div className="flex items-center space-x-2">
              <span className="relative flex h-4 w-4 shrink-0 rounded-full border border-black bg-[#2a2a2a]">
                {blackActive && isThinking && <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[#ffd45e] animate-ping" />}
              </span>
              <div>
                <div className="text-sm font-black leading-tight">黑子</div>
                <div className={`text-[10px] ${blackActive ? 'opacity-80' : 'text-[#8c6b38]'}`}>
                  {mode === 'PvP' ? (blackActive ? '当前回合' : '玩家 · 执黑') : userColor === 'black' ? '玩家 · 执黑' : 'AI · 执黑'}
                </div>
              </div>
            </div>
          </div>
          <div className={`rounded-2xl px-3 py-2 transition-colors ${whiteActive ? 'bg-[#5d4037] text-[#fcf6ea]' : 'border-2 border-[#cba367] bg-[#fcf6ea] text-[#5c4033]'}`}>
            <div className="flex items-center justify-end space-x-2 text-right">
              <div>
                <div className="text-sm font-black leading-tight">白子</div>
                <div className={`text-[10px] ${whiteActive ? 'opacity-80' : 'text-[#8c6b38]'}`}>
                  {mode === 'PvP' ? (whiteActive ? '当前回合' : '玩家 · 执白') : userColor === 'white' ? '玩家 · 执白' : 'AI · 执白'}
                </div>
              </div>
              <span className="relative flex h-4 w-4 shrink-0 rounded-full border border-[#d8cbb6] bg-[#f5f0e6]">
                {whiteActive && isThinking && <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[#ffd45e] animate-ping" />}
              </span>
            </div>
          </div>
        </div>

        {settings.showWinRate && !result && (
          <div className="mt-2">
            <div className="flex justify-between text-[11px] font-bold">
              <span>黑 {Math.round(winRate)}%</span>
              <span className="text-[#8c6b38]">白 {Math.round(100 - winRate)}%</span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full border border-[#5c4033]/30 bg-[#e6d5b8]">
              <div className="h-full bg-gradient-to-r from-[#2a2a2a] to-[#5c4033] transition-all duration-700" style={{ width: `${winRate}%` }} />
            </div>
          </div>
        )}

        <div className="mt-3">
          <GameBoard
            board={board}
            lastMove={lastMove}
            winningLine={result?.line ?? null}
            winner={winner}
            settings={settings}
            disabled={Boolean(result) || thinking || paused || (mode === 'PvAI' && currentPlayer === aiColor)}
            thinking={thinking}
            onPlace={humanPlace}
          />
        </div>

        {aiError && (
          <div className="mt-2 flex items-center justify-between rounded-2xl border-2 border-[#e3c086] bg-[#fcf6ea] px-3 py-2 text-xs font-bold">
            <span>AI 暂时没算出来：{aiError}</span>
            <button
              type="button"
              onClick={() => setAiError(null)}
              className="btn-retro h-8 rounded-lg border-[#5c4033] bg-[#8c6b38] px-3 text-[11px] text-[#fcf6ea]"
            >
              重试
            </button>
          </div>
        )}

        <div className="mt-2 flex items-center justify-between">
          <div className="inline-flex items-center space-x-2 rounded-full border border-[#cba367] bg-[#fcf6ea] px-3 py-1.5 text-xs font-bold">
            <span className={`h-3 w-3 rounded-full border ${currentPlayer === 'black' ? 'border-black bg-[#2a2a2a]' : 'border-[#d8cbb6] bg-[#f5f0e6]'}`} />
            {result ? '对局结束' : thinking ? 'AI 思考中…' : `轮到${currentPlayer === 'black' ? '黑子' : '白子'} · 第 ${moveCount + 1} 手`}
          </div>
          <span className="text-[11px] text-[#8c6b38]">点击交叉点落子</span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={thinking || Boolean(result) || moveCount === 0}
            className="btn-retro h-12 rounded-2xl border-[#cba367] bg-[#fcf6ea] text-sm font-black text-[#5c4033] disabled:opacity-50"
            {...pressHandlers(undo, thinking || Boolean(result) || moveCount === 0)}
          >
            撤销上一步
          </button>
          <button
            type="button"
            className="btn-retro h-12 rounded-2xl border-[#5c4033] bg-[#8c6b38] text-sm font-black text-[#fcf6ea]"
            {...pressHandlers(restartGame)}
          >
            {result ? '再来一局' : '重新开始'}
          </button>
        </div>

        {result && !showEnd && (
          <button
            type="button"
            className="btn-retro mt-3 h-10 rounded-xl border-[#b89355] bg-[#e3c086] text-sm font-black text-[#5c4033]"
            {...pressHandlers(() => setShowEnd(true))}
          >
            查看结果
          </button>
        )}

        <div className="mt-3 rounded-2xl border-2 border-[#e3c086] bg-[#fcf6ea] px-4 py-2.5">
          <div className="text-xs font-black">小提示</div>
          <div className="mt-1 text-[11px] text-[#8c6b38]">落子会记住最后一手（红点），撤销可回到你的回合；AI 思考中棋盘会锁定。</div>
        </div>
      </div>

      <PauseModal
        open={paused}
        modeText={modeText}
        moves={moveCount}
        seconds={elapsed}
        onContinue={resumeGame}
        onRestart={restartGame}
        onHome={goHome}
      />
      <SettingsModal open={showSettings} settings={settings} onChange={updateSettings} onClose={() => setShowSettings(false)} />
      {!result && unlockedToast && <AchievementToast achievement={unlockedToast} onClose={shiftToast} />}
      {toast && <div className="fixed bottom-8 left-1/2 z-[70] -translate-x-1/2 rounded-full border-2 border-[#8c6b38] bg-[#5c4033] px-4 py-2 text-xs font-bold text-[#fcf6ea] shadow-lg">{toast}</div>}
    </div>
  );
};

export default App;
