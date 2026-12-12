import { describe, expect, it } from 'vitest';
import { scoreMatch } from '../src/match';
import type { MatchProfile } from '../src/match';
const profile = (year: string, day: string, elements: MatchProfile['elements'], tags: string[] = [], mbti: string | null = null): MatchProfile => ({ pillars: { year, month: '甲子', day, hour: null }, elements, tags, mbti });
describe('PLAN 5 matching formula', () => {
  const base = profile('甲子', '甲子', { 목: 2, 화: 1, 토: 1, 금: 1, 수: 1 }, ['음악'], 'INFP');
  it('scores a stem combination and displays within 60-99', () => {
    const other = profile('甲子', '己丑', { 목: 1, 화: 3, 토: 1, 금: 1, 수: 0 }, ['음악'], 'INFP');
    const result = scoreMatch(base, other, { matchMbti: false, matchTopics: false });
    expect(result.raw).toBeGreaterThanOrEqual(30);
    expect(result.display).toBeGreaterThanOrEqual(60);
    expect(result.display).toBeLessThanOrEqual(99);
    expect(result.eligible).toBe(true);
  });
  it('filters out MBTI and topic mismatches when their toggles are on', () => {
    const other = profile('甲子', '甲午', { 목: 1, 화: 1, 토: 1, 금: 1, 수: 2 }, ['영화'], 'ENTP');
    expect(scoreMatch(base, other, { matchMbti: true, matchTopics: false }).eligible).toBe(false);
    expect(scoreMatch(base, other, { matchMbti: false, matchTopics: true }).eligible).toBe(false);
  });
  it('adds optional MBTI and topic points only when filtering is off', () => {
    const other = profile('甲子', '甲子', { 목: 1, 화: 1, 토: 1, 금: 1, 수: 2 }, ['음악'], 'INFP');
    const result = scoreMatch(base, other, { matchMbti: false, matchTopics: false });
    expect(result.reasons).toContain('MBTI도 같아요');
    expect(result.reasons).toContain('관심 주제가 겹쳐요');
  });
  it('hides poor results', () => {
    const other = profile('甲子', '甲午', { 목: 4, 화: 2, 토: 2, 금: 2, 수: 2 });
    expect(scoreMatch(base, other, { matchMbti: false, matchTopics: false }).eligible).toBe(false);
  });
});
