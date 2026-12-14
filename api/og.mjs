import { ImageResponse } from '@vercel/og';
import React from 'react';
import {
  CHARACTER_NAMES,
  ELEMENT_COLOR,
  elementOfStem,
  STEM_NAMES,
  lookingItems,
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

export function shareCardElement({ dayMaster, zodiac, mbti, interests }) {
  const stem = stemFromLabel(dayMaster);
  const type = normalizeMbti(mbti);
  const sign = typeof zodiac === 'string' ? zodiac.replace(/[<>]/g, '').trim().slice(0, 12) : '';
  const tags = shareTags(interests);
  const items = lookingItems(stem, type, 'ko');
  const color = ELEMENT_COLOR[elementOfStem(stem) || '수'] || '#4C7DFF';
  const partnerEl = elementOfStem(items.find((item) => item.kind === 'partner')?.stem || '');
  const partnerColor = partnerEl === '금' ? '#8B95A1' : ELEMENT_COLOR[partnerEl] || '#3366FF';
  const name = CHARACTER_NAMES[stem] || '친구';
  const who = [STEM_NAMES[stem] || '', type, sign].filter(Boolean).join(' · ');
  const eyeBig = () => h('div', { style: { width: 48, height: 48, borderRadius: 24, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' } }, h('div', { style: { width: 24, height: 24, borderRadius: 12, background: '#191F28' } }));
  return h('div', { style: { width: 1200, height: 630, display: 'flex', background: '#EEF3FF', padding: '52px 64px', color: '#191F28', fontFamily: 'Pretendard' } },
    h('div', { style: { width: 680, height: 526, display: 'flex', flexDirection: 'column', paddingRight: 36 } },
      h('div', { style: { display: 'flex' } }, h('div', { style: { display: 'flex', padding: '10px 18px', borderRadius: 999, background: '#3366FF', color: '#fff', fontFamily: 'Jua', fontSize: 30, lineHeight: 1 } }, '#트친소')),
      h('div', { style: { marginTop: 26, fontSize: 60, fontWeight: 700, letterSpacing: -1.5, lineHeight: 1.1 } }, '이런 트친 찾아요'),
      h('div', { style: { display: 'flex', flexDirection: 'column', marginTop: 24, gap: 14 } },
        ...items.map((item, index) => h('div', { key: index, style: { display: 'flex', alignItems: 'center', gap: 18, fontSize: 32, fontWeight: 700, lineHeight: 1.3 } },
          h('div', { style: { width: 12, height: 12, borderRadius: 6, background: item.kind === 'partner' ? partnerColor : '#3366FF', flexShrink: 0 } }),
          h('div', { style: { display: 'flex' } }, item.text)))),
      tags.length ? h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 24 } }, ...tags.map((tag) => pill(tag, '#FFFFFF', '#191F28', 26))) : null,
      h('div', { style: { marginTop: 'auto', fontSize: 26, fontWeight: 700, color: '#3366FF' } }, '나랑 합 몇 점인지 확인해줘 ↗')),
    h('div', { style: { width: 356, height: 526, borderRadius: 32, background: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 46 } },
      h('div', { style: { width: 206, height: 206, borderRadius: 103, background: '#EEF3FF', display: 'flex', alignItems: 'center', justifyContent: 'center' } },
        h('div', { style: { width: 184, height: 184, borderRadius: 92, background: color, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 28 } }, eyeBig(), eyeBig())),
      h('div', { style: { marginTop: 24, fontFamily: 'Jua', fontSize: 46, lineHeight: 1 } }, name),
      h('div', { style: { marginTop: 16, fontSize: 22, fontWeight: 600, color: '#4E5968' } }, who),
      h('div', { style: { marginTop: 'auto', marginBottom: 30, fontFamily: 'Jua', fontSize: 24, color: '#8B95A1' } }, '블라인드 친구 만들기')));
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
  });
  response.statusCode = 200;
  response.setHeader('Content-Type', 'image/png');
  response.setHeader('Cache-Control', 'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800');
  response.end(buffer);
}
