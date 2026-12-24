import { pressHandlers } from '../utils/press';

interface StartScreenProps {
  onStartPvP: () => void;
  onOpenDifficulty: () => void;
  onOpenSettings: () => void;
  onOpenProfile: () => void;
  onOpenAbout: () => void;
}

const Mascot = ({ color }: { color: 'black' | 'white' }) => {
  const isBlack = color === 'black';
  return (
    <svg viewBox="0 0 88 88" className="mascot-float h-[86px] w-[86px] drop-shadow-md">
      <circle cx="44" cy="44" r="42" fill={isBlack ? '#2a2a2a' : '#f5f0e6'} stroke={isBlack ? '#111' : '#d8cbb6'} strokeWidth="2" />
      <ellipse cx={isBlack ? 30 : 30} cy={isBlack ? 30 : 30} rx="12" ry="7" fill="#fff" opacity={isBlack ? 0.16 : 0.85} />
      <circle cx="32" cy="42" r="4.5" fill={isBlack ? '#fcf6ea' : '#3d2b1f'} />
      <circle cx="56" cy="42" r="4.5" fill={isBlack ? '#fcf6ea' : '#3d2b1f'} />
      <path d="M32 54 Q44 64 56 54" fill="none" stroke={isBlack ? '#fcf6ea' : '#3d2b1f'} strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
};

export const StartScreen = ({ onStartPvP, onOpenDifficulty, onOpenSettings, onOpenProfile, onOpenAbout }: StartScreenProps) => (
  <div
    className="relative flex min-h-full w-full justify-center overflow-hidden bg-[#f7e7ce]"
    style={{ paddingTop: 'var(--content-top, 104px)' }}
  >
    <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#e3c086] opacity-30" />
    <div className="relative flex w-full max-w-[430px] flex-col px-6 pb-5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="设置"
          className="btn-retro flex h-11 w-11 items-center justify-center rounded-2xl border-[#cba367] bg-[#fcf6ea] text-sm font-black text-[#5c4033]"
        >
          设
        </button>
        <div className="text-right">
          <div className="text-xl font-black leading-tight text-[#5c4033]">可爱五子棋</div>
          <div className="text-[11px] text-[#8c6b38]">CuteGomoku</div>
        </div>
      </div>

      <div className="mt-7 flex items-end justify-center">
        <Mascot color="black" />
        <Mascot color="white" />
        <span className="mb-8 ml-2 text-lg font-black text-[#d9a441]">✦</span>
      </div>

      <h1 className="mt-3 text-center text-4xl font-black tracking-wide text-[#5c4033]">可爱五子棋</h1>
      <p className="mt-2 text-center text-sm text-[#8c6b38]">把五颗棋子，连成弯弯的笑脸</p>
      <div className="mx-auto mt-2 rounded-full border border-[#cba367] bg-[#fcf6ea] px-4 py-1 text-[11px] font-bold text-[#8c6b38]">
        15 × 15 · 自由规则 · 五连即胜
      </div>

      <button
        type="button"
        className="btn-retro mt-6 flex h-[74px] w-full items-center space-x-3 rounded-2xl border-[#5c4033] bg-[#8c6b38] px-4 text-left text-[#fcf6ea]"
        {...pressHandlers(onStartPvP)}
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-sm">●</span>
        <span>
          <span className="block text-lg font-black">本地双人</span>
          <span className="block text-[11px] opacity-90">面对面，轮流落子</span>
        </span>
      </button>
      <button
        type="button"
        onClick={onOpenDifficulty}
        className="btn-retro mt-3 flex h-[74px] w-full items-center space-x-3 rounded-2xl border-[#b89355] bg-[#e3c086] px-4 text-left text-[#5c4033]"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#5c4033]/10 text-xs font-black">AI</span>
        <span>
          <span className="block text-lg font-black">AI 对战</span>
          <span className="block text-[11px] text-[#8c6b38]">点击选择难度 · 轻松 / 认真 / 困难</span>
        </span>
      </button>

      <div className="mt-4 grid grid-cols-3 rounded-2xl border-2 border-[#e3c086] bg-[#fcf6ea] px-2 py-2.5 text-center">
        <div>
          <div className="text-sm font-black text-[#5c4033]">黑先白后</div>
          <div className="text-[10px] text-[#8c6b38]">一台设备就能开局</div>
        </div>
        <div>
          <div className="text-sm font-black text-[#5c4033]">落子无悔？可撤销</div>
          <div className="text-[10px] text-[#8c6b38]">误点了也没关系</div>
        </div>
        <div>
          <div className="text-sm font-black text-[#5c4033]">AI 陪你练</div>
          <div className="text-[10px] text-[#8c6b38]">三档难度慢慢来</div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <button
          type="button"
          onClick={onOpenProfile}
          className="btn-retro h-12 rounded-xl border-[#cba367] bg-[#fcf6ea] text-[13px] font-black text-[#5c4033]"
        >
          战绩
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="btn-retro h-12 rounded-xl border-[#cba367] bg-[#fcf6ea] text-[13px] font-black text-[#5c4033]"
        >
          设置
        </button>
        <button
          type="button"
          onClick={onOpenAbout}
          className="btn-retro h-12 rounded-xl border-[#cba367] bg-[#fcf6ea] text-[13px] font-black text-[#5c4033]"
        >
          关于
        </button>
      </div>
    </div>
  </div>
);
