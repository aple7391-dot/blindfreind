import { ImageResponse } from '@vercel/og';
import React from 'react';
import {
  CHARACTER_NAMES,
  ELEMENT_COLOR,
  elementOfStem,
  STEM_NAMES,
  matchHeader,
  matchLines,
  sanitizeInterests,
  stemFromLabel,
} from '../src/lib/sharePost.mjs';

const h = React.createElement;
const JUA_URL = 'https://github.com/google/fonts/raw/main/ofl/jua/Jua-Regular.ttf';
const PRETENDARD_URL = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/packages/pretendard/dist/web/static/woff/Pretendard-SemiBold.woff';

let fontsPromise;
function loadFonts() {
  if (!fontsPromise) {
    fontsPromise = Promise.all([
      fetch(JUA_URL).then((res) => {
        if (!res.ok) throw new Error('Jua font');
        return res.arrayBuffer();
      }),
      fetch(PRETENDARD_URL).then((res) => {
        if (!res.ok) throw new Error('Pretendard font');
        return res.arrayBuffer();
      }),
    ]).then(([jua, pretendard]) => ([
      { name: 'Jua', data: jua, weight: 400, style: 'normal' },
      { name: 'Pretendard', data: pretendard, weight: 600, style: 'normal' },
      { name: 'Pretendard', data: pretendard, weight: 700, style: 'normal' },
    ]));
  }
  return fontsPromise;
}

function eye() {
  return h('div', { style: { width: 24, height: 24, borderRadius: 12, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' } }, h('div', { style: { width: 12, height: 12, borderRadius: 6, background: '#191F28' } }));
}

function pill(text, bg, color, fontSize) {
  return h('div', {
    key: text,
    style: {
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '8px 16px', borderRadius: 999,
      background: bg, color, fontSize, fontWeight: 600, fontFamily: 'Pretendard', lineHeight: 1,
    },
  }, text);
}

const EL_INK = { 목: '#1FA463', 화: '#F0522F', 토: '#E0A800', 금: '#6B7684', 수: '#3366FF' };
/** 링크 미리보기 1200×630: 공유 이미지와 같은 "저는 이런 사람이랑 잘 맞아요" + 두 줄. 제목은 og:title로. */
export function shareCardElement({ dayMaster, mbti, zodiac, yong }) {
  const stem = stemFromLabel(dayMaster);
  const lines = matchLines(yong || '', mbti, zodiac || '');
  const color = ELEMENT_COLOR[elementOfStem(stem) || '수'] || '#4C7DFF';
  const eye = () => h('div', { style: { width: 26, height: 26, borderRadius: 13, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' } }, h('div', { style: { width: 13, height: 13, borderRadius: 7, background: '#191F28' } }));
  const lineEl = (l) => {
    const parts = l.kind === 'saju' && l.element && l.text.includes(l.element)
      ? [l.text.slice(0, l.text.indexOf(l.element)), l.element, l.text.slice(l.text.indexOf(l.element) + 1)] : [l.text];
    return h('div', { key: l.kind, style: { display: 'flex', alignItems: 'center', padding: '14px 28px', borderRadius: 22, background: '#fff', border: '3px solid #E5E8EB', fontSize: 50, fontWeight: 700, alignSelf: 'flex-start' } },
      h('span', { style: { color: '#3366FF', marginRight: 18 } }, '+'),
      ...parts.map((p, i) => h('span', { key: i, style: { color: parts.length === 3 && i === 1 ? (EL_INK[l.element] || '#191F28') : '#191F28', whiteSpace: 'pre' } }, p)));
  };
  return h('div', { style: { width: 1200, height: 630, display: 'flex', flexDirection: 'column', background: '#FFFDF8', padding: '52px 72px', color: '#191F28', fontFamily: 'Pretendard', position: 'relative' } },
    h('div', { style: { display: 'flex' } }, h('div', { style: { display: 'flex', padding: '10px 22px', borderRadius: 999, background: '#3366FF', color: '#fff', fontSize: 32, fontWeight: 700 } }, '#트친소')),
    h('div', { style: { marginTop: 24, fontSize: 68, fontWeight: 700, lineHeight: 1.15, letterSpacing: -1.5, display: 'flex' } }, matchHeader('ko').join(' ')),
    h('div', { style: { marginTop: 30, display: 'flex', flexDirection: 'column', gap: 16 } }, ...lines.map(lineEl)),
    h('div', { style: { position: 'absolute', right: 72, bottom: 52, display: 'flex', alignItems: 'center' } },
      h('div', { style: { width: 120, height: 120, borderRadius: 60, background: color, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18 } }, eye(), eye()),
      h('div', { style: { width: 120, height: 120, borderRadius: 60, marginLeft: -18, background: '#fff', border: '5px dashed #C3C8D2', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 52, fontWeight: 700, color: '#8B95A1' } }, '?')));
}

export async function renderSharePng(props) {
  const fonts = await loadFonts();
  const image = new ImageResponse(shareCardElement(props), { width: 1200, height: 630, fonts });
  return Buffer.from(await image.arrayBuffer());
}

export default async function handler(request, response) {
  const url = new URL(request.url, `https://${request.headers.host || 'blindfreind.vercel.app'}`);
  const buffer = await renderSharePng({
    dayMaster: url.searchParams.get('stem') || url.searchParams.get('day') || '',
    zodiac: url.searchParams.get('zodiac') || '',
    mbti: url.searchParams.get('mbti') || '',
    interests: sanitizeInterests(url.searchParams.getAll('tag')),
    yong: url.searchParams.get('yong') || '',
    title: url.searchParams.get('title') || '',
  });
  response.statusCode = 200;
  response.setHeader('Content-Type', 'image/png');
  response.setHeader('Cache-Control', 'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800');
  response.end(buffer);
}
