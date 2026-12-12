import { Lunar, Solar } from 'npm:lunar-javascript@1.7.8';

const STEM_ELEMENT: Record<string, string> = { 갑: '목', 을: '목', 병: '화', 정: '화', 무: '토', 기: '토', 경: '금', 신: '금', 임: '수', 계: '수' };
const BRANCH_ELEMENT: Record<string, string> = { 인: '목', 묘: '목', 사: '화', 오: '화', 진: '토', 술: '토', 축: '토', 미: '토', 신: '금', 유: '금', 해: '수', 자: '수' };
const STEM_KR: Record<string, string> = { 甲:'갑',乙:'을',丙:'병',丁:'정',戊:'무',己:'기',庚:'경',辛:'신',壬:'임',癸:'계' };
const BRANCH_KR: Record<string, string> = { 子:'자',丑:'축',寅:'인',卯:'묘',辰:'진',巳:'사',午:'오',未:'미',申:'신',酉:'유',戌:'술',亥:'해' };
const toKoreanPillar = (value: string) => [...value].map((char) => STEM_KR[char] ?? BRANCH_KR[char] ?? char).join('');
export function serverChart(birth: { year: number; month: number; day: number; calendar: 'solar' | 'lunar'; leapMonth?: boolean; hour?: number | null }) {
  const { year, month, day, hour } = birth;
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day) || year < 1900 || month < 1 || month > 12 || day < 1 || day > 31 || (hour != null && (!Number.isInteger(hour) || hour < 0 || hour > 23))) throw new Error('생년월일을 확인해 주세요.');
  const lunar = birth.calendar === 'lunar'
    ? Lunar.fromYmdHms(year, birth.leapMonth ? -month : month, day, hour ?? 12, 0, 0)
    : Solar.fromYmdHms(year, month, day, hour ?? 12, 0, 0).getLunar();
  const solar = lunar.getSolar(); const now = new Date(); let age = now.getFullYear() - solar.getYear();
  if (now.getMonth() + 1 < solar.getMonth() || (now.getMonth() + 1 === solar.getMonth() && now.getDate() < solar.getDay())) age--;
  if (age < 19) throw new Error('만 19세 이상만 이용할 수 있어요.');
  const eight = lunar.getEightChar(); eight.setSect(2);
  const pillars = { year: toKoreanPillar(eight.getYear()), month: toKoreanPillar(eight.getMonth()), day: toKoreanPillar(eight.getDay()), hour: hour == null ? null : toKoreanPillar(eight.getTime()) };
  const elements = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
  for (const pillar of Object.values(pillars)) {
    if (!pillar) continue;
    const [stem, branch] = [...pillar]; const se = STEM_ELEMENT[stem]; const be = BRANCH_ELEMENT[branch];
    if (se) elements[se as keyof typeof elements]++; if (be) elements[be as keyof typeof elements]++;
  }
  return { pillars, elements };
}
