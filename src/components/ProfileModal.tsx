import { useState } from 'react';
import type { AchievementDef, ProfileData } from '../types';
import { saveResultCard, shareResultCard } from '../xhs/platform';
import { renderShareCard } from '../xhs/shareCard';

interface ProfileModalProps {
  open: boolean;
  profile: ProfileData;
  achievements: AchievementDef[];
  onClose: () => void;
  onToast: (message: string) => void;
}

export const ProfileModal = ({ open, profile, achievements, onClose, onToast }: ProfileModalProps) => {
  const [busy, setBusy] = useState<'save' | 'share' | null>(null);
  if (!open) return null;

  const winRate = profile.games > 0 ? Math.round((profile.wins / profile.games) * 100) : 0;
  const unlocked = new Set(profile.unlocked);

  const runAction = async (kind: 'save' | 'share') => {
    if (busy) return;
    const dataUrl = renderShareCard({
      badge: '五子棋 · 战绩分享',
      chip: '本地棋手 · 战绩与成就',
      headline: profile.games > 0 ? `${winRate}% 胜率` : '还没开局',
      subline: `对战 ${profile.games} 局 · 最高连胜 ${profile.bestStreak}`,
      stats: [
        { label: '对局', value: `${profile.games}` },
        { label: '胜率', value: `${winRate}%` },
        { label: '最高连胜', value: `${profile.bestStreak}` },
      ],
      quote: profile.lastReport ? '下一局，继续连珠！' : '来下一局五子棋吧',
      cta: '来 可爱五子棋 挑战我吧',
    });
    if (!dataUrl) {
      onToast('战绩图生成失败，请稍后再试');
      return;
    }
    setBusy(kind);
    try {
      const res =
        kind === 'save'
          ? await saveResultCard(dataUrl)
          : await shareResultCard(dataUrl, {
              title: '可爱五子棋 · 我的战绩',
              content: `${profile.lastReport ?? `对战 ${profile.games} 局 · 胜率 ${winRate}% · 最高连胜 ${profile.bestStreak}`} 来 可爱五子棋 挑战我吧～`,
            });
      onToast(res.message);
    } catch {
      onToast('操作未完成，请稍后重试');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      className="fixed top-0 right-0 bottom-0 left-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="战绩与成就"
      style={{ paddingTop: 'var(--content-top, 104px)' }}
    >
      <div
        className="fade-in flex w-full max-w-[400px] flex-col overflow-hidden rounded-3xl border-4 border-[#cba367] bg-[#f7e7ce] shadow-2xl"
        style={{ maxHeight: 'calc(100vh - var(--content-top, 104px) - 24px)' }}
      >
        <div className="flex items-center justify-between px-4 py-3">
          <button type="button" onClick={onClose} aria-label="返回" className="btn-retro flex h-9 w-9 items-center justify-center rounded-xl border-[#cba367] bg-[#fcf6ea] text-lg font-bold text-[#5c4033]">
            ‹
          </button>
          <h2 className="text-base font-black text-[#5c4033]">战绩与成就</h2>
          <span className="w-9" />
        </div>

        <div className="custom-scrollbar flex-1 overflow-y-auto px-4 pb-5">
          <div className="rounded-[22px] border-b-4 border-[#5c4033] bg-[#5d4037] p-4 text-[#fcf6ea]">
            <div className="flex items-center space-x-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#fcf6ea]">
                <svg viewBox="0 0 48 48" className="h-10 w-10">
                  <circle cx="24" cy="24" r="22" fill="#2a2a2a" />
                  <circle cx="16" cy="22" r="1.6" fill="#fcf6ea" />
                  <circle cx="32" cy="22" r="1.6" fill="#fcf6ea" />
                  <path d="M17 29 Q24 35 31 29" fill="none" stroke="#fcf6ea" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </div>
              <div>
                <div className="text-lg font-black">本地棋手</div>
                <div className="text-[11px] opacity-75">战绩仅保存在小工具存储</div>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-3 text-center">
              <div>
                <div className="text-xl font-black">{profile.games}</div>
                <div className="text-[10px] opacity-75">对局</div>
              </div>
              <div>
                <div className="text-xl font-black">{winRate}%</div>
                <div className="text-[10px] opacity-75">胜率</div>
              </div>
              <div>
                <div className="text-xl font-black">{profile.bestStreak}</div>
                <div className="text-[10px] opacity-75">最高连胜</div>
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <h3 className="text-sm font-black text-[#5c4033]">成就徽章</h3>
            <span className="text-[11px] font-bold text-[#8c6b38]">{profile.unlocked.length} / {achievements.length} 已解锁</span>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2.5">
            {achievements.map((ach) => {
              const done = unlocked.has(ach.id);
              return (
                <div
                  key={ach.id}
                  className={`relative rounded-2xl border-2 p-2.5 ${done ? 'border-[#d9a441] bg-[#f7e7ce]' : 'border-[#cba367] bg-[#fcf6ea] opacity-70'}`}
                >
                  <div className={`flex h-8 w-8 items-center justify-center rounded-full border ${done ? 'border-[#d9a441] bg-[#5c4033] text-[#d9a441]' : 'border-[#cba367] bg-[#e6d5b8] text-[#8c6b38]'}`}>
                    <span className="text-xs font-black">{done ? ach.glyph : '锁'}</span>
                  </div>
                  {done && <span className="absolute right-2 top-1.5 text-[10px] font-black text-[#7fa97a]">✓</span>}
                  <div className={`mt-1.5 text-xs font-black ${done ? 'text-[#5c4033]' : 'text-[#8c6b38]'}`}>{ach.name}</div>
                  <div className="text-[10px] text-[#8c6b38]">{ach.description}</div>
                </div>
              );
            })}
          </div>

          <h3 className="mt-4 text-sm font-black text-[#5c4033]">最近战报</h3>
          <div className="mt-2 rounded-2xl border-2 border-[#e3c086] bg-[#fcf6ea] p-3">
            <p className="text-xs font-bold leading-5 text-[#5c4033]">{profile.lastReport ?? '还没有战报，先来一局吧。'}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={() => void runAction('save')}
                className="btn-retro h-11 rounded-xl border-[#cba367] bg-[#fcf6ea] text-xs font-black text-[#5c4033] disabled:opacity-60"
              >
                {busy === 'save' ? '处理中…' : '保存战绩图'}
              </button>
              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={() => void runAction('share')}
                className="btn-retro h-11 rounded-xl border-[#b89355] bg-[#e3c086] text-xs font-black text-[#5c4033] disabled:opacity-60"
              >
                {busy === 'share' ? '处理中…' : '分享战绩'}
              </button>
            </div>
          </div>
          <p className="mt-4 text-center text-[10px] text-[#8c6b38]">本地数据 · 不上传云端 · 无需登录</p>
        </div>
      </div>
    </div>
  );
};
