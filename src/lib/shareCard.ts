import type { SajuChart } from '../saju/types';
import type { Language } from './i18n';
import { ELEMENT_COLOR, elementOfStem, matchHeader, matchLines, yongElement } from './sharePost.mjs';

type Format = 'feed' | 'story';

const SANS = "Pretendard, 'Pretendard Variable', sans-serif";
const DISPLAY = `Jua, ${SANS}`;

const labels = (lang: Language) => lang === 'en'
  ? { badge: '#LookingForFriends', hint: 'See if we match', brand: 'Blind Friend Finder' }
  : lang === 'ja'
    ? { badge: '#友だち募集', hint: '相性はリンクで', brand: 'ブラインド友だち探し' }
    : { badge: '#트친소', hint: '나랑 맞는지는 링크에서', brand: '블라인드 친구 만들기' };
const INK = '#191F28', MUTE = '#8B95A1', BLUE = '#3366FF', PAPER = '#FFFDF8';

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, color: string) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = color; ctx.fill();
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

const EL_INK: Record<string, string> = { 목: '#1FA463', 화: '#F0522F', 토: '#E0A800', 금: '#6B7684', 수: '#3366FF' };

/**
 * 공유 이미지 = "저는 이런 사람이랑 잘 맞아요" + 사주·MBTI 두 줄 (12/15 결정).
 * 사용자가 쓴 제목과 키워드 태그는 이미지가 아니라 X 글에 들어가요.
 */
export async function makeShareCard(chart: SajuChart, _character: string, format: Format = 'feed', _handle = '', zodiac = '', mbti = '', language: Language = 'ko', _interests: string[] = [], yong = '', _title = ''): Promise<File> {
  const story = format === 'story';
  const W = story ? 1080 : 1200, H = story ? 1920 : 630; // X 피드는 링크 미리보기(OG)와 같은 가로형 1200×630
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('공유 카드를 만들 수 없어요.');
  if (document.fonts?.ready) await document.fonts.ready;
  const t = labels(language);
  const need = yong || yongElement(chart);
  const items = matchLines(need, mbti, zodiac, language);
  const myColor = ELEMENT_COLOR[elementOfStem(chart.dayMaster) || '수'] || BLUE;
  const S = story
    ? { X: 90, top: 330, badge: 48, head: 104, line: 80, foot: 42, brand: 36, bottom: H - 340 }
    : { X: 72, top: 44, badge: 30, head: 66, line: 46, foot: 30, brand: 26, bottom: H - 48 };
  const maxW = W - S.X * 2;
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  ctx.font = `800 ${S.badge}px ${SANS}`;
  const bw = ctx.measureText(t.badge).width + S.badge * 1.2, bh = S.badge * 1.9;
  rr(ctx, S.X, S.top, bw, bh, bh / 2, BLUE);
  ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(t.badge, S.X + S.badge * 0.6, S.top + bh / 2 + 2); ctx.textBaseline = 'alphabetic';
  // 머리말 두 줄
  ctx.font = `800 ${S.head}px ${SANS}`; ctx.fillStyle = INK;
  let y = S.top + bh + S.head * (story ? 1.5 : 1.35);
  for (const l of story ? matchHeader(language) : [matchHeader(language).join(' ')]) { ctx.fillText(l, S.X - 4, y); y += S.head * 1.22; }
  y += story ? S.line * 0.55 : S.line * 0.05;
  // + 잘 맞는 사람 (줄마다 흰 카드, 사주 기운 글자는 그 색으로)
  const plusW = S.line * 0.95;
  for (const it of items) {
    let size = S.line; ctx.font = `800 ${size}px ${SANS}`;
    while (size > 56 && ctx.measureText(it.text).width > maxW - plusW - S.line * 0.7) { size -= 4; ctx.font = `800 ${size}px ${SANS}`; }
    const ch = size * 1.9, cw = story ? maxW : S.line * 0.4 + plusW + ctx.measureText(it.text).width + S.line * 0.7, cr = story ? 28 : 22;
    rr(ctx, S.X, y, cw, ch, cr, '#FFFFFF');
    ctx.strokeStyle = '#E5E8EB'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(S.X, y, cw, ch, cr); ctx.stroke();
    const base = y + ch / 2 + size * 0.36;
    ctx.fillStyle = BLUE; ctx.fillText('+', S.X + S.line * 0.4, base);
    let x = S.X + S.line * 0.4 + plusW;
    if (it.kind === 'saju' && it.element && it.text.includes(it.element)) {
      const i = it.text.indexOf(it.element);
      for (const [part, color] of [[it.text.slice(0, i), INK], [it.element, EL_INK[it.element] || INK], [it.text.slice(i + 1), INK]] as [string, string][]) {
        ctx.fillStyle = color; ctx.fillText(part, x, base); x += ctx.measureText(part).width;
      }
    } else { ctx.fillStyle = INK; ctx.fillText(it.text, x, base); }
    y += ch + (story ? 24 : 16);
  }
  // 아래: 링크 안내 한 줄 + 서비스명 (작게), 오른쪽에 나와 물음표 캐릭터
  const r = story ? 70 : 58;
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
