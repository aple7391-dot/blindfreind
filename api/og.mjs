import { ImageResponse } from '@vercel/og';
import React from 'react';
import {
  CHARACTER_NAMES,
  ELEMENT_COLOR,
  elementOfStem,
  STEM_NAMES,
  headlineFor,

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

export function shareCardElement({ dayMaster, mbti, interests, title }) {
  const stem = stemFromLabel(dayMaster);
  const type = normalizeMbti(mbti);
  const tags = shareTags(interests).slice(0, 4);
  const headline = (typeof title === 'string' && title.replace(/[<>]/g, '').trim().slice(0, 20)) || headlineFor(interests, 'ko');
  const subs = [];
  const color = ELEMENT_COLOR[elementOfStem(stem) || '수'] || '#4C7DFF';
  const eye = () => h('div', { style: { width: 26, height: 26, borderRadius: 13, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' } }, h('div', { style: { width: 13, height: 13, borderRadius: 7, background: '#191F28' } }));
  // 링크 미리보기는 X가 1.91:1로 고정해요. 한 문장을 가장 크게, 보조 1줄, 태그.
  return h('div', { style: { width: 1200, height: 630, display: 'flex', flexDirection: 'column', background: '#FFFDF8', padding: '56px 72px', color: '#191F28', fontFamily: 'Pretendard', position: 'relative' } },
    h('div', { style: { display: 'flex' } }, h('div', { style: { display: 'flex', padding: '10px 22px', borderRadius: 999, background: '#3366FF', color: '#fff', fontSize: 32, fontWeight: 700 } }, '#트친소')),
    h('div', { style: { marginTop: 28, fontSize: 92, fontWeight: 700, lineHeight: 1.15, letterSpacing: -2, maxWidth: 860, display: 'flex', wordBreak: 'keep-all' } }, headline),
    subs[0] ? h('div', { style: { marginTop: 22, fontSize: 40, fontWeight: 700, color: '#4E5968', display: 'flex' } }, subs.join(' · ')) : null,
    tags.length ? h('div', { style: { display: 'flex', gap: 12, marginTop: 'auto' } }, ...tags.map((tag) => h('div', { key: tag, style: { display: 'flex', padding: '12px 26px', borderRadius: 999, background: '#EEF3FF', color: '#3366FF', fontSize: 38, fontWeight: 700 } }, tag))) : null,
    h('div', { style: { position: 'absolute', right: 72, bottom: 56, display: 'flex', alignItems: 'center' } },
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
