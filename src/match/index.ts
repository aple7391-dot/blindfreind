import type { ElementCounts, Pillars } from '../saju/types';

const STEM_PAIRS = new Set(['갑기', '기갑', '을경', '경을', '병신', '신병', '정임', '임정', '무계', '계무']);
const SIX_COMBINATIONS = new Set(['자축', '축자', '인해', '해인', '묘술', '술묘', '진유', '유진', '사신', '신사', '오미', '미오']);
const THREE_COMBINATIONS = [new Set(['신', '자', '진']), new Set(['해', '묘', '미']), new Set(['인', '오', '술']), new Set(['사', '유', '축'])];
const CLASHES: Record<string, string> = { 자: '오', 오: '자', 축: '미', 미: '축', 인: '신', 신: '인', 묘: '유', 유: '묘', 진: '술', 술: '진', 사: '해', 해: '사' };

export type MatchProfile = {
  pillars: Pillars;
  elements: ElementCounts;
  mbti?: string | null;
  tags?: string[];
};
export type MatchOptions = { matchMbti: boolean; matchTopics: boolean };
export type MatchScore = { raw: number; display: number; reasons: string[]; eligible: boolean };

function rawSajuScore(a: MatchProfile, b: MatchProfile): { score: number; reasons: string[] } {
  let score = STEM_PAIRS.has(`${a.pillars.day[0]}${b.pillars.day[0]}`) ? 30 : 0;
  const reasons: string[] = [];
  if (score) reasons.push('일간 천간합이 잘 맞아요');
  const aBranch = a.pillars.day[1];
  const bBranch = b.pillars.day[1];
  if (SIX_COMBINATIONS.has(`${aBranch}${bBranch}`) || THREE_COMBINATIONS.some((group) => group.has(aBranch) && group.has(bBranch))) {
    score += 20;
    reasons.push('일지 육합·삼합의 결이 좋아요');
  } else if (CLASHES[aBranch] === bBranch) {
    score -= 15;
  }
  const aWeak = Math.min(...Object.values(a.elements));
  const bWeak = Math.min(...Object.values(b.elements));
  const aStrong = Math.max(...Object.values(a.elements));
  const bStrong = Math.max(...Object.values(b.elements));
  const aWeakElements = Object.keys(a.elements).filter((key) => a.elements[key as keyof ElementCounts] === aWeak);
  const bWeakElements = Object.keys(b.elements).filter((key) => b.elements[key as keyof ElementCounts] === bWeak);
  const aStrongElements = Object.keys(a.elements).filter((key) => a.elements[key as keyof ElementCounts] === aStrong);
  const bStrongElements = Object.keys(b.elements).filter((key) => b.elements[key as keyof ElementCounts] === bStrong);
  const aComplements = aWeakElements.some((element) => bStrongElements.includes(element));
  const bComplements = bWeakElements.some((element) => aStrongElements.includes(element));
  if (aComplements || bComplements) {
    score += 20;
    reasons.push('서로 부족한 오행을 채워줘요');
    if (aComplements && bComplements) score += 5;
  }
  return { score: Math.max(0, Math.min(70, score)), reasons };
}

/** Plan formula: saju (0-70), optional MBTI (0-15), optional topic overlap (0-15). */
export function scoreMatch(a: MatchProfile, b: MatchProfile, options: MatchOptions): MatchScore {
  const saju = rawSajuScore(a, b);
  let raw = saju.score;
  const reasons = [...saju.reasons];
  if (options.matchMbti && (!a.mbti || !b.mbti || a.mbti !== b.mbti)) return { raw: saju.score, display: 60, reasons, eligible: false };
  if (!options.matchMbti && a.mbti && b.mbti && a.mbti === b.mbti) {
    raw += 15;
    reasons.push('MBTI도 같아요');
  }
  const topicOverlap = (a.tags ?? []).filter((tag) => (b.tags ?? []).includes(tag)).length;
  if (options.matchTopics && topicOverlap === 0) {
    return { raw, display: 60, reasons, eligible: false };
  }
  const overlap = (a.tags ?? []).filter((tag) => (b.tags ?? []).includes(tag)).length;
  if (!options.matchTopics && overlap > 0) {
    raw += Math.min(15, overlap * 5);
    reasons.push('관심 주제가 겹쳐요');
  }
  raw = Math.min(100, raw);
  // Raw scores below 20 are withheld as poor matches; remaining scores are displayed on a 60–99 scale.
  const eligible = raw >= 20;
  const display = Math.max(60, Math.min(99, 60 + Math.round(raw * 0.39)));
  return { raw, display, reasons, eligible };
}
