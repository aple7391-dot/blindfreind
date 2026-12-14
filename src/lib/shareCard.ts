import type { SajuChart } from '../saju/types';
import type { Language } from './i18n';
import { tr } from './i18n';
import { CLASH, ELEMENT_COLOR, HANJA, HARMONY, elementOfStem, lookingForCopy, shareTags } from './sharePost.mjs';

type Format = 'feed' | 'story';
type PillStyle = { font: string; bg: string; fg: string; height: number; padX: number; gap: number; radius: number; maxRows?: number };

const SANS = "Pretendard, 'Pretendard Variable', sans-serif";
const DISPLAY = `Jua, ${SANS}`;

const labels = (lang: Language) => lang === 'en'
  ? { brand: 'Blind Friend Finder', prompt: ['Find a friend who', 'gets me!'], cta: 'See how well we match ↗', day: 'Day master', zodiac: 'Zodiac', mbti: 'MBTI', harmony: 'Harmony', clash: 'Clash' }
  : lang === 'ja'
    ? { brand: 'ブラインド友だち探し', prompt: ['気の合う友だちを', '見つけたい！'], cta: '相性を見てみる ↗', day: '日主', zodiac: '星座', mbti: 'MBTI', harmony: '合', clash: '冲' }
    : { brand: '블라인드 친구 만들기', prompt: ['나와 맞는 친구를', '찾고 싶어!'], cta: '나랑 합 몇 점인지 확인해줘 ↗', day: '일간', zodiac: '별자리', mbti: 'MBTI', harmony: '합', clash: '충' };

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
  const tokens = text.split(/\s+/u).flatMap((word) => {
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

function drawIdentity(ctx: CanvasRenderingContext2D, chart: SajuChart, character: string, zodiac: string, mbti: string, language: Language, story: boolean, card: { x: number; y: number; w: number; h: number }) {
  const t = labels(language);
  const day = chart.dayMaster;
  const base = ELEMENT_COLOR[elementOfStem(day) || '수'] || '#4C7DFF';
  round(ctx, card.x, card.y, card.w, card.h, story ? 36 : 28, '#fff');
  const cx = card.x + card.w / 2;
  const orbY = card.y + (story ? 148 : 154);
  const radius = story ? 108 : 102;
  ctx.beginPath();
  ctx.arc(cx, orbY, radius + (story ? 16 : 13), 0, Math.PI * 2);
  ctx.fillStyle = '#EEF3FF';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, orbY, radius, 0, Math.PI * 2);
  ctx.fillStyle = base;
  ctx.fill();
  for (const ex of [cx - radius * 0.28, cx + radius * 0.28]) {
    ctx.beginPath();
    ctx.arc(ex, orbY - radius * 0.03, radius * 0.12, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex, orbY - radius * 0.03, radius * 0.06, 0, Math.PI * 2);
    ctx.fillStyle = '#191F28';
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#191F28';
  ctx.font = `700 ${story ? 52 : 44}px ${DISPLAY}`;
  ctx.fillText(tr(character, language), cx, orbY + radius + (story ? 62 : 65));
  const positive = HARMONY[day];
  const negative = CLASH[day];
  const chips = [`${t.harmony} ${HANJA[day] || ''}${positive ? HANJA[positive] : ''}`, `${t.clash} ${HANJA[day] || ''}${negative ? HANJA[negative] : ''}`];
  const tagY = orbY + radius + (story ? 96 : 102);
  const tagFont = story ? 24 : 21;
  const tagH = story ? 44 : 40;
  ctx.font = `600 ${tagFont}px ${SANS}`;
  const widths = chips.map((chip) => ctx.measureText(chip).width + (story ? 48 : 42));
  const total = widths[0] + widths[1] + 14;
  let tx = cx - total / 2;
  chips.forEach((chip, index) => {
    const w = widths[index];
    round(ctx, tx, tagY, w, tagH, 24, '#E5E8EB');
    ctx.fillStyle = '#4E5968';
    ctx.textAlign = 'center';
    ctx.fillText(chip, tx + w / 2, tagY + (story ? 29 : 27));
    tx += w + 14;
  });
  const facts = [`${t.day} · ${HANJA[day] || '—'}`, `${t.zodiac} · ${zodiac || '—'}`, `${t.mbti} · ${mbti || '—'}`];
  const factY = tagY + (story ? 62 : 70);
  const gap = story ? 14 : 8;
  const factH = story ? 72 : 74;
  const factW = (card.w - (story ? 80 : 40) - gap * 2) / 3;
  const factX = card.x + (card.w - factW * 3 - gap * 2) / 2;
  facts.forEach((fact, index) => {
    const x = factX + index * (factW + gap);
    round(ctx, x, factY, factW, factH, story ? 18 : 14, '#F2F4F6');
    ctx.fillStyle = '#4E5968';
    ctx.font = `600 ${story ? 22 : 17}px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText(fact, x + factW / 2, factY + (story ? 46 : 46));
  });
  return factY + factH;
}

export async function makeShareCard(chart: SajuChart, character: string, format: Format = 'feed', _handle = '', zodiac = '', mbti = '', language: Language = 'ko', interests: string[] = []): Promise<File> {
  const story = format === 'story';
  const canvas = document.createElement('canvas');
  canvas.width = story ? 1080 : 1200;
  canvas.height = story ? 1920 : 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('공유 카드를 만들 수 없어요.');
  const t = labels(language);
  const looking = lookingForCopy(chart.dayMaster, mbti, language);
  const tags = shareTags(interests);
  const pillStyle: PillStyle = { font: `600 ${story ? 26 : 18}px ${SANS}`, bg: story ? '#F2F4F6' : '#FFFFFF', fg: '#4E5968', height: story ? 52 : 40, padX: story ? 18 : 14, gap: 8, radius: 999, maxRows: 2 };
  ctx.fillStyle = '#EEF3FF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textBaseline = 'alphabetic';

  if (story) {
    const top = 120;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#191F28';
    ctx.font = `700 44px ${DISPLAY}`;
    ctx.fillText(t.brand, 72, 150 + top);
    ctx.font = `700 52px ${SANS}`;
    ctx.fillText(t.prompt[0], 72, 250 + top);
    ctx.fillText(t.prompt[1], 72, 318 + top);
    const card = { x: 72, y: 390 + top, w: 936, h: 560 };
    drawIdentity(ctx, chart, character, zodiac, mbti, language, true, card);
    ctx.font = `600 30px ${SANS}`;
    const body = looking.lines.flatMap((line) => wrapText(ctx, line, 824, 3));
    const panelH = 64 + 52 + body.length * 46 + (tags.length ? 28 + pillStyle.height : 0) + 44;
    const panel = { x: 72, y: 990 + top, w: 936, h: panelH };
    round(ctx, panel.x, panel.y, panel.w, panel.h, 36, '#fff');
    let y = panel.y + 64;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#3366FF';
    ctx.font = `700 32px ${SANS}`;
    ctx.fillText(looking.title, panel.x + 56, y);
    y += 52;
    ctx.fillStyle = '#191F28';
    ctx.font = `600 30px ${SANS}`;
    for (const part of body) {
      ctx.fillText(part, panel.x + 56, y);
      y += 46;
    }
    if (tags.length) drawPills(ctx, tags, panel.x + 56, y + 12, panel.w - 112, pillStyle, 'left');
    const ctaY = panel.y + panel.h + 36;
    round(ctx, 72, ctaY, 936, 112, 28, '#fff');
    ctx.fillStyle = '#3366FF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 32px ${SANS}`;
    ctx.fillText(t.cta, 540, ctaY + 56);
    ctx.textBaseline = 'alphabetic';
  } else {
    const card = { x: 650, y: 42, w: 500, h: 546 };
    const left = 64;
    const maxW = 540;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#191F28';
    ctx.font = `700 36px ${DISPLAY}`;
    ctx.fillText(t.brand, left, 64);
    ctx.font = `700 42px ${SANS}`;
    ctx.fillText(t.prompt[0], left, 140);
    ctx.fillText(t.prompt[1], left, 192);
    ctx.fillStyle = '#3366FF';
    ctx.font = `700 22px ${SANS}`;
    ctx.fillText(looking.title, left, 248);
    ctx.fillStyle = '#191F28';
    ctx.font = `600 22px ${SANS}`;
    let y = 284;
    let drawn = 0;
    for (const line of looking.lines) {
      for (const part of wrapText(ctx, line, maxW, 4 - drawn)) {
        ctx.fillText(part, left, y);
        y += 32;
        drawn += 1;
        if (drawn >= 4) break;
      }
      if (drawn >= 4) break;
    }
    if (tags.length) drawPills(ctx, tags, left, y + 10, maxW, pillStyle, 'left');
    round(ctx, left, 512, maxW, 72, 18, '#fff');
    ctx.fillStyle = '#3366FF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 22px ${SANS}`;
    ctx.fillText(t.cta, left + maxW / 2, 512 + 37);
    ctx.textBaseline = 'alphabetic';
    drawIdentity(ctx, chart, character, zodiac, mbti, language, false, card);
  }

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('공유 카드를 저장할 수 없어요.');
  return new File([blob], story ? 'blindfriend-share-story.png' : 'blindfriend-share-x-feed.png', { type: 'image/png' });
}
