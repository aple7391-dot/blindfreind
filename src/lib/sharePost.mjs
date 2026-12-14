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
const BRANCH_ELEMENTS = { 인: '목', 묘: '목', 사: '화', 오: '화', 진: '토', 술: '토', 축: '토', 미: '토', 신: '금', 유: '금', 해: '수', 자: '수' };
const GENERATING = { 목: '수', 화: '목', 토: '화', 금: '토', 수: '금' };
const GENERATED_BY = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };
const CONTROLLING = { 목: '토', 화: '금', 토: '수', 금: '목', 수: '화' };
const CONTROL_BY = { 목: '금', 화: '수', 토: '목', 금: '화', 수: '토' };

/** 용신 (helpful element). Same rule as App.tsx useElement. Needs dayMaster, pillars.month, elements. */
export function yongElement(chart) {
  if (!chart || !STEMS.includes(chart.dayMaster) || !chart.elements) return '';
  const day = ELEMENTS[chart.dayMaster];
  const monthBranch = [...(chart.pillars?.month || '')][1] || '';
  const season = BRANCH_ELEMENTS[monthBranch] || day;
  const strong = [day, GENERATING[day]].includes(season) || (chart.elements[day] ?? 0) >= 3;
  if (!strong) return GENERATING[day];
  const candidates = [GENERATED_BY[day], CONTROLLING[day], CONTROL_BY[day]];
  return candidates.sort((a, b) => (chart.elements[a] ?? 0) - (chart.elements[b] ?? 0))[0] || GENERATING[day];
}

/**
 * "친구 찾아요" list. Gender-free on purpose: 천간합 and 용신 read the same for any gender in a friendship.
 * partner: 천간합 짝 · yong: 용신 오행의 천간 (짝과 겹치면 빼요) · mbti: 나 + 한 글자만 다른 유형 1개.
 */
export function friendList(dayMaster, yong, mbti, language = 'ko') {
  const lang = languageOf(language);
  const stem = STEMS.includes(dayMaster) ? dayMaster : '';
  const partner = HARMONY[stem];
  const name = (st) => (lang === 'en' ? EN_STEM[st] : lang === 'ja' ? JA_STEM[st] : STEM_NAMES[st]);
  const friend = lang === 'en' ? ' friend' : lang === 'ja' ? 'の友だち' : ' 친구';
  const items = [];
  if (partner) items.push({ kind: 'partner', stem: partner, element: ELEMENTS[partner], text: `${name(partner)}${friend}` });
  const yongStems = STEMS.filter((st) => ELEMENTS[st] === yong && st !== partner);
  if (yongStems.length) items.push({ kind: 'yong', stem: yongStems[0], element: yong, text: `${yongStems.map(name).join(lang === 'en' ? ' / ' : '·')}${friend}` });
  const fits = mbtiFits(mbti).slice(0, 2);
  if (fits.length) items.push({ kind: 'mbti', text: `${fits.join(lang === 'en' ? ' / ' : '·')}${friend}` });
  return items;
}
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

function josa(word, withBatchim, without) {
  return hasBatchim(word) ? withBatchim : without;
}

/**
 * "이런 트친 찾아요" items, written as the kind of person wanted (not as my own traits).
 * partner: 천간합 짝 · mbti: up to 3 types with ≥3 shared letters (mine first).
 */
