import { ImageResponse } from '@vercel/og';
import React from 'react';
import {
  CHARACTER_NAMES,
  ELEMENT_COLOR,
  elementOfStem,
  STEM_NAMES,
  friendList,
  normalizeMbti,
  sanitizeInterests,
  shareTags,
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

export function shareCardElement({ dayMaster, zodiac, mbti, interests, yong }) {
  const stem = stemFromLabel(dayMaster);
  const type = normalizeMbti(mbti);
  const sign = typeof zodiac === 'string' ? zodiac.replace(/[<>]/g, '').trim().slice(0, 12) : '';
  const tags = shareTags(interests);
  const color = ELEMENT_COLOR[elementOfStem(stem) || '수'] || '#4C7DFF';
  const dot = (el) => (el === '금' ? '#8B95A1' : ELEMENT_COLOR[el] || '#3366FF');
  const rows = friendList(stem, ELEMENT_COLOR[yong] ? yong : '', type, 'ko').map((item) => ({ color: item.kind === 'mbti' ? '#3366FF' : dot(item.element), parts: [[item.text, '#191F28']] }));
  if (tags.length) rows.push({ color: '#3366FF', parts: [[tags.join(' '), '#3366FF'], [' 좋아하는 친구', '#191F28']] });
  const name = CHARACTER_NAMES[stem] || '친구';
  const who = [STEM_NAMES[stem] || '', type, sign].filter(Boolean).join('·');
  const eyeBig = () => h('div', { style: { width: 30, height: 30, borderRadius: 15, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' } }, h('div', { style: { width: 15, height: 15, borderRadius: 8, background: '#191F28' } }));
  return h('div', { style: { width: 1200, height: 630, display: 'flex', flexDirection: 'column', background: '#FFFDF8', padding: '48px 72px 40px', color: '#191F28', fontFamily: 'Pretendard', position: 'relative' } },
    h('div', { style: { fontSize: 28, fontWeight: 700, color: '#3366FF' } }, '#트친소'),
    h('div', { style: { marginTop: 14, fontFamily: 'Jua', fontSize: 84, lineHeight: 1 } }, '친구 찾아요'),
    h('div', { style: { position: 'absolute', right: 72, top: 54, display: 'flex', flexDirection: 'column', alignItems: 'center' } },
      h('div', { style: { width: 124, height: 124, borderRadius: 62, background: color, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18 } }, eyeBig(), eyeBig()),
      h('div', { style: { marginTop: 12, fontFamily: 'Jua', fontSize: 28 } }, name)),
    h('div', { style: { display: 'flex', flexDirection: 'column', gap: 16, marginTop: 34 } },
      ...rows.map((row, index) => h('div', { key: index, style: { display: 'flex', alignItems: 'center', gap: 20, fontSize: 36, fontWeight: 700, lineHeight: 1.25 } },
        h('div', { style: { width: 12, height: 12, borderRadius: 6, background: row.color, flexShrink: 0 } }),
        h('div', { style: { display: 'flex', flexWrap: 'wrap', maxWidth: 1000 } }, ...row.parts.map(([text, c], i) => h('span', { key: i, style: { color: c, whiteSpace: 'pre' } }, text)))))),
    h('div', { style: { marginTop: 'auto', borderTop: '2px solid #E5E8EB', paddingTop: 22, display: 'flex', justifyContent: 'space-between', fontSize: 24, fontWeight: 600 } },
      h('div', { style: { color: '#6B7684' } }, `저는 ${name}${who ? ` (${who})` : ''}`),
      h('div', { style: { color: '#3366FF', fontWeight: 700 } }, '내가 무슨 친구인지는 링크에서 10초 ↗')));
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
  });
  response.statusCode = 200;
  response.setHeader('Content-Type', 'image/png');
  response.setHeader('Cache-Control', 'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800');
  response.end(buffer);
}
