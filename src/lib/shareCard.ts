import type { SajuChart } from '../saju/types';
import type { Language } from './i18n';
import { tr } from './i18n';
import { ELEMENT_COLOR, STEM_NAMES, elementOfStem, lookingItems, shareTags } from './sharePost.mjs';

type Format = 'feed' | 'story';
type PillStyle = { font: string; bg: string; fg: string; height: number; padX: number; gap: number; radius: number; maxRows?: number };

const SANS = "Pretendard, 'Pretendard Variable', sans-serif";
const DISPLAY = `Jua, ${SANS}`;

const labels = (lang: Language) => lang === 'en'
  ? { badge: '#LookingForFriends', title: 'Looking for', brand: 'Blind Friend Finder', cta: 'Check our match score ↗', ctaStory: 'Tap the link to check our match ↓' }
  : lang === 'ja'
    ? { badge: '#友だち募集', title: 'こんな友だちを探してます', brand: 'ブラインド友だち探し', cta: '相性スコアを見てみる ↗', ctaStory: 'リンクから相性をチェック ↓' }
    : { badge: '#트친소', title: '이런 트친 찾아요', brand: '블라인드 친구 만들기', cta: '나랑 합 몇 점인지 확인해줘 ↗', ctaStory: '아래 링크로 나랑 합 확인해줘 ↓' };

function round(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, color: string) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = color;
  ctx.fill();
}

function ellipsize(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const chars = [...text];
  let value = text;
  while (chars.length > 1 && ctx.measureText(`${value}…`).width > maxWidth) {
    chars.pop();
    value = chars.join('').replace(/\s+$/u, '');
  }
  return `${value}…`;
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const tokens = text.split(/[ \t]+/u).flatMap((word) => {
    if (!word.includes('·') || ctx.measureText(word).width <= maxWidth) return [word];
    return word.split('·').map((bit, index) => (index === 0 ? bit : `·${bit}`));
  });
  const lines: string[] = [];
  let current = '';
  const push = (value: string) => {
    const trimmed = value.replace(/\s+$/u, '');
    if (trimmed) lines.push(trimmed);
  };
  for (const token of tokens) {
    const glue = current ? ' ' : '';
    const next = `${current}${token.startsWith('·') ? '' : glue}${token}`;
    if (current && ctx.measureText(next).width > maxWidth) {
      push(current);
      current = token;
    } else {
      current = next;
    }
  }
  push(current);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = ellipsize(ctx, kept[maxLines - 1], maxWidth);
  return kept;
}

function layoutPills(ctx: CanvasRenderingContext2D, labelsToDraw: string[], maxWidth: number, style: PillStyle) {
  ctx.font = style.font;
  const items = labelsToDraw.map((label) => ({ label, w: Math.min(maxWidth, Math.ceil(ctx.measureText(label).width) + style.padX * 2) }));
  const rows: { label: string; w: number }[][] = [];
  let row: { label: string; w: number }[] = [];
  let rowW = 0;
  for (const item of items) {
    const next = rowW + (row.length ? style.gap : 0) + item.w;
    if (row.length && next > maxWidth) {
      rows.push(row);
      row = [item];
      rowW = item.w;
    } else {
      row.push(item);
      rowW = next;
    }
  }
  if (row.length) rows.push(row);
  return rows.slice(0, style.maxRows ?? rows.length);
}

function drawPills(ctx: CanvasRenderingContext2D, labelsToDraw: string[], x: number, y: number, maxWidth: number, style: PillStyle, align: 'left' | 'center') {
  const rows = layoutPills(ctx, labelsToDraw, maxWidth, style);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  rows.forEach((row, index) => {
    const width = row.reduce((sum, item) => sum + item.w, 0) + style.gap * Math.max(0, row.length - 1);
    let cx = align === 'center' ? x + (maxWidth - width) / 2 : x;
    const cy = y + index * (style.height + style.gap);
    for (const item of row) {
      round(ctx, cx, cy, item.w, style.height, style.radius, style.bg);
      ctx.fillStyle = style.fg;
      ctx.fillText(item.label, cx + item.w / 2, cy + style.height / 2 + 1);
      cx += item.w + style.gap;
    }
  });
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  return y + rows.length * style.height + Math.max(0, rows.length - 1) * style.gap;
}

