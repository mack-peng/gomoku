import type { Difficulty, GameSettings, Player } from '../types';
import { pressHandlers } from '../utils/press';
import { BOARD_THEMES, STONE_THEMES } from '../utils/themes';

interface SettingsModalProps {
  open: boolean;
  settings: GameSettings;
  onChange: (patch: Partial<GameSettings>) => void;
  onClose: () => void;
}

const Segment = ({ options, value, onChange }: { options: { value: string; label: string }[]; value: string; onChange: (v: string) => void }) => (
  <div className="inset-track relative flex h-9 items-center rounded-xl p-1">
    {options.map((opt) => (
      <button
        key={opt.value}
        type="button"
        onClick={() => onChange(opt.value)}
        aria-pressed={value === opt.value}
        className={`relative z-10 flex-1 rounded-lg py-1 text-xs font-bold transition-colors ${
          value === opt.value ? 'slider-block' : 'text-[#8c6b38]'
        }`}
      >
        {opt.label}
      </button>
    ))}
  </div>
);

const Toggle = ({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    className="flex items-center justify-between py-1 text-xs font-bold text-[#5c4033]"
    aria-pressed={checked}
  >
    <span>{label}</span>
    <span className={`relative inline-flex h-6 w-11 items-center rounded-full border transition-colors ${checked ? 'border-[#5c4033] bg-[#8c6b38]' : 'border-[#cba367] bg-[#d4b483]'}`}>
      <span className={`absolute h-5 w-5 rounded-full border border-[#cba367] bg-[#fcf6ea] transition-all ${checked ? 'left-[22px]' : 'left-[2px]'}`} />
    </span>
  </button>
);

export const SettingsModal = ({ open, settings, onChange, onClose }: SettingsModalProps) => {
  if (!open) return null;

  return (
    <div
      className="fixed top-0 right-0 bottom-0 left-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="设置"
      style={{ paddingTop: 'var(--content-top, 104px)' }}
    >
      <div
        className="fade-in flex w-full max-w-[420px] flex-col overflow-hidden rounded-3xl border-4 border-[#cba367] bg-[#f7e7ce] shadow-2xl"
        style={{ maxHeight: 'calc(100vh - var(--content-top, 104px) - 24px)' }}
      >
        <div className="flex items-center justify-between bg-[#f7e7ce] px-4 py-3">
          <button type="button" onClick={onClose} aria-label="关闭设置" className="btn-retro flex h-9 w-9 items-center justify-center rounded-xl border-[#cba367] bg-[#fcf6ea] text-lg font-bold text-[#5c4033]">
            ×
          </button>
          <h2 className="text-base font-black text-[#5c4033]">设置</h2>
          <span className="w-9" />
        </div>

        <div className="custom-scrollbar flex-1 overflow-y-auto px-4 pb-4">
          <section className="mb-3 rounded-2xl border-2 border-[#e3c086] bg-[#fcf6ea] p-4">
            <h3 className="mb-3 text-sm font-black text-[#5c4033]">对局偏好</h3>
            <div className="mb-3 flex items-center space-x-3">
              <span className="w-12 text-xs text-[#8c6b38]">难度</span>
              <div className="flex-1">
                <Segment
                  options={[
                    { value: 'Easy', label: '轻松' },
                    { value: 'Medium', label: '认真' },
                    { value: 'Hard', label: '困难' },
                  ]}
                  value={settings.difficulty}
                  onChange={(v) => onChange({ difficulty: v as Difficulty })}
                />
              </div>
            </div>
            <div className="mb-3 flex items-center space-x-3">
              <span className="w-12 text-xs text-[#8c6b38]">执子</span>
              <div className="flex-1">
                <Segment
                  options={[
                    { value: 'black', label: '执黑先手' },
                    { value: 'white', label: '执白后手' },
                  ]}
                  value={settings.userColor}
                  onChange={(v) => onChange({ userColor: v as Player })}
                />
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <span className="w-12 text-xs text-[#8c6b38]">棋盘</span>
              <div className="flex-1 rounded-lg border border-[#cba367] bg-[#e6d5b8] px-3 py-2 text-center text-xs font-bold text-[#8c6b38]">
                15 × 15 · 自由规则（固定）
              </div>
            </div>
          </section>

          <section className="mb-3 rounded-2xl border-2 border-[#e3c086] bg-[#fcf6ea] p-4">
            <h3 className="mb-3 text-sm font-black text-[#5c4033]">外观主题</h3>
            <div className="mb-3 grid grid-cols-2 gap-3">
              {Object.values(BOARD_THEMES).map((theme) => {
                const active = settings.boardSkin === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => onChange({ boardSkin: theme.id })}
                    className="text-left"
                    aria-pressed={active}
                  >
                    <span
                      className={`relative flex h-14 items-center justify-center rounded-2xl border-2 ${active ? 'border-[#5c4033]' : 'border-[#cba367]'}`}
                      style={{ background: theme.background }}
                    >
                      <span className="w-16 border-t border-b" style={{ borderColor: theme.lineColor }}>
                        <span className="mx-auto my-2 block h-px w-full" style={{ background: theme.lineColor }} />
                      </span>
                      {active && (
                        <span className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-[#5c4033] text-[9px] font-bold text-[#fcf6ea]">✓</span>
                      )}
                    </span>
                    <span className={`mt-1.5 block text-center text-[11px] font-bold ${active ? 'text-[#5c4033]' : 'text-[#8c6b38]'}`}>{theme.name}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center space-x-3">
              <span className="w-12 text-xs text-[#8c6b38]">皮肤</span>
              <div className="grid flex-1 grid-cols-2 gap-2">
                {Object.values(STONE_THEMES).map((theme) => {
                  const active = settings.stoneSkin === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => onChange({ stoneSkin: theme.id })}
                      className={`relative flex h-12 items-center space-x-1.5 rounded-xl border-2 px-2 text-[10px] font-bold ${active ? 'border-[#5c4033] bg-[#f7e7ce] text-[#5c4033]' : 'border-[#cba367] bg-[#fcf6ea] text-[#8c6b38]'}`}
                      aria-pressed={active}
                    >
                      <span className="h-5 w-5 rounded-full border" style={{ background: theme.blackColor, borderColor: theme.blackBorder }} />
                      <span className="h-5 w-5 rounded-full border" style={{ background: theme.whiteColor, borderColor: theme.whiteBorder }} />
                      <span>{theme.name}</span>
                      {active && <span className="absolute right-1.5 top-1 text-[9px]">✓</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="mb-3 rounded-2xl border-2 border-[#e3c086] bg-[#fcf6ea] p-4">
            <h3 className="mb-3 text-sm font-black text-[#5c4033]">显示与体验</h3>
            <div className="mb-3 flex items-center space-x-3">
              <span className="w-12 text-xs text-[#8c6b38]">音量</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.volume}
                onChange={(e) => onChange({ volume: Number(e.target.value) })}
                aria-label="音量"
                className="cute-range flex-1"
              />
              <span className="w-9 text-right text-xs font-bold text-[#5c4033]">{Math.round(settings.volume * 100)}%</span>
            </div>
            <div className="grid grid-cols-2 gap-x-6">
              <Toggle checked={settings.muted} onChange={(v) => onChange({ muted: v })} label="静音" />
              <Toggle checked={settings.bgmEnabled} onChange={(v) => onChange({ bgmEnabled: v })} label="背景音乐" />
              <Toggle checked={settings.showCoordinates} onChange={(v) => onChange({ showCoordinates: v })} label="显示坐标" />
              <Toggle checked={settings.showWinRate} onChange={(v) => onChange({ showWinRate: v })} label="显示胜率条" />
              <Toggle checked={settings.haptics} onChange={(v) => onChange({ haptics: v })} label="触感反馈" />
            </div>
          </section>

          <button type="button" className="btn-retro h-12 w-full rounded-xl border-[#5c4033] bg-[#8c6b38] text-sm font-black text-[#fcf6ea]" {...pressHandlers(onClose)}>
            完成
          </button>
          <p className="mt-2 text-center text-[10px] text-[#8c6b38]">修改即时生效并保存到小工具存储</p>
        </div>
      </div>
    </div>
  );
};
