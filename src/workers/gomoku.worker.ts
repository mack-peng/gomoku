import { getAIMove } from '../core/gomokuLogic';
import type { BoardState, Difficulty, Player } from '../types';

type ComputeMessage = {
  type: 'compute';
  payload: {
    requestId: number;
    board: BoardState;
    player: Player;
    difficulty: Difficulty;
  };
};

self.onmessage = (event: MessageEvent<ComputeMessage>) => {
  const msg = event.data;
  if (!msg || msg.type !== 'compute') return;
  const { requestId, board, player, difficulty } = msg.payload;
  try {
    const boardCopy = board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
    const move = getAIMove(boardCopy, player, difficulty);
    self.postMessage({ type: 'result', requestId, move });
  } catch (err) {
    self.postMessage({ type: 'error', requestId, message: err instanceof Error ? err.message : 'AI error' });
  }
};
