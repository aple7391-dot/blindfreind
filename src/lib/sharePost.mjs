/**
 * Share copy for 트친소.
 * 천간합 / 천간충 tables match App.tsx (`combine`, `stemClash`) and the share-card chips.
 * MBTI picks use the same letter-overlap score as getMatchSummary: 68 + sharedLetters * 7,
 * and the in-app line "MBTI 선호가 여러 부분에서 비슷해요" starts at 3 shared letters.
 * Nothing here reads birth date, birth time, or email.
 */

export const STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
export const HARMONY = { 갑: '기', 기: '갑', 을: '경', 경: '을', 병: '신', 신: '병', 정: '임', 임: '정', 무: '계', 계: '무' };
export const CLASH = { 갑: '경', 경: '갑', 을: '신', 신: '을', 병: '임', 임: '병', 정: '계', 계: '정' };
export const HANJA = { 갑: '甲', 을: '乙', 병: '丙', 정: '丁', 무: '戊', 기: '己', 경: '庚', 신: '辛', 임: '壬', 계: '癸' };
export const ELEMENTS = { 갑: '목', 을: '목', 병: '화', 정: '화', 무: '토', 기: '토', 경: '금', 신: '금', 임: '수', 계: '수' };
export const ELEMENT_COLOR = { 목: '#34C77B', 화: '#FF6B4A', 토: '#FFC93C', 금: '#C3C8D2', 수: '#4C7DFF' };
export const STEM_NAMES = { 갑: '갑목', 을: '을목', 병: '병화', 정: '정화', 무: '무토', 기: '기토', 경: '경금', 신: '신금', 임: '임수', 계: '계수' };
export const CHARACTER_NAMES = { 갑: '큰 나무', 을: '풀잎', 병: '한여름 태양', 정: '밤길 촛불', 무: '넓은 산', 기: '기름진 들판', 경: '단단한 쇠', 신: '반짝이는 보석', 임: '넓은 바다', 계: '봄비' };

const EN_STEM = { 갑: 'Jia Wood', 을: 'Yi Wood', 병: 'Bing Fire', 정: 'Ding Fire', 무: 'Wu Earth', 기: 'Ji Earth', 경: 'Geng Metal', 신: 'Xin Metal', 임: 'Ren Water', 계: 'Gui Water' };
const JA_STEM = { 갑: '甲木', 을: '乙木', 병: '丙火', 정: '丁火', 무: '戊土', 기: '己土', 경: '庚金', 신: '辛金', 임: '壬水', 계: '癸水' };
const EN_CHARACTER = { 갑: 'Tall tree', 을: 'Leaf', 병: 'Summer sun', 정: 'Candlelight', 무: 'Wide mountain', 기: 'Fertile field', 경: 'Strong steel', 신: 'Bright gem', 임: 'Wide ocean', 계: 'Spring rain' };
const JA_CHARACTER = { 갑: '大きな木', 을: '草の葉', 병: '真夏の太陽', 정: '夜道のろうそく', 무: '広い山', 기: '豊かな野原', 경: '硬い鋼', 신: '輝く宝石', 임: '広い海', 계: '春の雨' };
const ZODIAC_EN = { 염소자리: 'Capricorn', 물병자리: 'Aquarius', 물고기자리: 'Pisces', 양자리: 'Aries', 황소자리: 'Taurus', 쌍둥이자리: 'Gemini', 게자리: 'Cancer', 사자자리: 'Leo', 처녀자리: 'Virgo', 천칭자리: 'Libra', 전갈자리: 'Scorpio', 사수자리: 'Sagittarius' };
const ZODIAC_JA = { 염소자리: '山羊座', 물병자리: '水瓶座', 물고기자리: '魚座', 양자리: '牡羊座', 황소자리: '牡牛座', 쌍둥이자리: '双子座', 게자리: '蟹座', 사자자리: '獅子座', 처녀자리: '乙女座', 천칭자리: '天秤座', 전갈자리: '蠍座', 사수자리: '射手座' };

