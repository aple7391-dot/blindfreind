const STEM_PAIRS = new Set(['갑기','기갑','을경','경을','병신','신병','정임','임정','무계','계무']);
const SIX = new Set(['자축','축자','인해','해인','묘술','술묘','진유','유진','사신','신사','오미','미오']);
const TRIADS = [new Set(['신','자','진']),new Set(['해','묘','미']),new Set(['인','오','술']),new Set(['사','유','축'])];
const CLASH: Record<string,string> = { 자:'오',오:'자',축:'미',미:'축',인:'신',신:'인',묘:'유',유:'묘',진:'술',술:'진',사:'해',해:'사' };
const ELEMENTS = ['목','화','토','금','수'];
export function scoreMatch(a: any, b: any, options: { matchMbti: boolean; matchTopics: boolean }) {
  let score = STEM_PAIRS.has(`${a.pillars.day[0]}${b.pillars.day[0]}`) ? 30 : 0; const reasons: string[] = [];
  if (score) reasons.push('일간 천간합이 잘 맞아요'); const x = a.pillars.day[1], y = b.pillars.day[1];
  if (SIX.has(`${x}${y}`) || TRIADS.some((group) => group.has(x) && group.has(y))) { score += 20; reasons.push('일지 육합·삼합의 결이 좋아요'); }
  else if (CLASH[x] === y) score -= 15;
  const minA = Math.min(...ELEMENTS.map((e) => a.elements[e])); const minB = Math.min(...ELEMENTS.map((e) => b.elements[e]));
  const maxA = Math.max(...ELEMENTS.map((e) => a.elements[e])); const maxB = Math.max(...ELEMENTS.map((e) => b.elements[e]));
  const aComp = ELEMENTS.some((e) => a.elements[e] === minA && b.elements[e] === maxB); const bComp = ELEMENTS.some((e) => b.elements[e] === minB && a.elements[e] === maxA);
  if (aComp || bComp) { score += 20; if (aComp && bComp) score += 5; reasons.push('서로 부족한 오행을 채워줘요'); }
  score = Math.max(0, Math.min(70, score));
  if (options.matchMbti && (!a.mbti || !b.mbti || a.mbti !== b.mbti)) return { raw: score, display: 60, reasons, eligible: false };
  if (!options.matchMbti && a.mbti && b.mbti && a.mbti === b.mbti) { score += 15; reasons.push('MBTI도 같아요'); }
  const overlap = (a.tags ?? []).filter((tag: string) => (b.tags ?? []).includes(tag)).length;
  if (options.matchTopics && !overlap) return { raw: score, display: 60, reasons, eligible: false };
  if (!options.matchTopics && overlap) { score += Math.min(15, overlap * 5); reasons.push('관심 주제가 겹쳐요'); }
  score = Math.min(100, score); return { raw: score, display: Math.max(60, Math.min(99, 60 + Math.round(score * 0.39))), reasons, eligible: score >= 20 };
}