function drawBadge(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number) {
  ctx.font = `400 ${size}px ${DISPLAY}`;
  const w = ctx.measureText(text).width + size * 1.1;
  const h = size * 1.75;
  round(ctx, x, y, w, h, h / 2, '#3366FF');
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + size * 0.55, y + h / 2 + size * 0.04);
  ctx.textBaseline = 'alphabetic';
  return y + h;
}

function drawOrb(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.beginPath();
  ctx.arc(cx, cy, r + r * 0.12, 0, Math.PI * 2);
  ctx.fillStyle = '#EEF3FF';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  for (const ex of [cx - r * 0.28, cx + r * 0.28]) {
    ctx.beginPath(); ctx.arc(ex, cy - r * 0.05, r * 0.13, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.beginPath(); ctx.arc(ex, cy - r * 0.05, r * 0.065, 0, Math.PI * 2); ctx.fillStyle = '#191F28'; ctx.fill();
  }
}

/** "이런 트친 찾아요" list: colored dot + wrapped text. Returns the y under the last line. */
function whoLines(ctx: CanvasRenderingContext2D, parts: string[], maxW: number) {
  const full = parts.join(' · ');
  if (ctx.measureText(full).width <= maxW || parts.length < 2) return [full];
  return [parts.slice(0, -1).join(' · '), parts[parts.length - 1]];
}

function drawItems(ctx: CanvasRenderingContext2D, items: { kind: string; text: string }[], x: number, y: number, maxW: number, size: number, partnerColor: string) {
  ctx.font = `700 ${size}px ${SANS}`;
  ctx.fillStyle = '#191F28';
  ctx.textAlign = 'left';
  const lineH = Math.round(size * 1.4);
  const dot = Math.round(size * 0.3);
  let cy = y;
  for (const item of items) {
    const lines = wrapText(ctx, item.text, maxW - dot * 3, 2);
    ctx.beginPath();
    ctx.arc(x + dot / 2, cy + lineH / 2 - size * 0.06, dot / 2, 0, Math.PI * 2);
    ctx.fillStyle = item.kind === 'partner' ? partnerColor : '#3366FF';
    ctx.fill();
    ctx.fillStyle = '#191F28';
    lines.forEach((line, i) => ctx.fillText(line, x + dot * 3, cy + lineH * (i + 1) - lineH * 0.28));
    cy += lines.length * lineH + Math.round(size * 0.45);
  }
  return cy;
}

export async function makeShareCard(chart: SajuChart, character: string, format: Format = 'feed', _handle = '', zodiac = '', mbti = '', language: Language = 'ko', interests: string[] = []): Promise<File> {
  const story = format === 'story';
  const canvas = document.createElement('canvas');
  canvas.width = story ? 1080 : 1200;
  canvas.height = story ? 1920 : 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('공유 카드를 만들 수 없어요.');
  if (document.fonts?.ready) await document.fonts.ready;
  const t = labels(language);
  const day = chart.dayMaster;
  const myColor = ELEMENT_COLOR[elementOfStem(day) || '수'] || '#4C7DFF';
  const items = lookingItems(day, mbti, language);
  const partnerStem = items.find((item) => item.kind === 'partner')?.stem || '';
  const partnerEl = elementOfStem(partnerStem);
  const partnerColor = partnerEl === '금' ? '#8B95A1' : ELEMENT_COLOR[partnerEl || ''] || '#3366FF';
  const tags = shareTags(interests);
  const who = [STEM_NAMES[day] || '', mbti, zodiac].filter(Boolean);
  ctx.fillStyle = '#EEF3FF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textBaseline = 'alphabetic';

  if (story) {
    // Instagram keeps ~250px top and ~340px bottom for its own UI.
    const X = 80, W = 920;
    let y = drawBadge(ctx, t.badge, X, 290, 50);
    // me
    const cardY = y + 44, cardH = 300;
    round(ctx, X, cardY, W, cardH, 40, '#fff');
    drawOrb(ctx, X + 160, cardY + cardH / 2, 100, myColor);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#191F28';
    ctx.font = `400 72px ${DISPLAY}`;
    ctx.fillText(tr(character, language), X + 310, cardY + 132);
    ctx.fillStyle = '#4E5968';
    ctx.font = `600 36px ${SANS}`;
    whoLines(ctx, who, W - 350).forEach((line, i) => ctx.fillText(line, X + 310, cardY + 196 + i * 48));
    // who I'm looking for
    y = cardY + cardH + 150;
    ctx.fillStyle = '#191F28';
    ctx.font = `800 96px ${SANS}`;
    ctx.fillText(t.title, X, y);
    y = drawItems(ctx, items, X, y + 56, W, 50, partnerColor);
    if (tags.length) {
      ctx.fillStyle = '#4E5968';
      ctx.font = `700 34px ${SANS}`;
      ctx.font = `700 38px ${SANS}`;
      ctx.fillText(language === 'ko' ? '이런 걸 좋아하면 더 반가워요' : language === 'ja' ? 'こんなのが好きならもっと嬉しい' : 'Bonus if you like', X, y + 56);
      drawPills(ctx, tags, X, y + 92, W, { font: `700 44px ${SANS}`, bg: '#fff', fg: '#191F28', height: 96, padX: 34, gap: 16, radius: 999, maxRows: 2 }, 'left');
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#3366FF';
    ctx.font = `700 44px ${SANS}`;
    ctx.fillText(t.ctaStory, 540, 1500);
    ctx.fillStyle = '#6B7684';
    ctx.font = `400 34px ${DISPLAY}`;
    ctx.fillText(t.brand, 540, 1556);
  } else {
    const L = 64, LW = 660;
    drawBadge(ctx, t.badge, L, 52, 30);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#191F28';
    ctx.font = `800 60px ${SANS}`;
    ctx.fillText(t.title, L, 186);
    let y = drawItems(ctx, items, L, 222, LW, 33, partnerColor);
    if (tags.length) y = drawPills(ctx, tags, L, y + 14, LW, { font: `700 27px ${SANS}`, bg: '#fff', fg: '#191F28', height: 56, padX: 22, gap: 10, radius: 999, maxRows: 2 }, 'left');
    ctx.fillStyle = '#3366FF';
    ctx.font = `700 26px ${SANS}`;
    ctx.fillText(t.cta, L, 578);
    // me
    const C = { x: 780, y: 52, w: 356, h: 526 };
    round(ctx, C.x, C.y, C.w, C.h, 32, '#fff');
    const cx = C.x + C.w / 2;
    drawOrb(ctx, cx, C.y + 150, 92, myColor);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#191F28';
    ctx.font = `400 46px ${DISPLAY}`;
    ctx.fillText(tr(character, language), cx, C.y + 324);
    ctx.fillStyle = '#4E5968';
    ctx.font = `600 22px ${SANS}`;
    whoLines(ctx, who, C.w - 48).forEach((line, i) => ctx.fillText(line, cx, C.y + 372 + i * 32));
    ctx.fillStyle = '#8B95A1';
    ctx.font = `400 24px ${DISPLAY}`;
    ctx.fillText(t.brand, cx, C.y + C.h - 36);
  }

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('공유 카드를 저장할 수 없어요.');
  return new File([blob], story ? 'blindfriend-share-story.png' : 'blindfriend-share-x-feed.png', { type: 'image/png' });
}