const AXES = ['EI', 'SN', 'TF', 'JP'];
const TITLES = { ko: '이런 트친 찾아요', en: 'Looking for', ja: 'こんな友だちを探してます' };
const LIGHT_RANGES = [[0x0000, 0x10ff], [0x2000, 0x200d], [0x2010, 0x201f], [0x2032, 0x2037]];

export const POST_LIMIT = 280;
export const LINK_WEIGHT = 23;

export function elementOfStem(stem) {
  return ELEMENTS[stem] || '';
}

function languageOf(language) {
  return language === 'en' || language === 'ja' ? language : 'ko';
}

function cleanLine(value, max) {
  if (typeof value !== 'string') return '';
  const cleaned = value.replace(/[\u0000-\u001f]/g, '').replace(/[<>]/g, '').trim().replace(/\s+/g, ' ');
  return [...cleaned].slice(0, max).join('');
}

function clip(value, max) {
  const chars = [...value];
  return chars.length <= max ? value : `${chars.slice(0, max - 1).join('')}…`;
}

export function normalizeMbti(value) {
  const mbti = cleanLine(value, 8).toUpperCase();
  return /^(E|I)(S|N)(T|F)(J|P)$/.test(mbti) ? mbti : '';
}

export function stemFromLabel(label) {
  const text = cleanLine(label, 20);
  if (STEMS.includes(text)) return text;
  const byName = STEMS.find((stem) => text.startsWith(STEM_NAMES[stem]));
  if (byName) return byName;
  return STEMS.find((stem) => text.startsWith(stem)) || '';
}

