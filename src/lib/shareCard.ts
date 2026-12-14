import type { SajuChart } from '../saju/types';
import type { Language } from './i18n';
import { ELEMENT_COLOR, elementOfStem, headlineFor, shareTags } from './sharePost.mjs';

type Format = 'feed' | 'story';

const SANS = "Pretendard, 'Pretendard Variable', sans-serif";
const DISPLAY = `Jua, ${SANS}`;

const labels = (lang: Language) => lang === 'en'
  ? { badge: '#LookingForFriends', hint: 'See if we match', brand: 'Blind Friend Finder' }
  : lang === 'ja'
    ? { badge: '#友だち募集', hint: '相性はリンクで', brand: 'ブラインド友だち探し' }
    : { badge: '#트친소', hint: '나랑 맞는지는 링크에서', brand: '블라인드 친구 만들기' };
const INK = '#191F28', MUTE = '#8B95A1', BLUE = '#3366FF', PAPER = '#FFFDF8', TINT = '#EEF3FF';

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, color: string) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = color; ctx.fill();
}
/** 한국어는 공백 기준으로 줄바꿈 (단어 중간에서 끊지 않음) */
function wrapWords(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && ctx.measureText(next).width > maxW) { lines.push(cur); cur = w; } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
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
export async function makeShareCard(chart: SajuChart, _character: string, format: Format = 'feed', _handle = '', _zodiac = '', _mbti = '', language: Language = 'ko', interests: string[] = [], _yong = '', title = ''): Promise<File> {
  const story = format === 'story';
  const W = story ? 1080 : 1200, H = story ? 1920 : 1500;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('공유 카드를 만들 수 없어요.');
  if (document.fonts?.ready) await document.fonts.ready;
  const t = labels(language);
  const headline = title.trim() || headlineFor(interests, language);
  const tags = shareTags(interests).slice(0, 5);
  const myColor = ELEMENT_COLOR[elementOfStem(chart.dayMaster) || '수'] || BLUE;
  // 리서치 기준(1200px 폭): 핵심 100px+, 보조 48px+, 작은 글씨 32px+, 전체 5줄 안팎
  const S = story
    ? { X: 90, top: 330, badge: 48, head: 140, sub: 58, tag: 54, foot: 42, brand: 36, bottom: H - 340 }
    : { X: 96, top: 170, badge: 48, head: 156, sub: 62, tag: 58, foot: 42, brand: 36, bottom: H - 110 };
  const maxW = W - S.X * 2;
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  // #트친소 배지 (작게)
  ctx.font = `800 ${S.badge}px ${SANS}`;
  const bw = ctx.measureText(t.badge).width + S.badge * 1.2, bh = S.badge * 1.9;
  rr(ctx, S.X, S.top, bw, bh, bh / 2, BLUE);
  ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(t.badge, S.X + S.badge * 0.6, S.top + bh / 2 + 2); ctx.textBaseline = 'alphabetic';
  // 찾는 친구 한 문장 (가장 크게)
  // 사용자가 쓴 제목: 3줄 안에 들어가도록 크기를 줄여요 (최소 96px)
  let head = S.head, lines: string[] = [];
  for (; head >= 96; head -= 8) { ctx.font = `800 ${head}px ${SANS}`; lines = wrapWords(ctx, headline, maxW); if (lines.length <= 3 && lines.every((l) => ctx.measureText(l).width <= maxW)) break; }
  ctx.fillStyle = INK;
  let y = S.top + bh + head * 1.45;
  for (const line of lines.slice(0, 3)) { ctx.fillText(line, S.X - 4, y); y += head * 1.2; }
  y += S.sub * 0.3;
  // 관심사·찾는 사이 태그: 아래 안내와 겹치지 않게 피드 1줄, 스토리 2줄까지만
  if (tags.length) {
    y += S.tag * 0.4;
    ctx.font = `700 ${S.tag}px ${SANS}`;
    const th = S.tag * 2, maxRows = story ? 2 : 1;
    let x = S.X, row = 1;
    for (const tag of tags) {
      const tw = ctx.measureText(tag).width + S.tag * 1.2;
      if (x + tw > W - S.X) { if (row >= maxRows) break; row += 1; x = S.X; y += th + 16; }
      rr(ctx, x, y, tw, th, th / 2, TINT);
      ctx.fillStyle = BLUE; ctx.textBaseline = 'middle'; ctx.fillText(tag, x + S.tag * 0.6, y + th / 2 + 2); ctx.textBaseline = 'alphabetic';
      x += tw + 16;
    }
  }
  // 아래: 링크 안내 한 줄 + 서비스명 (작게), 오른쪽에 나와 물음표 캐릭터
  const r = story ? 70 : 76;
  drawOrb(ctx, W - S.X - r * 2.6, S.bottom - r, r, myColor);
  ctx.beginPath(); ctx.arc(W - S.X - r, S.bottom - r, r, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.setLineDash([12, 10]); ctx.lineWidth = 5; ctx.strokeStyle = '#C3C8D2'; ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = MUTE; ctx.font = `800 ${r * 0.9}px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', W - S.X - r, S.bottom - r + 4);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = BLUE; ctx.font = `700 ${S.foot}px ${SANS}`;
  ctx.fillText(`${t.hint} ${story ? '↓' : '↗'}`, S.X, S.bottom - S.brand * 1.7);
  ctx.fillStyle = MUTE; ctx.font = `400 ${S.brand}px ${DISPLAY}`;
  ctx.fillText(t.brand, S.X, S.bottom);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('공유 카드를 저장할 수 없어요.');
  return new File([blob], story ? 'blindfriend-share-story.png' : 'blindfriend-share-x-feed.png', { type: 'image/png' });
}
