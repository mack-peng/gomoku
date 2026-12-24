import { useCallback, useRef, useState } from 'react';
import type { Difficulty, GameMode, GameResult, Player } from '../types';
import { pressHandlers } from '../utils/press';
import { commentResultCard, postResultNote, saveResultCard, shareResultCard } from '../xhs/platform';
import { renderShareCard } from '../xhs/shareCard';
import { StoneFace } from './StoneFace';

interface ResultScreenProps {
  result: GameResult;
  mode: GameMode;
  difficulty: Difficulty;
  userColor: Player;
  bestStreak: number;
  onRestart: () => void;
  onHome: () => void;
  onViewBoard: () => void;
  onToast: (message: string) => void;
}

const DIFF_LABEL: Record<Difficulty, string> = { Easy: '轻松', Medium: '认真', Hard: '困难' };

const formatDuration = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export const ResultScreen = ({
  result,
  mode,
  difficulty,
  userColor,
  bestStreak,
  onRestart,
  onHome,
  onViewBoard,
  onToast,
}: ResultScreenProps) => {
  const [busy, setBusy] = useState<'share' | 'save' | 'note' | 'comment' | null>(null);
  const cardRef = useRef<string | null>(null);

  const winner = result.winner;
  const winnerText = winner === null ? '平局' : winner === 'black' ? '黑方获胜！' : '白方获胜！';
  const winnerShort = winner === null ? '平局' : winner === 'black' ? '黑方获胜' : '白方获胜';
  const modeText = mode === 'PvP' ? '本地双人' : `AI 对战 · ${DIFF_LABEL[difficulty]}`;
  const reasonText = result.reason === 'five' ? `五子连珠 · 共 ${result.moves} 手` : `棋盘已满 · 共 ${result.moves} 手`;
  const timeText = formatDuration(result.seconds);
  const userWon = mode === 'PvAI' && winner !== null ? winner === userColor : null;
  const quote =
    winner === null
      ? '棋盘已满，平分秋色！'
      : mode === 'PvAI'
        ? userWon
          ? difficulty === 'Hard'
            ? '战胜困难 AI，防守大师！'
            : '神来一手，五子连珠！'
          : '就差一手，再战一局！'
        : '神来一手，五子连珠！';
  const stoneColor: Player = winner === 'white' ? 'white' : 'black';

  const getCard = useCallback((): string | null => {
    if (cardRef.current) return cardRef.current;
    cardRef.current = renderShareCard({
      badge: '五子棋 · 战绩分享',
      chip: `${modeText} · ${winnerShort}`,
      headline: winnerText,
      subline: `五子连珠 · 用时 ${timeText}`,
      stats: [
        { label: '本局手数', value: `${result.moves} 手` },
        { label: '本局用时', value: timeText },
        { label: '最高连胜', value: `${bestStreak} 连胜` },
      ],
      quote,
      cta: '来 可爱五子棋 挑战我吧',
      winner,
    });
    return cardRef.current;
  }, [bestStreak, modeText, quote, result.moves, timeText, winner, winnerShort, winnerText]);

  const runAction = async (kind: 'share' | 'save' | 'note' | 'comment') => {
    if (busy) return;
    const dataUrl = getCard();
    if (!dataUrl) {
      onToast('分享图生成失败，请截屏分享');
      return;
    }
    const meta = {
      title: `可爱五子棋 · ${winnerShort}`,
      content: `${modeText} · ${reasonText} · 用时 ${timeText}。${quote} 来 可爱五子棋 挑战我吧～`,
    };
    setBusy(kind);
    try {
      const res =
        kind === 'save'
          ? await saveResultCard(dataUrl)
          : kind === 'note'
            ? await postResultNote(dataUrl, meta)
            : kind === 'comment'
              ? await commentResultCard(dataUrl, `神来一手，五子连珠！${result.moves} 手掌局，来 可爱五子棋 挑战我～`)
              : await shareResultCard(dataUrl, meta);
      onToast(res.message);
    } catch {
      onToast('操作未完成，请稍后重试');
    } finally {
      setBusy(null);
    }
  };

  const actionLabel = (kind: 'share' | 'save' | 'note' | 'comment', idle: string) => (busy === kind ? '处理中…' : idle);
  const actionsDisabled = Boolean(busy);

  return (
    <div
      className="relative min-h-full w-full overflow-hidden bg-[#f7e7ce] text-[#5c4033]"
      style={{ paddingTop: 'var(--content-top, 104px)' }}
    >
      <div className="pointer-events-none absolute -right-10 top-0 h-56 w-56 rounded-full bg-[#e3c086] opacity-25" />
      <div className="relative mx-auto flex min-h-full w-full max-w-[430px] flex-col px-4 pb-5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            aria-label="查看棋盘"
            className="btn-retro flex h-11 w-11 items-center justify-center rounded-[15px] border-2 border-[#cba367] bg-[#fcf6ea] text-[11px] font-black text-[#5c4033]"
            {...pressHandlers(onViewBoard)}
          >
            棋盘
          </button>
          <h2 className="text-[15px] font-black text-[#5c4033]">对局结束</h2>
          <span className="h-11 w-11" />
        </div>

        <div className="relative mx-auto mt-3 flex h-24 w-24 items-center justify-center">
          <span className="absolute -right-1 -top-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#5c4033] bg-[#d9a441] text-sm font-black text-[#fcf6ea]">
            ★
          </span>
          <svg viewBox="0 0 96 96" className="h-24 w-24 drop-shadow-md" aria-hidden="true">
            <circle
              cx="48"
              cy="48"
              r="46"
              fill={stoneColor === 'white' ? '#f5f0e6' : '#2a2a2a'}
              stroke={stoneColor === 'white' ? '#d8cbb6' : '#111111'}
              strokeWidth="2"
            />
            <StoneFace cx={48} cy={48} r={46} color={stoneColor} mood="happy" />
          </svg>
        </div>

        <h1 className="mt-3 text-center text-[32px] font-black leading-tight text-[#5c4033]" aria-live="polite">
          {winnerText}
        </h1>
        <div className="mx-auto mt-2 inline-flex rounded-full border border-[#e3c086] bg-[#f7e7ce] px-4 py-1 text-[11px] font-bold text-[#8c6b38]">
          {reasonText}
        </div>
        <p className="mt-2 text-center text-[13px] font-bold text-[#8c6b38]">{quote}</p>

        <div className="mt-4 grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-[#cba367] bg-[#fcf6ea] py-2.5 text-center">
            <div className="text-[10px] text-[#8c6b38]">本局手数</div>
            <div className="text-lg font-black leading-tight text-[#5c4033]">{result.moves} 手</div>
          </div>
          <div className="rounded-2xl border border-[#cba367] bg-[#fcf6ea] py-2.5 text-center">
            <div className="text-[10px] text-[#8c6b38]">本局用时</div>
            <div className="text-lg font-black leading-tight text-[#5c4033]">{timeText}</div>
          </div>
          <div className="rounded-2xl border border-[#cba367] bg-[#fcf6ea] py-2.5 text-center">
            <div className="text-[10px] text-[#8c6b38]">最高连胜</div>
            <div className="text-lg font-black leading-tight text-[#5c4033]">{bestStreak} 连胜</div>
          </div>
        </div>

        <button
          type="button"
          className="btn-retro mt-5 h-14 w-full rounded-2xl border-[#5c4033] bg-[#8c6b38] text-base font-black text-[#fcf6ea]"
          {...pressHandlers(onRestart)}
        >
          再来一局
        </button>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <button
            type="button"
            className="btn-retro h-12 rounded-xl border-[#cba367] bg-[#fcf6ea] text-[13px] font-black text-[#5c4033]"
            {...pressHandlers(onHome)}
          >
            回到首页
          </button>
          <button
            type="button"
            disabled={actionsDisabled}
            onClick={() => void runAction('share')}
            className="btn-retro h-12 rounded-xl border-[#b89355] bg-[#e3c086] text-[13px] font-black text-[#5c4033] disabled:opacity-60"
          >
            {actionLabel('share', '分享战绩图')}
          </button>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={actionsDisabled}
            onClick={() => void runAction('save')}
            className="btn-retro h-10 rounded-xl border border-[#cba367] bg-[#fcf6ea] text-[11px] font-black text-[#5c4033] disabled:opacity-60"
          >
            {actionLabel('save', '保存图片')}
          </button>
          <button
            type="button"
            disabled={actionsDisabled}
            onClick={() => void runAction('note')}
            className="btn-retro h-10 rounded-xl border border-[#cba367] bg-[#fcf6ea] text-[11px] font-black text-[#5c4033] disabled:opacity-60"
          >
            {actionLabel('note', '发笔记')}
          </button>
          <button
            type="button"
            disabled={actionsDisabled}
            onClick={() => void runAction('comment')}
            className="btn-retro h-10 rounded-xl border border-[#cba367] bg-[#fcf6ea] text-[11px] font-black text-[#5c4033] disabled:opacity-60"
          >
            {actionLabel('comment', '评论晒图')}
          </button>
        </div>
        <p className="mt-2 text-center text-[10px] text-[#8c6b38]">分享 / 保存 / 评论均由你主动点击触发</p>
      </div>
    </div>
  );
};
