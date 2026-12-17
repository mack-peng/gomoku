import { createBoard, findWinningLine, getAIMove } from '../src/core/gomokuLogic';
import type { BoardState } from '../src/types';

const place = (board: BoardState, x: number, y: number, color: 'black' | 'white') => {
  board[y][x] = { color, x, y, id: `${color}-${x}-${y}` };
};

let failures = 0;
const check = (name: string, ok: boolean, detail?: unknown) => {
  if (ok) {
    console.log('SUCCESS:', name);
  } else {
    failures++;
    console.log('FAILURE:', name, detail ?? '');
  }
};

// Scenario 1: block open three
{
  const board = createBoard(15);
  place(board, 7, 7, 'black');
  place(board, 8, 7, 'black');
  place(board, 9, 7, 'black');
  const move = getAIMove(board, 'white', 'Hard');
  check(
    'AI blocks open three',
    Boolean(move && move.y === 7 && (move.x === 6 || move.x === 10)),
    move
  );
}

// Scenario 2: complete five
{
  const board = createBoard(15);
  place(board, 7, 7, 'white');
  place(board, 8, 7, 'white');
  place(board, 9, 7, 'white');
  place(board, 10, 7, 'white');
  const move = getAIMove(board, 'white', 'Hard');
  check(
    'AI finds winning move',
    Boolean(move && move.y === 7 && (move.x === 6 || move.x === 11)),
    move
  );
}

// Scenario 3: win line detection across directions
{
  const board = createBoard(15);
  for (let i = 0; i < 5; i++) place(board, 3 + i, 3 + i, 'black');
  const line = findWinningLine(board, { x: 5, y: 5 });
  check('findWinningLine diagonal', Boolean(line && line.length === 5), line);

  const board2 = createBoard(15);
  for (let i = 0; i < 5; i++) place(board2, 11, 2 + i, 'white');
  const line2 = findWinningLine(board2, { x: 11, y: 4 });
  check('findWinningLine vertical', Boolean(line2 && line2.length === 5), line2);

  const board3 = createBoard(15);
  for (let i = 0; i < 4; i++) place(board3, 2, 2 + i, 'black');
  const noLine = findWinningLine(board3, { x: 2, y: 3 });
  check('no win for four', noLine === null, noLine);
}

if (failures > 0) {
  console.error(`${failures} check(s) failed`);
  process.exit(1);
}
console.log('All Gomoku checks passed');
