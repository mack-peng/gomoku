import type { BoardState, Difficulty, Player, Point } from '../types';

export const BOARD_SIZE = 15;

export const createBoard = (size: number = BOARD_SIZE): BoardState =>
  Array.from({ length: size }, () => Array.from({ length: size }, () => null));

export const getCandidateMoves = (board: BoardState, size: number, range = 2): Point[] => {
  const candidates = new Set<number>();
  const hasStones = board.some((row) => row.some((s) => s !== null));

  if (!hasStones) {
    const c = Math.floor(size / 2);
    return [{ x: c, y: c }];
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (board[y][x] !== null) {
        for (let dy = -range; dy <= range; dy++) {
          for (let dx = -range; dx <= range; dx++) {
            const ny = y + dy;
            const nx = x + dx;
            if (nx >= 0 && nx < size && ny >= 0 && ny < size && board[ny][nx] === null) {
              candidates.add(ny * size + nx);
            }
          }
        }
      }
    }
  }

  if (candidates.size === 0) return [];
  return Array.from(candidates).map((idx) => ({ x: idx % size, y: Math.floor(idx / size) }));
};

const DIRS: [number, number][] = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
];

export const findWinningLine = (board: BoardState, lastMove: Point | null): Point[] | null => {
  if (!lastMove) return null;
  const { x, y } = lastMove;
  const player = board[y]?.[x]?.color;
  if (!player) return null;
  const size = board.length;

  for (const [dx, dy] of DIRS) {
    const line: Point[] = [{ x, y }];
    let nx = x - dx;
    let ny = y - dy;
    while (nx >= 0 && nx < size && ny >= 0 && ny < size && board[ny][nx]?.color === player) {
      line.push({ x: nx, y: ny });
      nx -= dx;
      ny -= dy;
    }
    nx = x + dx;
    ny = y + dy;
    while (nx >= 0 && nx < size && ny >= 0 && ny < size && board[ny][nx]?.color === player) {
      line.push({ x: nx, y: ny });
      nx += dx;
      ny += dy;
    }
    if (line.length >= 5) return line;
  }
  return null;
};

export const checkGomokuWin = (board: BoardState, lastMove: Point | null): boolean =>
  findWinningLine(board, lastMove) !== null;

export const GOMOKU_SCORES = {
  WIN: 100000000,
  OPEN_4: 10000000,
  CLOSED_4: 1000000,
  OPEN_3: 100000,
  CLOSED_3: 1000,
  OPEN_2: 100,
  CLOSED_2: 10,
};

export const analyzeLineBuffer = (line: number[]): number => {
  const str = line
    .map((v) => (v === 1 ? 'X' : v === -1 || v === 2 ? 'O' : '_'))
    .join('');

  if (str.includes('XXXXX')) return GOMOKU_SCORES.WIN;
  if (str.includes('_XXXX_')) return GOMOKU_SCORES.OPEN_4;
  if (str.includes('XXXX_') || str.includes('_XXXX')) return GOMOKU_SCORES.CLOSED_4;
  if (str.includes('X_XXX') || str.includes('XXX_X') || str.includes('XX_XX')) return GOMOKU_SCORES.CLOSED_4;
  if (str.includes('_XXX_')) return GOMOKU_SCORES.OPEN_3;
  if (str.includes('_X_XX_') || str.includes('_XX_X_')) return GOMOKU_SCORES.OPEN_3;
  if (str.includes('_XXX') || str.includes('XXX_')) return GOMOKU_SCORES.CLOSED_3;
  if (str.includes('_XX_') || str.includes('_X_X_')) return GOMOKU_SCORES.OPEN_2;
  return 0;
};

export const getGomokuShapeScore = (board: BoardState, x: number, y: number, player: Player): number => {
  const size = board.length;
  let totalScore = 0;
  for (const [dx, dy] of DIRS) {
    const line: number[] = [];
    for (let k = -4; k <= 4; k++) {
      const nx = x + k * dx;
      const ny = y + k * dy;
      if (nx < 0 || nx >= size || ny < 0 || ny >= size) line.push(2);
      else {
        const s = board[ny][nx];
        if (s) line.push(s.color === player ? 1 : -1);
        else line.push(0);
      }
    }
    line[4] = 1;
    totalScore += analyzeLineBuffer(line);
  }
  return totalScore;
};

export const getGomokuScore = (
  board: BoardState,
  x: number,
  y: number,
  player: Player,
  opponent: Player,
  strict: boolean
): number => {
  const attackScore = getGomokuShapeScore(board, x, y, player);
  const defendScore = getGomokuShapeScore(board, x, y, opponent);

  if (attackScore >= GOMOKU_SCORES.WIN) return GOMOKU_SCORES.WIN * 10;
  if (defendScore >= GOMOKU_SCORES.WIN) return GOMOKU_SCORES.WIN;
  if (attackScore >= GOMOKU_SCORES.OPEN_4) return GOMOKU_SCORES.OPEN_4 * 10;
  if (defendScore >= GOMOKU_SCORES.OPEN_4) return GOMOKU_SCORES.OPEN_4;
  if (strict && attackScore + defendScore < GOMOKU_SCORES.CLOSED_2) return 0;
  return attackScore + defendScore * 0.9;
};

