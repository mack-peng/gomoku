import type { GameResult, Player } from '../types';
import { StoneFace } from './StoneFace';

interface EndGameModalProps {
  result: GameResult;
  userColor: Player;
  isPvP: boolean;
  visible: boolean;
  onRestart: () => void;
  onViewBoard: () => void;
  onShare: () => void;
}

export const EndGameModal = ({ result, userColor, isPvP, visible, onRestart, onViewBoard, onShare }: EndGameModalProps) => {
  if (!visible) return null;
  const winner = result.winner;
  const title = winner ? (winner === 'black' ? '黑方获胜！' : '白方获胜！') : '平局';
  const reason = result.reason === 'five' ? `五子连珠 · 共 ${result.moves} 手` : '棋盘已满';
  const minutes = Math.floor(result.seconds / 60);
  const seconds = result.seconds % 60;
  const timeText = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  const playerWon = !isPvP && winner === userColor;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#5c4033]/40 p-4 backdrop-blur-[2px]">
      <div className="fade-in relative w-full max-w-[320px] rounded-[28px] border-[5px] border-[#5c4033] bg-[#fcf6ea] px-5 pb-5 pt-6 text-center shadow-2xl">
        <div className="relative mx-auto mb-4 h-20 w-20 rounded-full shadow-md">
          <svg viewBox="0 0 80 80" className="h-full w-full">
            <circle cx="40" cy="40" r="38" fill={winner === 'white' ? '#f5f0e6' : '#2a2a2a'} stroke={winner === 'white' ? '#d8cbb6' : '#111'} strokeWidth="2" />
            <StoneFace cx={40} cy={40} r={38} color={winner === 'white' ? 'white' : 'black'} mood={winner ? 'happy' : 'neutral'} />
          </svg>
          <span className="absolute -right-2 -top-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#fcf6ea] bg-[#d9a441] text-sm font-black text-[#fcf6ea]">★</span>
        </div>
        <h2 className="text-2xl font-black text-[#5c4033]">{title}</h2>
        <div className="mx-auto mt-3 inline-flex rounded-full border border-[#e3c086] bg-[#f7e7ce] px-4 py-1 text-xs font-bold text-[#8c6b38]">{reason}</div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-[#e3c086] bg-[#f7e7ce] py-2.5">
            <div className="text-[10px] text-[#8c6b38]">本局手数</div>
            <div className="text-xl font-black text-[#5c4033]">{result.moves} 手</div>
          </div>
          <div className="rounded-2xl border border-[#e3c086] bg-[#f7e7ce] py-2.5">
            <div className="text-[10px] text-[#8c6b38]">本局用时</div>
            <div className="text-xl font-black text-[#5c4033]">{timeText}</div>
          </div>
        </div>

        {!isPvP && (
          <p className="mt-2 text-[11px] font-bold text-[#8c6b38]">{playerWon ? '漂亮的一局！' : '再接再厉，下一局赢回来！'}</p>
        )}

        <button type="button" onClick={onRestart} className="btn-retro mt-4 h-12 w-full rounded-xl border-[#5c4033] bg-[#8c6b38] text-base font-black text-[#fcf6ea]">
          再来一局
        </button>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={onShare} className="btn-retro h-11 rounded-xl border-[#b89355] bg-[#e3c086] text-xs font-black text-[#5c4033]">
            分享战绩
          </button>
          <button type="button" onClick={onViewBoard} className="btn-retro h-11 rounded-xl border-[#cba367] bg-[#fcf6ea] text-xs font-black text-[#5c4033]">
            查看棋盘
          </button>
        </div>
        <p className="mt-3 text-[10px] text-[#8c6b38]">查看棋盘时禁止继续落子</p>
      </div>
    </div>
  );
};