export function lookingItems(dayMaster, mbti, language = 'ko', maxTypes = 3) {
  const lang = languageOf(language);
  const stem = STEMS.includes(dayMaster) ? dayMaster : '';
  const partner = HARMONY[stem];
  const fits = mbtiFits(mbti).slice(0, maxTypes);
  const list = fits.join('·');
  const items = [];
  if (lang === 'en') {
    if (partner) items.push({ kind: 'partner', stem: partner, text: `${EN_STEM[partner]} (${EN_CHARACTER[partner]}), someone who fills my gaps` });
    if (fits.length) items.push({ kind: 'mbti', text: `A similar MBTI, like ${list}` });
    if (!items.length) items.push({ kind: 'any', text: 'Someone easy to be around' });
    return items;
  }
  if (lang === 'ja') {
    if (partner) items.push({ kind: 'partner', stem: partner, text: `${JA_STEM[partner]}（${JA_CHARACTER[partner]}）と補い合える人` });
    if (fits.length) items.push({ kind: 'mbti', text: `MBTIは${list}みたいに近い人` });
    if (!items.length) items.push({ kind: 'any', text: '気が合いそうな人' });
    return items;
  }
  if (partner) items.push({ kind: 'partner', stem: partner, text: `${STEM_NAMES[partner]}(${CHARACTER_NAMES[partner]})${josa(STEM_NAMES[partner], '이랑', '랑')} 서로 채워주는\u00a0분` });
  if (fits.length) items.push({ kind: 'mbti', text: `MBTI는 ${list}처럼 결이 비슷한\u00a0분` });
  if (!items.length) items.push({ kind: 'any', text: '서로 잘 맞는 분' });
  return items;
}

export function lookingForCopy(dayMaster, mbti, language = 'ko') {
  const lang = languageOf(language);
  return { title: TITLES[lang], lines: lookingItems(dayMaster, mbti, lang).map((item) => item.text) };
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

function compose({ language, dayMaster, zodiac, mbti, yong, tags, withMbti, withHint, withMe }) {
  const head = language === 'en' ? '#LookingForFriends' : language === 'ja' ? '#友だち募集' : '#트친소 친구 찾아요';
  const lines = [head, ''];
  for (const item of friendList(dayMaster, yong, withMbti ? mbti : '', language)) lines.push(`• ${item.text}`);
  if (tags.length) lines.push(language === 'en' ? `• Into ${tags.join(' ')}` : language === 'ja' ? `• ${tags.join(' ')}が好きな友だち` : `• ${tags.join(' ')} 좋아하는 친구`);
  const character = characterName(dayMaster, language);
  const who = [stemLabel(dayMaster, language), mbti, zodiacLabel(zodiac, language)].filter(Boolean).join('·');
  if (withMe && (character || who)) {
    lines.push('');
    lines.push(language === 'en' ? `Me: ${character}${who ? ` (${who})` : ''}` : language === 'ja' ? `わたし: ${character}${who ? `（${who}）` : ''}` : `저는 ${character}${who ? `(${who})` : ''}`);
  }
  if (withHint) {
    if (!withMe) lines.push('');
    lines.push(language === 'en' ? 'Not sure which friend you are? 10 sec at the link ↓' : language === 'ja' ? '自分がどれか気になったらリンクで10秒 ↓' : '내가 무슨 친구인지는 링크에서 10초 ↓');
  }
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
  const opts = { language, dayMaster, zodiac: input.zodiac, mbti: normalizeMbti(input.mbti), yong: ELEMENT_COLOR[input.yong] ? input.yong : '', tags: shareTags(input.interests), withMbti: true, withHint: true, withMe: true };
  const budget = POST_LIMIT - 1 - LINK_WEIGHT;
  let text = compose(opts);
  // Shorten in the order a reader misses least.
  const steps = [() => { opts.withMe = false; }, () => { opts.withHint = false; }];
  for (const step of steps) {
    if (xWeightedLength(text) <= budget) break;
    step();
    text = compose(opts);
  }
  while (xWeightedLength(text) > budget && opts.tags.length > 0) {
    opts.tags = opts.tags.slice(0, -1);
    text = compose(opts);
  }
  if (xWeightedLength(text) > budget) { opts.withMbti = false; text = compose(opts); }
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
  const list = friendList(dayMaster, ELEMENT_COLOR[input.yong] ? input.yong : '', normalizeMbti(input.mbti), 'ko').map((item) => item.text);
  const tags = shareTags(input.interests);
  if (tags.length) list.push(`${tags.join(' ')} 좋아하는 친구`);
  const parts = [`${character ? `${character} ` : ''}트친소 · 친구 찾아요`, list.join(', ') || '서로 잘 맞는 친구'];
  return clip(parts.join(' · '), 170);
}

const EMPTY_PROFILE = { dayMaster: '', yong: '', mbti: '', zodiac: '', interests: [] };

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
    yong: yongElement({ dayMaster, pillars: chart.pillars, elements: chart.elements }),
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
