import type { Player } from '../types';

export interface ShareCardStat {
  label: string;
  value: string;
}

export interface ShareCardInput {
  badge: string;
  headline: string;
  subline: string;
  chip: string;
  stats: ShareCardStat[];
  quote: string;
  cta: string;
  winner?: Player | null;
}

const WIDTH = 1080;
const HEIGHT = 1440;
const FONT_FAMILY = '"PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';

const COLORS = {
  paper: '#F7E7CE',
  cream: '#FCF6EA',
  wood: '#E3C086',
  edge: '#CBA367',
  brown: '#5C4033',
  muted: '#8C6B38',
  gold: '#D9A441',
  black: '#2A2A2A',
  white: '#F5F0E6',
  whiteBorder: '#D8CBB6',
  faceDark: '#4A3526',
};

const roundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
};

const fitFont = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number, weight: string, baseSize: number): number => {
  let size = baseSize;
  ctx.font = `${weight} ${size}px ${FONT_FAMILY}`;
  while (size > 20 && ctx.measureText(text).width > maxWidth) {
    size -= 4;
    ctx.font = `${weight} ${size}px ${FONT_FAMILY}`;
  }
  return size;
};

const drawCircle = (ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) => {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
};

const drawMascot = (ctx: CanvasRenderingContext2D) => {
  ctx.save();
  ctx.globalAlpha = 0.16;
  drawCircle(ctx, 466, 360, 110, COLORS.brown);
  drawCircle(ctx, 668, 399, 95, COLORS.brown);
  ctx.globalAlpha = 1;

  drawCircle(ctx, 460, 350, 110, COLORS.black);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#111111';
  ctx.beginPath();
  ctx.arc(460, 350, 109, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(421, 290, 33, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawCircle(ctx, 424.5, 324.5, 10.5, COLORS.cream);
  drawCircle(ctx, 494.5, 324.5, 10.5, COLORS.cream);
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.strokeStyle = COLORS.cream;
  ctx.beginPath();
  ctx.arc(460, 344, 26, Math.PI * 0.18, Math.PI * 0.82);
  ctx.stroke();

  drawCircle(ctx, 661, 387, 95, COLORS.white);
  ctx.lineWidth = 2;
  ctx.strokeStyle = COLORS.whiteBorder;
  ctx.beginPath();
  ctx.arc(661, 387, 94, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(624, 333, 28, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawCircle(ctx, 635, 369, 9, COLORS.faceDark);
  drawCircle(ctx, 695, 369, 9, COLORS.faceDark);
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.strokeStyle = COLORS.faceDark;
  ctx.beginPath();
  ctx.arc(661, 382, 22, Math.PI * 0.18, Math.PI * 0.82);
  ctx.stroke();

  ctx.fillStyle = COLORS.gold;
  ctx.font = `bold 58px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('✦', 820, 270);
  ctx.font = `bold 34px ${FONT_FAMILY}`;
  ctx.fillText('✦', 270, 444);
  ctx.restore();
};

const drawConfetti = (ctx: CanvasRenderingContext2D) => {
  ctx.save();
  ctx.fillStyle = COLORS.gold;
  roundRect(ctx, 180, 250, 36, 16, 8);
  ctx.fill();
  ctx.fillStyle = COLORS.wood;
  roundRect(ctx, 860, 520, 26, 26, 8);
  ctx.fill();
  ctx.fillStyle = COLORS.gold;
  roundRect(ctx, 920, 720, 20, 34, 8);
  ctx.fill();
  drawCircle(ctx, 161, 771, 11, COLORS.wood);
  drawCircle(ctx, 893, 1253, 13, COLORS.gold);
  ctx.restore();
};

export const renderShareCard = (input: ShareCardInput): string | null => {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.paper;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.save();
    ctx.globalAlpha = 0.35;
    drawCircle(ctx, 1030, 110, 270, COLORS.wood);
    ctx.globalAlpha = 0.28;
    drawCircle(ctx, 50, 1290, 210, COLORS.wood);
    ctx.restore();

    ctx.fillStyle = COLORS.brown;
    ctx.textAlign = 'left';
    ctx.font = `bold 52px ${FONT_FAMILY}`;
    ctx.fillText('可爱五子棋', 84, 116);
    ctx.fillStyle = COLORS.muted;
    ctx.font = `normal 28px ${FONT_FAMILY}`;
    ctx.fillText('CuteGomoku', 84, 164);

    ctx.fillStyle = COLORS.cream;
    ctx.strokeStyle = COLORS.edge;
    ctx.lineWidth = 3;
    roundRect(ctx, 780, 92, 216, 56, 28);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COLORS.muted;
    ctx.textAlign = 'center';
    fitFont(ctx, input.badge, 190, 'bold', 24);
    ctx.fillText(input.badge, 888, 121);

    drawMascot(ctx);

    ctx.fillStyle = COLORS.cream;
    ctx.strokeStyle = COLORS.wood;
    ctx.lineWidth = 3;
    roundRect(ctx, 270, 548, 540, 68, 34);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COLORS.muted;
    fitFont(ctx, input.chip, 480, 'bold', 30);
    ctx.fillText(input.chip, 540, 583);

    ctx.fillStyle = COLORS.brown;
    fitFont(ctx, input.headline, 960, 'bold', 118);
    ctx.fillText(input.headline, 540, 707);

    ctx.fillStyle = COLORS.muted;
    fitFont(ctx, input.subline, 960, 'bold', 34);
    ctx.fillText(input.subline, 540, 815);

    const statX = [84, 395, 706];
    input.stats.slice(0, 3).forEach((stat, index) => {
      const x = statX[index];
      ctx.fillStyle = COLORS.cream;
      ctx.strokeStyle = COLORS.edge;
      ctx.lineWidth = 4;
      roundRect(ctx, x, 880, 290, 180, 32);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = COLORS.brown;
      fitFont(ctx, stat.value, 250, 'bold', 64);
      ctx.fillText(stat.value, x + 145, 958);
      ctx.fillStyle = COLORS.muted;
      fitFont(ctx, stat.label, 250, 'normal', 26);
      ctx.fillText(stat.label, x + 145, 1024);
    });

    ctx.fillStyle = COLORS.brown;
    fitFont(ctx, input.quote, 960, 'bold', 42);
    ctx.fillText(input.quote, 540, 1146);

    ctx.fillStyle = COLORS.muted;
    fitFont(ctx, input.cta, 960, 'normal', 30);
    ctx.fillText(input.cta, 540, 1204);

    ctx.globalAlpha = 0.6;
    ctx.fillStyle = COLORS.edge;
    roundRect(ctx, 440, 1289, 200, 3, 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = COLORS.muted;
    fitFont(ctx, '可爱五子棋 · 小红书小工具', 960, 'bold', 26);
    ctx.fillText('可爱五子棋 · 小红书小工具', 540, 1336);

    drawConfetti(ctx);

    ctx.fillStyle = COLORS.gold;
    drawCircle(ctx, 768, 642, 7, COLORS.gold);

    return canvas.toDataURL('image/jpeg', 0.9);
  } catch {
    return null;
  }
};