/** Interest chips are free text (presets, NEW tags, or custom, max 5 × 10 in the UI). */
export function sanitizeInterests(value) {
  const list = Array.isArray(value) ? value : [];
  const out = [];
  for (const item of list) {
    if (typeof item !== 'string') continue;
    const clipped = cleanLine(item.replace(/^[\s#]+/u, ''), 10);
    if (!clipped || !/[0-9A-Za-z\u3131-\u318e가-힣]/u.test(clipped)) continue;
    if (out.includes(clipped)) continue;
    out.push(clipped);
    if (out.length === 5) break;
  }
  return out;
}

export function shareTags(interests) {
  return sanitizeInterests(interests)
    .map((tag) => {
      const compact = [...tag.replace(/\s+/g, '')].slice(0, 10).join('');
      return compact ? `#${compact}` : '';
    })
    .filter(Boolean);
}

export function mbtiFits(mbti) {
  const letters = normalizeMbti(mbti);
  if (!letters) return [];
  const chars = [...letters];
  const fits = [letters];
  AXES.forEach((axis, index) => {
    const next = chars.slice();
    next[index] = axis[0] === chars[index] ? axis[1] : axis[0];
    fits.push(next.join(''));
  });
  return fits;
}

function stemLabel(dayMaster, language) {
  if (!STEM_NAMES[dayMaster]) return '';
  if (language === 'en') return EN_STEM[dayMaster];
  if (language === 'ja') return JA_STEM[dayMaster];
  return STEM_NAMES[dayMaster];
}

function characterName(dayMaster, language) {
  if (!CHARACTER_NAMES[dayMaster]) return '';
  if (language === 'en') return EN_CHARACTER[dayMaster];
  if (language === 'ja') return JA_CHARACTER[dayMaster];
  return CHARACTER_NAMES[dayMaster];
}

function zodiacLabel(zodiac, language) {
  const clean = cleanLine(zodiac, 12);
  if (!clean) return '';
  if (language === 'en') return ZODIAC_EN[clean] || clean;
  if (language === 'ja') return ZODIAC_JA[clean] || clean;
  return clean;
}

function partnerPhrase(dayMaster, language) {
  const partner = HARMONY[dayMaster];
  if (!partner) return '';
  if (language === 'en') return `${EN_STEM[partner]} (${EN_CHARACTER[partner]})`;
  if (language === 'ja') return `${JA_STEM[partner]}（${JA_CHARACTER[partner]}）`;
  return `${STEM_NAMES[partner]}(${CHARACTER_NAMES[partner]})`;
}

function hasBatchim(word) {
  const last = [...word].pop() || '';
  const code = last.codePointAt(0) || 0;
  if (code < 0xac00 || code > 0xd7a3) return false;
  return (code - 0xac00) % 28 !== 0;
}

function lookingLines(language, phrase, fits, variant) {
  const list = fits.join('·');
  if (language === 'en') {
    if (!phrase && !fits.length) return ['Someone easy to be around'];
    if (!fits.length) return [`${phrase}, someone who complements me`];
    if (variant === 'short') return [`${phrase} · MBTI ${list}`];
    if (variant === 'mid') return [`${phrase} complements me`, `MBTI ${list}`];
    return [`${phrase} complements me`, `Similar MBTI: ${list}`];
  }
  if (language === 'ja') {
    if (!phrase && !fits.length) return ['気が合いそうな友だちを探しています'];
    if (!fits.length) return [`${phrase}と補い合える人がいいです`];
    if (variant === 'short') return [`${phrase} · MBTI ${list}`];
    if (variant === 'mid') return [`${phrase}と補い合える人`, `MBTI ${list}`];
    return [`${phrase}と補い合える人がいいです`, `MBTIは${list}だと気が合いそう`];
  }
  if (!phrase && !fits.length) return ['서로 잘 맞는 친구를 찾아요'];
  if (!fits.length) return [`${phrase}랑 서로 채워주는 친구를 찾아요`];
  if (variant === 'short') return [`${phrase} · MBTI ${list}`];
  if (variant === 'mid') return [`${phrase}랑 서로 채워주는 사이`, `MBTI ${list}`];
  return [`${phrase}랑 서로 채워주는 사이면 좋겠어요`, `MBTI는 ${list}예요`, '결이 비슷하면 더 좋아요'];
}

export function lookingForCopy(dayMaster, mbti, language = 'ko') {
  const lang = languageOf(language);
  const stem = STEMS.includes(dayMaster) ? dayMaster : '';
  return { title: TITLES[lang], lines: lookingLines(lang, partnerPhrase(stem, lang), mbtiFits(mbti), 'full') };
}

/** X counts most Hangul as 2, ASCII as 1, and a wrapped link as 23. Ranges match twitter-text v3. */
export function xWeightedLength(text) {
  let weight = 0;
  for (const ch of String(text || '')) {
    const cp = ch.codePointAt(0) || 0;
    const light = LIGHT_RANGES.some(([start, end]) => cp >= start && cp <= end);
    weight += light ? 1 : 2;
  }
  return weight;
}

export function postWeight(text) {
  return xWeightedLength(text) + 1 + LINK_WEIGHT;
}

function compose({ language, dayMaster, zodiac, mbti, tags, fits, variant }) {
  const header = language === 'en' ? 'Looking for friends' : language === 'ja' ? '友だち募集' : '트친소';
  const lines = [header, ''];
  const character = characterName(dayMaster, language);
  if (character) {
    if (language === 'en') lines.push(`I'm ${character}`);
    else if (language === 'ja') lines.push(`${character}です`);
    else lines.push(`저는 ${character}${hasBatchim(character) ? '이에요' : '예요'}`);
  }
  const who = [stemLabel(dayMaster, language), mbti, zodiacLabel(zodiac, language)].filter(Boolean);
  if (who.length) lines.push(who.join(' · '));
  if (tags.length) lines.push(tags.join(' '));
  lines.push('', TITLES[language]);
  for (const line of lookingLines(language, partnerPhrase(dayMaster, language), fits, variant)) lines.push(line);
  return lines.join('\n');
}

function hardTrim(text, budget) {
  let value = text;
  while (xWeightedLength(value) > budget && value.length > 1) value = [...value].slice(0, -1).join('').replace(/\s+$/u, '');
  return xWeightedLength(`${value}…`) <= budget ? `${value}…` : value;
}

export function buildSharePost(input = {}) {
  const language = languageOf(input.language);
  const dayMaster = STEMS.includes(input.dayMaster) ? input.dayMaster : stemFromLabel(input.dayMaster || '');
  const zodiac = input.zodiac;
  const mbti = normalizeMbti(input.mbti);
  let tags = shareTags(input.interests);
  let fits = mbtiFits(mbti);
  const variants = ['full', 'mid', 'short'];
  let variantIndex = 0;
  const budget = POST_LIMIT - 1 - LINK_WEIGHT;
  const render = () => compose({ language, dayMaster, zodiac, mbti, tags, fits, variant: variants[variantIndex] });
  let text = render();
  while (xWeightedLength(text) > budget && fits.length > 1) {
    fits = fits.slice(0, -1);
    text = render();
  }
  while (xWeightedLength(text) > budget && variantIndex < variants.length - 1) {
    variantIndex += 1;
    text = render();
  }
  while (xWeightedLength(text) > budget && tags.length > 0) {
    tags = tags.slice(0, -1);
    text = render();
  }
  while (xWeightedLength(text) > budget && fits.length > 0) {
    fits = fits.slice(0, -1);
    text = render();
  }
  if (xWeightedLength(text) > budget) text = hardTrim(text, budget);
  return { text, textWeighted: xWeightedLength(text), weighted: postWeight(text) };
}

export function shareTitle(dayMaster) {
  const stem = STEMS.includes(dayMaster) ? dayMaster : stemFromLabel(dayMaster || '');
  const character = characterName(stem, 'ko');
  return character ? `${character} 트친소 · 블라인드 친구 만들기` : '트친소 · 블라인드 친구 만들기';
}

export function shareBlurb(input = {}) {
  const dayMaster = STEMS.includes(input.dayMaster) ? input.dayMaster : stemFromLabel(input.dayMaster || '');
  const character = characterName(dayMaster, 'ko');
  const mbti = normalizeMbti(input.mbti);
  const zodiac = cleanLine(input.zodiac, 12);
  const tags = shareTags(input.interests);
  const phrase = partnerPhrase(dayMaster, 'ko');
  const who = [STEM_NAMES[dayMaster] || '', mbti, zodiac].filter(Boolean).join(' · ');
  const parts = [];
  if (character) parts.push(`${character} 트친소`);
  if (who) parts.push(who);
  if (tags.length) parts.push(tags.join(' '));
  parts.push(phrase ? `${phrase}랑 서로 채워주는 트친을 찾아요` : '서로 잘 맞는 트친을 찾아요');
  return clip(parts.join(' · '), 170);
}

const EMPTY_PROFILE = { dayMaster: '', mbti: '', zodiac: '', interests: [] };

/** Fields safe to draw. Birth, time, email, and gender are ignored on purpose. */
export function readPublicProfile(raw) {
  let data = null;
  try {
    data = JSON.parse(raw || '');
  } catch {
    data = null;
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ...EMPTY_PROFILE };
  const chart = data.chart && typeof data.chart === 'object' ? data.chart : {};
  const dayMaster = STEMS.includes(chart.dayMaster) ? chart.dayMaster : '';
  return {
    dayMaster,
    mbti: normalizeMbti(data.mbti),
    zodiac: cleanLine(data.zodiac, 12),
    interests: sanitizeInterests(data.interests),
  };
}

/** Profile JSON echoed to crawlers, with birth / email / time removed. */
export function publicProfileJson(raw) {
  let data = null;
  try {
    data = JSON.parse(raw || '');
  } catch {
    return '';
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return '';
  const chart = data.chart && typeof data.chart === 'object'
    ? { pillars: data.chart.pillars ?? null, dayMaster: typeof data.chart.dayMaster === 'string' ? data.chart.dayMaster : '', elements: data.chart.elements ?? null }
    : null;
  return JSON.stringify({
    chart,
    gender: cleanLine(data.gender, 10),
    mbti: normalizeMbti(data.mbti),
    zodiac: cleanLine(data.zodiac, 12),
    interests: sanitizeInterests(data.interests),
    shareId: cleanLine(data.shareId, 40),
  });
}