const selectTopK = <T>(items: T[], scoreFn: (item: T) => number, k: number): T[] => {
  const heap: { item: T; score: number }[] = [];
  const swap = (i: number, j: number) => {
    const tmp = heap[i];
    heap[i] = heap[j];
    heap[j] = tmp;
  };
  const siftUp = (i: number) => {
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (heap[parent].score <= heap[i].score) break;
      swap(i, parent);
      i = parent;
    }
  };
  const siftDown = (i: number) => {
    for (;;) {
      const left = i * 2 + 1;
      const right = left + 1;
      let smallest = i;
      if (left < heap.length && heap[left].score < heap[smallest].score) smallest = left;
      if (right < heap.length && heap[right].score < heap[smallest].score) smallest = right;
      if (smallest === i) break;
      swap(i, smallest);
      i = smallest;
    }
  };
  for (const item of items) {
    const score = scoreFn(item);
    if (heap.length < k) {
      heap.push({ item, score });
      siftUp(heap.length - 1);
    } else if (k > 0 && score > heap[0].score) {
      heap[0] = { item, score };
      siftDown(0);
    }
  }
  heap.sort((a, b) => b.score - a.score);
  return heap.map((entry) => entry.item);
};

const minimaxGomoku = (
  board: BoardState,
  depth: number,
  alpha: number,
  beta: number,
  isMaximizing: boolean,
  player: Player,
  lastMove: Point | null
): number => {
  if (lastMove && checkGomokuWin(board, lastMove)) {
    return isMaximizing ? -100000000 : 100000000;
  }
  if (depth === 0) return 0;

  const size = board.length;
  const candidates = getCandidateMoves(board, size, 2);
  if (candidates.length === 0) return 0;

  const opColor: Player = player === 'black' ? 'white' : 'black';
  const currentColor: Player = isMaximizing ? player : opColor;

  const branching = depth > 2 ? 8 : 12;
  const movesToSearch = selectTopK(
    candidates,
    (pt) => getGomokuScore(board, pt.x, pt.y, currentColor, isMaximizing ? opColor : player, false),
    branching
  );

  if (isMaximizing) {
    let maxEval = -Infinity;
    for (const pt of movesToSearch) {
      board[pt.y][pt.x] = { color: player, x: pt.x, y: pt.y, id: 'sim' };
      const evalScore = minimaxGomoku(board, depth - 1, alpha, beta, false, player, pt);
      board[pt.y][pt.x] = null;
      const bonus = pt.x === Math.floor(size / 2) && pt.y === Math.floor(size / 2) ? 10 : 0;
      const total = evalScore + bonus * 0.01;
      maxEval = Math.max(maxEval, total);
      alpha = Math.max(alpha, total);
      if (beta <= alpha) break;
    }
    return maxEval;
  }

  let minEval = Infinity;
  for (const pt of movesToSearch) {
    board[pt.y][pt.x] = { color: opColor, x: pt.x, y: pt.y, id: 'sim' };
    const evalScore = minimaxGomoku(board, depth - 1, alpha, beta, true, player, pt);
    board[pt.y][pt.x] = null;
    minEval = Math.min(minEval, evalScore);
    beta = Math.min(beta, evalScore);
    if (beta <= alpha) break;
  }
  return minEval;
};

const DEPTH_BY_DIFFICULTY: Record<Difficulty, number> = {
  Easy: 2,
  Medium: 3,
  Hard: 4,
};

export const getAIMove = (board: BoardState, player: Player, difficulty: Difficulty): Point | null => {
  const size = board.length;
  const candidates = getCandidateMoves(board, size, 2);
  if (candidates.length === 0) return { x: Math.floor(size / 2), y: Math.floor(size / 2) };

  const opColor: Player = player === 'black' ? 'white' : 'black';
  for (const m of candidates) {
    if (getGomokuShapeScore(board, m.x, m.y, player) >= GOMOKU_SCORES.WIN) return m;
  }
  for (const m of candidates) {
    if (getGomokuShapeScore(board, m.x, m.y, opColor) >= GOMOKU_SCORES.WIN) return m;
  }

  const depth = DEPTH_BY_DIFFICULTY[difficulty] ?? 2;
  const searchCount = difficulty === 'Hard' ? 8 : difficulty === 'Medium' ? 6 : 4;
  const topMoves = selectTopK(candidates, (pt) => getGomokuScore(board, pt.x, pt.y, player, opColor, true), searchCount);

  let bestMove: Point | null = null;
  let bestVal = -Infinity;

  for (const move of topMoves) {
    board[move.y][move.x] = { color: player, x: move.x, y: move.y, id: 'sim' };
    const val = minimaxGomoku(board, depth - 1, -Infinity, Infinity, false, player, move);
    board[move.y][move.x] = null;
    const bias = (10 - (Math.abs(move.x - size / 2) + Math.abs(move.y - size / 2))) * 10;
    const finalVal = val + bias;
    if (finalVal > bestVal) {
      bestVal = finalVal;
      bestMove = move;
    }
  }
  return bestMove ?? candidates[0];
};

export const calculateGomokuWinRate = (board: BoardState): number => {
  const size = board.length;
  let maxBlackThreat = 0;
  let maxWhiteThreat = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!board[y][x]) {
        const bVal = getGomokuShapeScore(board, x, y, 'black');
        if (bVal > maxBlackThreat) maxBlackThreat = bVal;
        const wVal = getGomokuShapeScore(board, x, y, 'white');
        if (wVal > maxWhiteThreat) maxWhiteThreat = wVal;
      }
    }
  }
  if (maxBlackThreat >= GOMOKU_SCORES.WIN) return 100;
  if (maxWhiteThreat >= GOMOKU_SCORES.WIN) return 0;
  if (maxBlackThreat >= GOMOKU_SCORES.OPEN_4) return 99;
  if (maxWhiteThreat >= GOMOKU_SCORES.OPEN_4) return 1;
  const diff = maxBlackThreat - maxWhiteThreat;
  const k = 0.00002;
  return (1 / (1 + Math.exp(-k * diff))) * 100;
};
