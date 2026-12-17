import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameBoard } from './components/GameBoard';
import { StartScreen } from './components/StartScreen';
import { SettingsModal } from './components/SettingsModal';
import { EndGameModal } from './components/EndGameModal';
import { ProfileModal } from './components/ProfileModal';
import { OnboardingOverlay } from './components/OnboardingOverlay';
import { AchievementToast } from './components/AchievementToast';
import { useSettings } from './hooks/useSettings';
import { useLocalProfile } from './hooks/useLocalProfile';
import { useAudio } from './hooks/useAudio';
import { BOARD_SIZE, calculateGomokuWinRate, createBoard, findWinningLine } from './core/gomokuLogic';
import type { GameMode, GameResult, HistoryItem, Player, Point } from './types';

const DIFF_LABEL: Record<string, string> = { Easy: '轻松', Medium: '认真', Hard: '困难' };

const opposite = (p: Player): Player => (p === 'black' ? 'white' : 'black');

const fallbackReport = (result: GameResult, mode: GameMode, difficulty: string): string => {
  const modeText = mode === 'PvP' ? '本地双人' : `AI 对战（${DIFF_LABEL[difficulty] ?? difficulty}）`;
  const resultText = result.winner === null ? '平局' : result.winner === 'black' ? '黑方胜' : '白方胜';
  const m = Math.floor(result.seconds / 60);
  const s = result.seconds % 60;
  return `CuteGomoku · ${modeText} · ${resultText} · ${result.moves} 手 · 用时 ${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const App = () => {
  const { settings, updateSettings } = useSettings();
  const { profile, recordGame, unlockedToast, shiftToast, achievements } = useLocalProfile();
  const { playSfx, vibrate } = useAudio(settings.volume, settings.muted, settings.bgmEnabled, settings.haptics);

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
  const [showSettings, setShowSettings] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(() => {
    try {
      return localStorage.getItem('cute-gomoku:onboarded') !== '1';
    } catch {
      return true;
    }
  });

  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);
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

  useEffect(() => {
    try {
      if (localStorage.getItem('cute-gomoku:onboarded') === '1') {
        // already marked
      }
    } catch {
      // ignore
    }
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
    if (screen !== 'game' || result) return;
    const timer = setInterval(() => {
      setElapsed(Math.max(0, Math.round((Date.now() - startTsRef.current) / 1000)));
    }, 1000);
    return () => clearInterval(timer);
  }, [screen, result]);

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
        vibrate(winner ? [20, 40, 20] : 20);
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
        vibrate(10);
      }
      return true;
    },
    [playSfx, recordGame, vibrate]
  );

  commitMoveRef.current = commitMove;

  useEffect(() => {
    const worker = new Worker(new URL('./workers/gomoku.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (event: MessageEvent) => {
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
      setThinking(false);
      setAiError('AI 线程异常，请重试');
    };
    workerRef.current = worker;
    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  const startGame = useCallback((nextMode: GameMode) => {
    requestIdRef.current += 1;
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
    startTsRef.current = Date.now();
    setScreen('game');
  }, []);

  const restartGame = useCallback(() => {
    startGame(modeRef.current);
  }, [startGame]);

  useEffect(() => {
    if (screen !== 'game' || mode !== 'PvAI' || result || thinking || aiError) return;
    const aiColor: Player = settings.userColor === 'black' ? 'white' : 'black';
    if (currentPlayer !== aiColor) return;
    const worker = workerRef.current;
    if (!worker) return;
    const requestId = ++requestIdRef.current;
    setThinking(true);
    worker.postMessage({
      type: 'compute',
      payload: { requestId, board, player: aiColor, difficulty: settings.difficulty },
    });
  }, [screen, mode, result, thinking, aiError, currentPlayer, settings.userColor, settings.difficulty, board]);

  const humanPlace = (x: number, y: number) => {
    if (resultRef.current) return;
    if (thinking) return;
    const aiColor: Player = settings.userColor === 'black' ? 'white' : 'black';
    if (mode === 'PvAI' && currentPlayer === aiColor) return;
    if (board[y][x] !== null) {
      playSfx('error');
      vibrate([20]);
      return;
    }
    commitMove(x, y, currentPlayer);
  };

  const undo = () => {
    if (thinking || resultRef.current) return;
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

  const shareReport = async () => {
    const text =
      profile.lastReport ??
      (result ? fallbackReport(result, mode, settings.difficulty) : 'CuteGomoku · 来下一局五子棋吧！');
    const nav = navigator as Navigator & { share?: (data: { title?: string; text?: string }) => Promise<void> };
    if (typeof nav.share === 'function') {
      try {
        await nav.share({ title: 'CuteGomoku 战绩', text });
        return;
      } catch {
        // fallthrough to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setToast('战报已复制');
    } catch {
      setToast('复制失败，请手动截屏分享');
    }
  };

  const winRate = useMemo(() => calculateGomokuWinRate(board), [board]);
  const userColor = settings.userColor;
  const aiColor: Player = userColor === 'black' ? 'white' : 'black';
  const isThinking = thinking;
  const winner = result?.winner ?? null;
  const moveCount = history.length;
  const blackActive = !result && currentPlayer === 'black';
  const whiteActive = !result && currentPlayer === 'white';

  if (screen === 'home') {
    return (
      <div className="relative min-h-screen w-full">
        <StartScreen
          onStartPvP={() => startGame('PvP')}
          onStartAI={() => startGame('PvAI')}
          onOpenSettings={() => setShowSettings(true)}
          onOpenProfile={() => setShowProfile(true)}
          onOpenAbout={() => setShowAbout(true)}
        />
        {showOnboarding && <OnboardingOverlay onDone={() => setShowOnboarding(false)} />}
        <SettingsModal open={showSettings} settings={settings} onChange={updateSettings} onClose={() => setShowSettings(false)} />
        <ProfileModal
          open={showProfile}
          profile={profile}
          achievements={achievements}
          onClose={() => setShowProfile(false)}
          onShareReport={() => void shareReport()}
        />
        {showAbout && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-sm">
            <div className="fade-in w-full max-w-[340px] rounded-3xl border-4 border-[#cba389] bg-[#f7e7ce] bg-[#f7e7ce] p-5 text-center shadow-2xl">
              <h2 className="text-xl font-black text-[#5c4033]">关于 CuteGomoku</h2>
              <p className="mt-3 text-xs leading-5 text-[#8c6b38]">
                治愈系五子棋小应用：本地双人、AI 对战、可爱棋子表情、本地战绩与分享。
              </p>
              <p className="mt-2 text-[11px] text-[#8c6b38]">规则与视觉灵感继承自 MIT 项目 cute-go。</p>
              <button
                type="button"
                onClick={() => setShowAbout(false)}
                className="btn-retro mt-4 h-10 w-full rounded-xl border-[#5c4033] bg-[#8c6b38] text-sm font-black text-[#fcf6ea]"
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

  return (
    <div className="relative min-h-screen w-full bg-[#f7e7ce] text-[#5c4033]">
      <div className="mx-auto flex min-h-screen w-full max-w-[430px] flex-col px-4 pb-8 pt-4 sm:max-w-[560px] landscape:max-w-[900px]">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setScreen('home')}
            aria-label="返回首页"
            className="btn-retro flex h-10 w-10 items-center justify-center rounded-xl border-[#cba367] bg-[#fcf6ea] text-xl font-black text-[#5c4033]"
          >
            ‹
          </button>
          <h1 className="text-center text-[15px] font-black">
            {mode === 'PvP' ? '本地双人' : `AI 对战 · ${DIFF_LABEL[settings.difficulty]}`}
          </h1>
          <button
            type="button"
            onClick={() => setShowSettings(true)}
            className="btn-retro h-8 rounded-xl border-[#cba367] bg-[#fcf6ea] px-3 text-[11px] font-black text-[#8c6b38]"
          >
            设置
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className={`rounded-2xl px-3 py-2.5 transition-colors ${blackActive ? 'bg-[#5d4037] text-[#fcf6ea]' : 'border-2 border-[#cba367] bg-[#fcf6ea] text-[#5c4033]'}`}>
            <div className="flex items-center gap-2">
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
          <div className={`rounded-2xl px-3 py-2.5 transition-colors ${whiteActive ? 'bg-[#5d4037] text-[#fcf6ea]' : 'border-2 border-[#cba367] bg-[#fcf6ea] text-[#5c4033]'}`}>
            <div className="flex items-center justify-end gap-2 text-right">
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
          <div className="mt-3">
            <div className="flex justify-between text-[11px] font-bold">
              <span>黑 {Math.round(winRate)}%</span>
              <span className="text-[#8c6b38]">白 {Math.round(100 - winRate)}%</span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full border border-[#5c4033]/30 bg-[#e6d5b8]">
              <div className="h-full bg-gradient-to-r from-[#2a2a2a] to-[#5c4033] transition-all duration-700" style={{ width: `${winRate}%` }} />
            </div>
          </div>
        )}

        <div className="mt-4">
          <GameBoard
            board={board}
            lastMove={lastMove}
            winningLine={result?.line ?? null}
            winner={winner}
            settings={settings}
            disabled={Boolean(result) || thinking || (mode === 'PvAI' && currentPlayer === aiColor)}
            thinking={thinking}
            onPlace={humanPlace}
          />
        </div>

        {aiError && (
          <div className="mt-3 flex items-center justify-between rounded-2xl border-2 border-[#e3c086] bg-[#fcf6ea] px-3 py-2 text-xs font-bold">
            <span>AI 暂时没算出来：{aiError}</span>
            <button type="button" onClick={() => setAiError(null)} className="btn-retro h-8 rounded-lg border-[#5c4033] bg-[#8c6b38] px-3 text-[11px] text-[#fcf6ea]">
              重试
            </button>
          </div>
        )}

        <div className="mt-3 flex items-center justify-between">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#cba367] bg-[#fcf6ea] px-3 py-1.5 text-xs font-bold">
            <span className={`h-3 w-3 rounded-full border ${currentPlayer === 'black' ? 'border-black bg-[#2a2a2a]' : 'border-[#d8cbb6] bg-[#f5f0e6]'}`} />
            {result ? '对局结束' : thinking ? 'AI 思考中…' : `轮到${currentPlayer === 'black' ? '黑子' : '白子'} · 第 ${moveCount + 1} 手`}
          </div>
          <span className="text-[11px] text-[#8c6b38]">点击交叉点落子</span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={undo}
            disabled={thinking || Boolean(result) || moveCount === 0}
            className="btn-retro h-14 rounded-2xl border-[#cba367] bg-[#fcf6ea] text-sm font-black text-[#5c4033] disabled:opacity-50"
          >
            撤销上一步
          </button>
          <button type="button" onClick={restartGame} className="btn-retro h-14 rounded-2xl border-[#5c4033] bg-[#8c6b38] text-sm font-black text-[#fcf6ea]">
            重新开始
          </button>
        </div>

        {result && !showEnd && (
          <button type="button" onClick={() => setShowEnd(true)} className="btn-retro mt-3 h-11 rounded-xl border-[#b89355] bg-[#e3c086] text-sm font-black text-[#5c4033]">
            查看结果
          </button>
        )}

        <div className="mt-4 rounded-2xl border-2 border-[#e3c086] bg-[#fcf6ea]/90 px-4 py-3">
          <div className="text-xs font-black">小提示</div>
          <div className="mt-1 text-[11px] text-[#8c6b38]">
            落子会记住最后一手（红点），撤销可回到你的回合；AI 思考中棋盘会锁定。
          </div>
        </div>
      </div>

      <SettingsModal open={showSettings} settings={settings} onChange={updateSettings} onClose={() => setShowSettings(false)} />
      <EndGameModal
        result={result ?? { winner: null, line: null, reason: null, moves: 0, seconds: 0 }}
        userColor={userColor}
        isPvP={mode === 'PvP'}
        visible={Boolean(result) && showEnd}
        onRestart={restartGame}
        onViewBoard={() => setShowEnd(false)}
        onShare={() => void shareReport()}
      />
      {unlockedToast && <AchievementToast achievement={unlockedToast} onClose={shiftToast} />}
      {toast && <div className="fixed bottom-8 left-1/2 z-[70] -translate-x-1/2 rounded-full border-2 border-[#8c6b38] bg-[#5c4033] px-4 py-2 text-xs font-bold text-[#fcf6ea] shadow-lg">{toast}</div>}
    </div>
  );
};

export default App;
