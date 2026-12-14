import type { SajuChart } from '../saju/types';
import type { Language } from './i18n';
import { tr } from './i18n';
import { ELEMENT_COLOR, STEM_NAMES, elementOfStem, friendList, shareTags } from './sharePost.mjs';

type Format = 'feed' | 'story';

const SANS = "Pretendard, 'Pretendard Variable', sans-serif";
const DISPLAY = `Jua, ${SANS}`;

const labels = (lang: Language) => lang === 'en'
  ? { badge: '#LookingForFriends', title: 'Friends wanted', me: 'Me', likes: 'into', hint: 'Not sure which friend you are? 10 sec at the link', brand: 'Blind Friend Finder' }
  : lang === 'ja'
    ? { badge: '#友だち募集', title: '友だち募集', me: 'わたし', likes: 'が好きな友だち', hint: '自分がどれか気になったらリンクで10秒', brand: 'ブラインド友だち探し' }
    : { badge: '#트친소', title: '친구 찾아요', me: '저는', likes: '좋아하는 친구', hint: '내가 무슨 친구인지는 링크에서 10초', brand: '블라인드 친구 만들기' };
const INK = '#191F28', SUB = '#6B7684', BLUE = '#3366FF', PAPER = '#FFFDF8';
const dotColor = (el?: string) => (el === '금' ? '#8B95A1' : (el && ELEMENT_COLOR[el]) || BLUE);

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
type Run = { text: string; color: string };
/** Wrap colored runs (split on spaces) into lines no wider than maxW. */
function wrapRuns(ctx: CanvasRenderingContext2D, runs: Run[], maxW: number) {
  const words = runs.flatMap((run) => run.text.split(' ').filter(Boolean).map((text) => ({ text, color: run.color })));
  const lines: Run[][] = [];
  let line: Run[] = [];
  let width = 0;
  const space = ctx.measureText(' ').width;
  for (const word of words) {
    const w = ctx.measureText(word.text).width;
    if (line.length && width + space + w > maxW) { lines.push(line); line = []; width = 0; }
    width += (line.length ? space : 0) + w;
    line.push(word);
  }
  if (line.length) lines.push(line);
  return lines;
}
function drawRuns(ctx: CanvasRenderingContext2D, line: Run[], x: number, y: number) {
  const space = ctx.measureText(' ').width;
  let cx = x;
  for (const word of line) {
    ctx.fillStyle = word.color;
    ctx.fillText(word.text, cx, y);
    cx += ctx.measureText(word.text).width + space;
  }
}

export async function makeShareCard(chart: SajuChart, character: string, format: Format = 'feed', _handle = '', zodiac = '', mbti = '', language: Language = 'ko', interests: string[] = [], yong = ''): Promise<File> {
  const story = format === 'story';
  const canvas = document.createElement('canvas');
  canvas.width = story ? 1080 : 1200;
  canvas.height = story ? 1920 : 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('공유 카드를 만들 수 없어요.');
  if (document.fonts?.ready) await document.fonts.ready;
  const t = labels(language);
  const day = chart.dayMaster;
  const myColor = ELEMENT_COLOR[elementOfStem(day) || '수'] || BLUE;
  const tags = shareTags(interests);
  const list: { color: string; runs: Run[] }[] = friendList(day, yong, mbti, language).map((item) => ({ color: item.kind === 'mbti' ? BLUE : dotColor(item.element), runs: [{ text: item.text, color: INK }] }));
  if (tags.length) list.push({ color: BLUE, runs: language === 'ja' ? [{ text: tags.join(' '), color: BLUE }, { text: t.likes, color: INK }] : language === 'en' ? [{ text: 'Into', color: INK }, { text: tags.join(' '), color: BLUE }] : [{ text: tags.join(' '), color: BLUE }, { text: t.likes, color: INK }] });
  const who = [STEM_NAMES[day] || '', mbti, zodiac].filter(Boolean).join('·');
  const meLine = `${t.me} ${tr(character, language)}${who ? ` (${who})` : ''}`;

  // Paper + layout numbers per format
  const S = story
    ? { W: 1080, H: 1920, X: 90, badgeY: 330, badge: 44, titleY: 470, title: 132, orb: 92, orbX: 900, orbY: 380, nameY: 530, name: 40, listY: 660, item: 66, rowGap: 60, dot: 20, maxW: 900, ruleY: 1380, meY: 1450, me: 38, hintY: 1530, hint: 42 }
    : { W: 1200, H: 630, X: 72, badgeY: 82, badge: 28, titleY: 172, title: 84, orb: 62, orbX: 1050, orbY: 120, nameY: 222, name: 28, listY: 250, item: 34, rowGap: 16, dot: 12, maxW: 1040, ruleY: 520, meY: 570, me: 24, hintY: 570, hint: 24 };
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, S.W, S.H);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = BLUE;
  ctx.font = `800 ${S.badge}px ${SANS}`;
  ctx.fillText(t.badge, S.X, S.badgeY);
  ctx.fillStyle = INK;
  ctx.font = `400 ${S.title}px ${DISPLAY}`;
  ctx.fillText(t.title, S.X - 4, S.titleY);
  // character stamp
  drawOrb(ctx, S.orbX, S.orbY, S.orb, myColor);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = `400 ${S.name}px ${DISPLAY}`;
  ctx.fillText(tr(character, language), S.orbX, S.nameY + (story ? 40 : 0));
  // list
  ctx.textAlign = 'left';
  ctx.font = `700 ${S.item}px ${SANS}`;
  let y = S.listY + S.item;
  const indent = S.dot * 2.4;
  const lineH = Math.round(S.item * 1.32);
  const maxRowsLeft = story ? 9 : 5;
  let used = 0;
  for (const row of list) {
    const lines = wrapRuns(ctx, row.runs, S.maxW - indent).slice(0, Math.max(1, maxRowsLeft - used));
    ctx.beginPath();
    ctx.arc(S.X + S.dot / 2, y - S.item * 0.36, S.dot / 2, 0, Math.PI * 2);
    ctx.fillStyle = row.color;
    ctx.fill();
    lines.forEach((line, i) => drawRuns(ctx, line, S.X + indent, y + i * lineH));
    used += lines.length;
    y += lines.length * lineH + S.rowGap;
    if (used >= maxRowsLeft) break;
  }
  // footer
  ctx.fillStyle = '#E5E8EB';
  ctx.fillRect(S.X, S.ruleY, S.W - S.X * 2, 2);
  ctx.font = `600 ${S.me}px ${SANS}`;
  ctx.fillStyle = SUB;
  ctx.fillText(meLine, S.X, S.meY);
  ctx.font = `700 ${S.hint}px ${SANS}`;
  ctx.fillStyle = BLUE;
  if (story) {
    ctx.fillText(`${t.hint} ↓`, S.X, S.hintY);
    ctx.fillStyle = '#B0B8C1';
    ctx.font = `400 34px ${DISPLAY}`;
    ctx.fillText(t.brand, S.X, S.hintY + 64);
  } else {
    ctx.textAlign = 'right';
    ctx.fillText(`${t.hint} ↗`, S.W - S.X, S.hintY);
    ctx.textAlign = 'left';
  }

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('공유 카드를 저장할 수 없어요.');
  return new File([blob], story ? 'blindfriend-share-story.png' : 'blindfriend-share-x-feed.png', { type: 'image/png' });
}
