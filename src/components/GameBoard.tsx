import { useMemo } from 'react';
import type { BoardState, GameSettings, Point, Stone } from '../types';
import { BOARD_THEMES, STONE_THEMES } from '../utils/themes';
import { StoneFace, type FaceMood } from './StoneFace';

interface GameBoardProps {
  board: BoardState;
  lastMove: Point | null;
  winningLine: Point[] | null;
  winner: 'black' | 'white' | null;
  settings: GameSettings;
  disabled: boolean;
  thinking: boolean;
  onPlace: (x: number, y: number) => void;
}

const SIZE = 15;
const VIEW = 500;
const PAD = 38;
const STEP = (VIEW - PAD * 2) / (SIZE - 1);
const RAD = STEP * 0.44;
const STARS: [number, number][] = [
  [3, 3],
  [3, 11],
  [7, 7],
  [11, 3],
  [11, 11],
];

const COL_LABELS = 'ABCDEFGHIJKLMNO'.split('');

export const GameBoard = ({ board, lastMove, winningLine, winner, settings, disabled, thinking, onPlace }: GameBoardProps) => {
  const theme = BOARD_THEMES[settings.boardSkin];
  const stoneTheme = STONE_THEMES[settings.stoneSkin];

  const stones = useMemo(() => {
    const list: Stone[] = [];
    board.forEach((row) => row.forEach((s) => s && list.push(s)));
    return list;
  }, [board]);

  const gridPath = useMemo(() => {
    let d = '';
    for (let i = 0; i < SIZE; i++) {
      const p = PAD + i * STEP;
      d += `M ${p} ${PAD} L ${p} ${VIEW - PAD} M ${PAD} ${p} L ${VIEW - PAD} ${p} `;
    }
    return d;
  }, []);

  const winSet = useMemo(() => new Set((winningLine ?? []).map((p) => `${p.x},${p.y}`)), [winningLine]);

  const handleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (disabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * VIEW;
    const py = ((e.clientY - rect.top) / rect.height) * VIEW;
    const gx = Math.round((px - PAD) / STEP);
    const gy = Math.round((py - PAD) / STEP);
    if (gx < 0 || gx >= SIZE || gy < 0 || gy >= SIZE) return;
    const dx = px - (PAD + gx * STEP);
    const dy = py - (PAD + gy * STEP);
    if (Math.hypot(dx, dy) > STEP * 0.62) return;
    onPlace(gx, gy);
  };

  const getMood = (stone: Stone): FaceMood => {
    if (winner) return winner === stone.color ? 'happy' : 'worried';
    return 'happy';
  };

  return (
    <div
      className="relative mx-auto w-full max-w-[560px] select-none"
      style={{ aspectRatio: '1 / 1' }}
    >
      <svg
        viewBox={`0 0 ${VIEW} ${VIEW}`}
        className="h-full w-full touch-none rounded-[20px] shadow-xl"
        style={{ border: `4px solid ${theme.borderColor}`, background: theme.background }}
        onClick={handleClick}
        role="img"
        aria-label="五子棋棋盘"
      >
        <defs>
          <radialGradient id="gomoku-black" cx="32%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#505050" />
            <stop offset="100%" stopColor={stoneTheme.blackColor} />
          </radialGradient>
          <radialGradient id="gomoku-white" cx="34%" cy="32%" r="70%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor={stoneTheme.whiteColor} />
          </radialGradient>
          <filter id="stone-shadow" x="-30%" y="-30%" width="170%" height="170%">
            <feDropShadow dx="1.5" dy="2.5" stdDeviation="1.8" floodColor="#5c4033" floodOpacity="0.35" />
          </filter>
        </defs>

        <rect x="0" y="0" width={VIEW} height={VIEW} fill={theme.background} />
        <path d={gridPath} stroke={theme.lineColor} strokeWidth={1.6} opacity={0.82} fill="none" />

        {settings.showCoordinates &&
          Array.from({ length: SIZE }).map((_, i) => {
            const p = PAD + i * STEP;
            return (
              <g key={i} fill={theme.labelColor} fontSize={12} fontWeight={700} opacity={0.8}>
                <text x={p} y={PAD - 16} textAnchor="middle">{COL_LABELS[i]}</text>
                <text x={PAD - 18} y={p + 4} textAnchor="end">{SIZE - i}</text>
              </g>
            );
          })}

        {STARS.map(([sx, sy]) => (
          <circle key={`${sx}-${sy}`} cx={PAD + sx * STEP} cy={PAD + sy * STEP} r={RAD * 0.2} fill={theme.starPointColor} />
        ))}

        {winningLine && winningLine.length >= 2 && (
          <line
            x1={PAD + winningLine[0].x * STEP}
            y1={PAD + winningLine[0].y * STEP}
            x2={PAD + winningLine[winningLine.length - 1].x * STEP}
            y2={PAD + winningLine[winningLine.length - 1].y * STEP}
            stroke="#FFD45E"
            strokeWidth={RAD * 0.75}
            strokeLinecap="round"
            opacity={0.55}
            style={{ pointerEvents: 'none' }}
          />
        )}

        {stones.map((stone) => {
          const cx = PAD + stone.x * STEP;
          const cy = PAD + stone.y * STEP;
          const isBlack = stone.color === 'black';
          const isWin = winSet.has(`${stone.x},${stone.y}`);
          return (
            <g key={stone.id} filter="url(#stone-shadow)">
              <circle
                className="stone-enter"
                cx={cx}
                cy={cy}
                r={RAD}
                fill={isBlack ? 'url(#gomoku-black)' : 'url(#gomoku-white)'}
                stroke={isBlack ? stoneTheme.blackBorder : stoneTheme.whiteBorder}
                strokeWidth={1}
              />
              {settings.stoneSkin === 'classic' && (
                <ellipse cx={cx - RAD * 0.3} cy={cy - RAD * 0.36} rx={RAD * 0.3} ry={RAD * 0.16} fill="#ffffff" opacity={isBlack ? 0.22 : 0.7} />
              )}
              <StoneFace cx={cx} cy={cy} r={RAD} color={stone.color} mood={getMood(stone)} />
              {isWin && (
                <circle cx={cx} cy={cy} r={RAD + 3} fill="none" stroke="#FFD45E" strokeWidth={2.5} opacity={0.9} />
              )}
            </g>
          );
        })}

        {lastMove && board[lastMove.y]?.[lastMove.x] && !winningLine && (
          <circle
            cx={PAD + lastMove.x * STEP + RAD * 0.48}
            cy={PAD + lastMove.y * STEP - RAD * 0.8}
            r={RAD * 0.28}
            fill="#e2564b"
            stroke="#fcf6ea"
            strokeWidth={1.2}
            style={{ pointerEvents: 'none' }}
          />
        )}

        {thinking && (
          <g style={{ pointerEvents: 'none' }}>
            <rect x={VIEW - 190} y={PAD + 6} width={150} height={54} rx={27} fill="#fcf6ea" stroke={theme.borderColor} strokeWidth={2} />
            <circle cx={VIEW - 150} cy={PAD + 28} r={5} fill="#8c6b38">
              <animate attributeName="opacity" values="0.3;1;0.3" dur="1s" repeatCount="indefinite" />
            </circle>
            <circle cx={VIEW - 126} cy={PAD + 28} r={5} fill="#8c6b38">
              <animate attributeName="opacity" values="0.3;1;0.3" dur="1s" begin="0.2s" repeatCount="indefinite" />
            </circle>
            <circle cx={VIEW - 102} cy={PAD + 28} r={5} fill="#8c6b38">
              <animate attributeName="opacity" values="0.3;1;0.3" dur="1s" begin="0.4s" repeatCount="indefinite" />
            </circle>
          </g>
        )}

        {disabled && !thinking && (
          <rect x={0} y={0} width={VIEW} height={VIEW} fill="#fcf6ea" opacity={0.06} style={{ pointerEvents: 'none' }} />
        )}
      </svg>
    </div>
  );
};
