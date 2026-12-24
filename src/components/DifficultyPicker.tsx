import type { Difficulty } from '../types';
import { pressHandlers } from '../utils/press';

const OPTIONS: { value: Difficulty; label: string; glyph: string; desc: string }[] = [
  { value: 'Easy', label: '轻松', glyph: '轻', desc: '适合新手，落子更随意' },
  { value: 'Medium', label: '认真', glyph: '认', desc: '势均力敌，认真对弈' },
  { value: 'Hard', label: '困难', glyph: '难', desc: '全力防守，棋力拉满' },
];

interface DifficultyPickerProps {
  open: boolean;
  difficulty: Difficulty;
  onPick: (difficulty: Difficulty) => void;
  onClose: () => void;
}

export const DifficultyPicker = ({ open, difficulty, onPick, onClose }: DifficultyPickerProps) => {
  if (!open) return null;

  return (
    <div
      className="fixed top-0 right-0 bottom-0 left-0 z-50 flex items-end justify-center bg-[#5c4033]/55"
      role="dialog"
      aria-modal="true"
      aria-label="选择 AI 难度"
      onClick={onClose}
    >
      <div
        className="fade-in w-full max-w-[390px] rounded-t-[28px] border-4 border-b-0 border-[#5c4033] bg-[#fcf6ea] px-5 pb-8 pt-3 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mx-auto h-1.5 w-12 rounded-full bg-[#cba367]" />
        <h2 className="mt-3 text-center text-[22px] font-black text-[#5c4033]">选择 AI 难度</h2>
        <p className="mt-1 text-center text-xs text-[#8c6b38]">选好难度，马上开局</p>
        <div className="mt-4 space-y-3">
          {OPTIONS.map((opt) => {
            const active = difficulty === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                className={`flex w-full items-center rounded-[18px] border-2 px-4 py-3 text-left ${active ? 'border-[#5c4033] bg-[#f7e7ce]' : 'border-[#cba367] bg-[#fcf6ea]'}`}
                {...pressHandlers(() => onPick(opt.value))}
              >
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-[13px] font-black ${active ? 'border-[#b89355] bg-[#e3c086] text-[#5c4033]' : 'border-[#cba367] bg-[#f7e7ce] text-[#5c4033]'}`}>
                  {opt.glyph}
                </span>
                <span className="ml-3 flex-1">
                  <span className="block text-base font-black text-[#5c4033]">{opt.label}</span>
                  <span className="block text-[11px] text-[#8c6b38]">{opt.desc}</span>
                </span>
                {active && <span className="text-base font-black text-[#5c4033]">✓</span>}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="btn-retro mt-4 h-12 w-full rounded-[14px] border-[#cba367] bg-[#fcf6ea] text-[13px] font-black text-[#5c4033]"
        >
          取消
        </button>
      </div>
    </div>
  );
};
