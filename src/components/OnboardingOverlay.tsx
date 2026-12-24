import { useState } from 'react';
import { pressHandlers } from '../utils/press';

const STEPS = [
  { title: '选择你的玩法', lines: ['本地双人：一台设备轮流落子。', 'AI 对战：三档难度，随时练手。'], hint: '点高亮的「AI 对战」选择难度开始第一步。' },
  { title: '落子与连五', lines: ['点击交叉点落子，黑先白后。', '横、竖、斜任一方向连成 5 子即获胜。'], hint: '落子会记住最后一手，连五会金色高亮。' },
  { title: '撤销与再来一局', lines: ['点「撤销上一步」可回到自己的回合。', '终局后可「再来一局」或查看棋盘。'], hint: '设置里还能换主题、皮肤与背景音乐。' },
];

export const OnboardingOverlay = ({ onDone }: { onDone: () => void }) => {
  const [step, setStep] = useState(0);
  const current = STEPS[step];

  const finish = () => {
    onDone();
  };

  const next = () => {
    if (step < STEPS.length - 1) setStep(step + 1);
    else finish();
  };

  return (
    <div
      className="fixed top-0 right-0 bottom-0 left-0 z-30 flex items-end justify-center bg-[#5c4033]/55 p-5 pb-8"
      role="dialog"
      aria-modal="true"
      aria-label="新手引导"
    >
      <div className="fade-in w-full max-w-[360px] rounded-3xl border-2 border-[#e3c086] bg-[#fcf6ea] p-5 shadow-2xl">
        <span className="inline-flex rounded-full bg-[#e3c086] px-3 py-1 text-[10px] font-black text-[#5c4033]">
          新手引导 {step + 1} / 3
        </span>
        <h2 className="mt-3 text-xl font-black text-[#5c4033]">{current.title}</h2>
        {current.lines.map((line) => (
          <p key={line} className="mt-2 text-xs leading-5 text-[#8c6b38]">{line}</p>
        ))}
        <p className="mt-2 text-xs font-bold text-[#5c4033]">{current.hint}</p>
        <div className="mt-4 flex space-x-1.5">
          {STEPS.map((_, i) => (
            <span key={i} className={`rounded-full bg-[#8c6b38] ${i === step ? 'h-3 w-3' : 'h-2 w-2 opacity-50'}`} style={{ alignSelf: 'center' }} />
          ))}
        </div>
        <div className="mt-4 flex space-x-3">
          <button
            type="button"
            className="btn-retro h-11 w-24 rounded-xl border-[#cba367] bg-[#fcf6ea] text-xs font-black text-[#8c6b38]"
            {...pressHandlers(finish)}
          >
            跳过
          </button>
          <button
            type="button"
            className="btn-retro h-11 flex-1 rounded-xl border-[#5c4033] bg-[#8c6b38] text-sm font-black text-[#fcf6ea]"
            {...pressHandlers(next)}
          >
            {step < STEPS.length - 1 ? '下一步' : '开始对局'}
          </button>
        </div>
      </div>
    </div>
  );
};
