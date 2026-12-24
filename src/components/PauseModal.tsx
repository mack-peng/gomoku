import { pressHandlers } from '../utils/press';

interface PauseModalProps {
  open: boolean;
  modeText: string;
  moves: number;
  seconds: number;
  onContinue: () => void;
  onRestart: () => void;
  onHome: () => void;
}

const formatDuration = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export const PauseModal = ({ open, modeText, moves, seconds, onContinue, onRestart, onHome }: PauseModalProps) => {
  if (!open) return null;

  return (
    <div
      className="fixed top-0 right-0 bottom-0 left-0 z-40 flex items-center justify-center bg-[#5c4033]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="对局暂停"
    >
      <div className="fade-in w-full max-w-[342px] rounded-[28px] border-4 border-[#5c4033] bg-[#fcf6ea] px-6 pb-5 pt-6 text-center shadow-2xl">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#b89355] bg-[#e3c086]">
          <span className="flex space-x-2">
            <span className="block h-6 w-2 rounded bg-[#5c4033]" />
            <span className="block h-6 w-2 rounded bg-[#5c4033]" />
          </span>
        </div>
        <h2 className="mt-3 text-2xl font-black text-[#5c4033]">对局暂停</h2>
        <p className="mt-1 text-xs text-[#8c6b38]">对局进度已保留，回来接着下</p>
        <div className="mx-auto mt-3 inline-flex rounded-full border border-[#e3c086] bg-[#f7e7ce] px-4 py-1 text-[11px] font-bold text-[#8c6b38]">
          {modeText} · 第 {moves + 1} 手 · {formatDuration(seconds)}
        </div>

        <button
          type="button"
          className="btn-retro mt-5 h-14 w-full rounded-2xl border-[#5c4033] bg-[#8c6b38] text-base font-black text-[#fcf6ea]"
          {...pressHandlers(onContinue)}
        >
          继续对局
        </button>
        <button
          type="button"
          className="btn-retro mt-3 h-12 w-full rounded-2xl border-[#b89355] bg-[#e3c086] text-[13px] font-black text-[#5c4033]"
          {...pressHandlers(onRestart)}
        >
          重新开始
        </button>
        <button
          type="button"
          className="btn-retro mt-3 h-12 w-full rounded-2xl border-[#cba367] bg-[#fcf6ea] text-[13px] font-black text-[#5c4033]"
          {...pressHandlers(onHome)}
        >
          回到首页
        </button>
        <p className="mt-3 text-[10px] text-[#8c6b38]">暂停后不再保持屏幕常亮，继续对局会恢复</p>
      </div>
    </div>
  );
};
