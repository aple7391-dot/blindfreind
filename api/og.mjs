import { ImageResponse } from '@vercel/og';
import React from 'react';
import {
  CHARACTER_NAMES,
  CLASH,
  ELEMENT_COLOR,
  HANJA,
  HARMONY,
  elementOfStem,
  lookingForCopy,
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
  const looking = lookingForCopy(stem, type, 'ko');
  const color = ELEMENT_COLOR[elementOfStem(stem) || '수'] || '#4C7DFF';
  const name = CHARACTER_NAMES[stem] || '친구';
  const partner = HARMONY[stem];
  const clash = CLASH[stem];
  const mark = HANJA[stem] || '';
  const chips = [`합 ${mark}${partner ? HANJA[partner] : ''}`, `충 ${mark}${clash ? HANJA[clash] : ''}`];
  const facts = [`일간 · ${mark || '—'}`, `별자리 · ${sign || '—'}`, `MBTI · ${type || '—'}`];
  return h('div', { style: { width: 1200, height: 630, display: 'flex', background: '#EEF3FF', padding: '42px 48px 42px 64px', color: '#191F28' } },
    h('div', { style: { width: 548, height: 546, display: 'flex', flexDirection: 'column', paddingRight: 28 } },
      h('div', { style: { fontFamily: 'Jua', fontSize: 40, fontWeight: 400, lineHeight: 1 } }, '블라인드 친구 만들기'),
      h('div', { style: { display: 'flex', flexDirection: 'column', marginTop: 36, fontFamily: 'Pretendard', fontSize: 44, fontWeight: 700, lineHeight: 1.25, letterSpacing: -1 } },
        h('div', null, '나와 맞는 친구를'),
        h('div', null, '찾고 싶어!')),
      h('div', { style: { marginTop: 28, fontFamily: 'Pretendard', fontSize: 22, fontWeight: 700, color: '#3366FF' } }, looking.title),
      h('div', { style: { display: 'flex', flexDirection: 'column', marginTop: 12, width: 520, fontFamily: 'Pretendard', fontSize: 22, fontWeight: 600, lineHeight: 1.45 } },
        ...looking.lines.map((line, index) => h('div', { key: index, style: { display: 'flex', width: 520 } }, line))),
      tags.length
        ? h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 16, width: 520 } }, ...tags.map((tag) => pill(tag, '#FFFFFF', '#4E5968', 18)))
        : null,
      h('div', { style: { marginTop: 'auto', height: 68, borderRadius: 18, background: '#fff', color: '#3366FF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Pretendard', fontSize: 22, fontWeight: 700 } }, '나랑 합 몇 점인지 확인해줘 ↗')),
    h('div', { style: { width: 500, height: 546, borderRadius: 28, background: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 36 } },
      h('div', { style: { width: 230, height: 230, borderRadius: 115, background: '#EEF3FF', display: 'flex', alignItems: 'center', justifyContent: 'center' } },
        h('div', { style: { width: 204, height: 204, borderRadius: 102, background: color, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22 } }, eye(), eye())),
      h('div', { style: { marginTop: 18, fontFamily: 'Jua', fontSize: 44, fontWeight: 400, lineHeight: 1 } }, name),
      h('div', { style: { display: 'flex', gap: 10, marginTop: 16 } }, ...chips.map((chip) => pill(chip, '#E5E8EB', '#4E5968', 21))),
      h('div', { style: { display: 'flex', gap: 8, marginTop: 18, width: 460 } },
        ...facts.map((fact) => h('div', { key: fact, style: { flex: 1, height: 74, borderRadius: 14, background: '#F2F4F6', color: '#4E5968', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Pretendard', fontSize: 17, fontWeight: 600 } }, fact)))));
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
