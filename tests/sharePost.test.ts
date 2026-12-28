import { describe, expect, it } from 'vitest';
import handler from '../api/share.mjs';
import {
  CLASH,
  HARMONY,
  POST_LIMIT,
  buildSharePost,
  dajaElement,
  friendList,
  yongElement,
  mbtiFits,
  publicProfileJson,
  readPublicProfile,
  sanitizeInterests,
  shareBlurb,
  shareTitle,
  withXSelfHashtags,
  xIntentPostUrl,
  xSelfHashtags,
  xWeightedLength,
} from '../src/lib/sharePost.mjs';

const MBTIS = ['ISTJ', 'ISFJ', 'INFJ', 'INTJ', 'ISTP', 'ISFP', 'INFP', 'INTP', 'ESTP', 'ESFP', 'ENFP', 'ENTP', 'ESTJ', 'ESFJ', 'ENFJ', 'ENTJ'];
const legacyCommon = (a: string, b: string) => [...a].filter((letter) => b.includes(letter)).length;

describe('트친소 share post', () => {
  it('uses the existing 천간합 and 천간충 tables', () => {
    expect(HARMONY).toEqual({ 갑: '기', 기: '갑', 을: '경', 경: '을', 병: '신', 신: '병', 정: '임', 임: '정', 무: '계', 계: '무' });
    expect(CLASH).toEqual({ 갑: '경', 경: '갑', 을: '신', 신: '을', 병: '임', 임: '병', 정: '계', 계: '정' });
    expect(CLASH.무).toBeUndefined();
    expect(CLASH.기).toBeUndefined();
  });

  it('picks MBTI types with at least 3 shared letters, same threshold as the match summary', () => {
    expect(mbtiFits('ENFJ')).toEqual(['ENFJ', 'INFJ', 'ESFJ', 'ENTJ', 'ENFP']);
    expect(mbtiFits('INFP')).toEqual(['INFP', 'ENFP', 'ISFP', 'INTP', 'INFJ']);
    expect(mbtiFits('')).toEqual([]);
    expect(mbtiFits('nope')).toEqual([]);
    for (const mine of MBTIS) {
      for (const fit of mbtiFits(mine)) expect(legacyCommon(mine, fit)).toBeGreaterThanOrEqual(3);
      for (const other of MBTIS) {
        if (!mbtiFits(mine).includes(other)) expect(legacyCommon(mine, other)).toBeLessThan(3);
      }
    }
  });

  it('keeps the selected interest chips, including custom tags, and drops nothing private', () => {
    const raw = JSON.stringify({
      chart: { dayMaster: '정', pillars: { day: '정묘' }, elements: { 목: 1, 화: 2, 토: 1, 금: 1, 수: 1 } },
      gender: '여성',
      mbti: 'enfj',
      zodiac: '물병자리',
      interests: ['애니', '아이돌', '다꾸', '파란딱지', '나만의태그'],
      birth: { year: 1999, month: 2, day: 20, hour: 3 },
      email: 'secret@example.com',
      shareId: 'abc',
    });
    const pub = readPublicProfile(raw);
    expect(pub).toEqual({ dayMaster: '정', yong: '토', mbti: 'ENFJ', zodiac: '물병자리', interests: ['애니', '아이돌', '다꾸', '파란딱지', '나만의태그'], relations: [], title: '' });
    expect(JSON.stringify(pub)).not.toContain('1999');
    expect(JSON.stringify(pub)).not.toContain('secret@');
    expect(JSON.stringify(pub)).not.toContain('여성');
    const echoed = publicProfileJson(raw);
    expect(echoed).not.toContain('1999');
    expect(echoed).not.toContain('secret@example.com');
    expect(echoed).not.toContain('hour');
    const post = buildSharePost({ dayMaster: pub.dayMaster, zodiac: pub.zodiac, mbti: pub.mbti, interests: pub.interests, yong: pub.yong, elements: { 목: 1, 화: 2, 토: 1, 금: 1, 수: 1 } });
    expect(post.text.startsWith('친구를 찾습니다.')).toBe(true);
    expect(post.text).toContain('애니 · 아이돌 · 다꾸 · 파란딱지 · 나만의태그');
    expect(post.text.endsWith('#오행트친소 #enfj')).toBe(true);
    expect(post.text).not.toContain('#트친소');
    expect(post.text).not.toContain('#애니');
    expect(post.text).not.toMatch(/남자|여자|정화|임수|일간/);
    expect(post.text).not.toMatch(/https?:\/\//);
    expect(post.text).not.toContain('1999');
    expect(post.text).not.toContain('@');
    expect(post.weighted).toBeLessThanOrEqual(POST_LIMIT);
    expect(post.weighted).toBe(post.textWeighted + 24);
  });

  it('writes a second profile from 갑 · INFP and the chips that were actually selected', () => {
    const post = buildSharePost({
      dayMaster: '갑',
      zodiac: '염소자리',
      mbti: 'INFP',
      interests: ['개발자', '독서', '게임', '러닝'],
      yong: '화',
    });
    expect(post.text).toContain('친구를 찾습니다.');
    expect(post.text).toContain('개발자 · 독서 · 게임 · 러닝');
    expect(post.text.endsWith('#오행트친소 #infp')).toBe(true);
    expect(post.text).not.toMatch(/갑목|기토|큰 나무/);
    expect(post.weighted).toBeLessThanOrEqual(POST_LIMIT);
    expect(shareTitle('갑', ['게임'])).toBe('친구를 찾습니다. · 트친소');
    expect(shareBlurb({ dayMaster: '갑', zodiac: '염소자리', mbti: 'INFP', interests: ['개발자', '독서'] })).toContain('#개발자');
    expect(shareBlurb({ dayMaster: '갑', zodiac: '염소자리', mbti: 'INFP', interests: ['개발자'] })).not.toContain('@');
  });

  it('omits tags and MBTI when the person skipped them', () => {
    const post = buildSharePost({ dayMaster: '계', zodiac: '물고기자리', mbti: '', interests: [] });
    expect(post.text.match(/#/g)).toHaveLength(1);
    expect(post.text.endsWith('#오행트친소')).toBe(true);
    expect(post.text).toContain('친구를 찾습니다.');
    expect(post.text).not.toMatch(/[EI][SN][TF][JP]/);
    expect(post.weighted).toBeLessThanOrEqual(POST_LIMIT);
  });

  it('stays inside 280 weighted characters for five long tags', () => {
    const post = buildSharePost({
      dayMaster: '신',
      zodiac: '쌍둥이자리',
      mbti: 'ENTJ',
      interests: ['가나다라마바사아자차', '일이삼사오육칠팔구십', '커스텀태그입니다', '페스티벌모임', 'ABCDEFGHIJ'],
    });
    expect(post.weighted).toBeLessThanOrEqual(POST_LIMIT);
    expect(post.text).toContain('친구를 찾습니다.');
    expect(xWeightedLength('가')).toBe(2);
    expect(xWeightedLength('A')).toBe(1);
    expect(xWeightedLength('·')).toBe(1);
  });

  it('builds a crawler page from the profile without birth or email', () => {
    const profile = JSON.stringify({
      chart: { dayMaster: '정', pillars: { day: '정묘' }, elements: { 화: 2 } },
      gender: '여성',
      mbti: 'ENFJ',
      zodiac: '물병자리',
      interests: ['애니', '아이돌'],
      birth: { year: 1999, month: 2, day: 20, hour: 4 },
      email: 'secret@example.com',
      shareId: 'abc',
    });
    let body = '';
    const response = { statusCode: 0, setHeader() {}, end(html: string) { body = html; } };
    handler({ url: `https://blindfreind.vercel.app/api/share?id=abc&profile=${encodeURIComponent(profile)}`, headers: { host: 'blindfreind.vercel.app' } }, response);
    expect(body).toContain('친구를 찾습니다. · 트친소');
    expect(body).toContain('서로 채워 주는 사이면 더 좋아요');
    expect(body).toContain('#애니');
    expect(body).toContain('stem=%EC%A0%95');
    expect(body).toContain('tag=%EC%95%A0%EB%8B%88');
    expect(body).not.toContain('1999');
    expect(body).not.toContain('secret@example.com');
    expect(body).not.toContain('hour');
  });

  it('lists 용신 stems without repeating the 천간합 partner', () => {
    expect(friendList('계', '토', 'INFP').map((item) => item.text)).toEqual(['무토 친구', '기토 친구', 'INFP·ENFP 친구']);
    expect(friendList('병', '', '').map((item) => item.text)).toEqual(['신금 친구']);
    expect(yongElement({ dayMaster: '계', pillars: { month: '병인' }, elements: { 목: 2, 화: 1, 토: 1, 금: 0, 수: 4 } })).toBe('화');
    expect(yongElement({ dayMaster: '계', pillars: { month: '병인' }, elements: { 목: 3, 화: 2, 토: 1, 금: 0, 수: 2 } })).toBe('금');
  });

  it('puts the title the user wrote (max 20 chars) as the big line', () => {
    const post = buildSharePost({ dayMaster: '계', interests: ['덕질 메이트', '애니'], title: '애니 보고 다꾸하는 트친 구해요 진짜로요 길게' });
    expect(post.text.split('\n')[0]).toBe('애니 보고 다꾸하는 트친 구해요 진짜로'.slice(0, 20));
    expect(post.text).toContain('덕질메이트 · 애니');
    expect(post.text.endsWith('#오행트친소')).toBe(true);
  });

  it('caps interests at the five the picker allows', () => {
    expect(sanitizeInterests(['애니', '아이돌', '다꾸', '게임', '독서', '여섯째'])).toEqual(['애니', '아이돌', '다꾸', '게임', '독서']);
    expect(sanitizeInterests(['  #페스티벌  ', '페스티벌', '', '   '])).toEqual(['페스티벌']);
  });
});

describe('X 전용 본인 해시태그', () => {
  it('uses the chart count rule: unique max of 3 or more is 다자', () => {
    expect(dajaElement({ 목: 3, 화: 2, 토: 1, 금: 1, 수: 1 })).toBe('목');
    expect(dajaElement({ 목: 1, 화: 4, 토: 1, 금: 1, 수: 1 })).toBe('화');
    expect(dajaElement({ 목: 3, 화: 3, 토: 1, 금: 1, 수: 0 })).toBe('');
    expect(dajaElement({ 목: 2, 화: 2, 토: 2, 금: 1, 수: 1 })).toBe('');
    expect(dajaElement(null)).toBe('');
    expect(dajaElement({})).toBe('');
    expect(dajaElement({ 목: 'nope' })).toBe('');
  });

  it('builds self tags, not the partner or 용신 tags', () => {
    expect(xSelfHashtags({ elements: { 목: 4, 화: 1, 토: 1, 금: 1, 수: 1 }, mbti: 'ENFJ' })).toEqual(['#오행트친소', '#목다자', '#enfj']);
    expect(xSelfHashtags({ elements: { 목: 4, 화: 1, 토: 1, 금: 1, 수: 1 }, mbti: '' })).toEqual(['#오행트친소', '#목다자']);
    expect(xSelfHashtags({ mbti: 'infp' })).toEqual(['#오행트친소', '#infp']);
    expect(xSelfHashtags({})).toEqual(['#오행트친소']);
    const post = buildSharePost({
      dayMaster: '정',
      mbti: 'ENFJ',
      yong: '토',
      interests: ['애니'],
      elements: { 목: 3, 화: 2, 토: 1, 금: 1, 수: 1 },
    });
    expect(post.hashtags).toEqual(['#오행트친소', '#목다자', '#enfj']);
    expect(post.text.endsWith('#오행트친소 #목다자 #enfj')).toBe(true);
    expect(post.text).not.toContain('#토다자');
    expect(post.text).not.toContain('#infj');
    expect(post.text).not.toContain('#esfj');
    expect(post.weighted).toBeLessThanOrEqual(POST_LIMIT);
  });

  it('encodes Korean hashtags in the X intent text parameter', () => {
    const text = withXSelfHashtags('친구를 찾습니다.', { elements: { 목: 3, 화: 1, 토: 1, 금: 1, 수: 0 }, mbti: 'ENFJ' });
    const intent = xIntentPostUrl(text, 'https://blindfreind.vercel.app/c/abc');
    const parsed = new URL(intent);
    expect(parsed.origin + parsed.pathname).toBe('https://x.com/intent/post');
    expect(parsed.searchParams.get('hashtags')).toBeNull();
    expect(parsed.searchParams.get('text')).toBe('친구를 찾습니다.\n\n#오행트친소 #목다자 #enfj');
    expect(intent).toContain(encodeURIComponent('#오행트친소'));
    expect(intent).toContain(encodeURIComponent('#목다자'));
    expect(intent).not.toContain('#오행트친소');
  });
});

describe('matchLines (공유 이미지: 저는 이런 사람이랑 잘 맞아요)', () => {
  it('사주 필요한 기운 + MBTI 궁합표 짝', async () => {
    const { matchLines } = await import('../src/lib/sharePost.mjs');
    expect(matchLines('목', 'ESTJ', '양자리').map((l) => l.text)).toEqual(['사주에 목이 많은 사람', 'ISTP 내향형 집콕러']);
  });
  it('MBTI가 없으면 같은 원소 별자리', async () => {
    const { matchLines } = await import('../src/lib/sharePost.mjs');
    expect(matchLines('화', '', '사자자리').map((l) => l.text)).toEqual(['사주에 화가 많은 사람', '양자리·사수자리']);
  });
  it('궁합표 짝은 양쪽 어느 쪽 표에 있어도 짝', async () => {
    const { mbtiBestPair } = await import('../src/lib/sharePost.mjs');
    expect(mbtiBestPair('ESTJ', 'ISTP')).toBe(true);
    expect(mbtiBestPair('ISTP', 'ESTJ')).toBe(true);
    expect(mbtiBestPair('ISTP', 'ISTJ')).toBe(false);
  });
});
