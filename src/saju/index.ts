import { Lunar, Solar } from 'lunar-javascript';
import type { BirthInput, Element, ElementCounts, SajuChart } from './types';

const ELEMENTS: Element[] = ['목', '화', '토', '금', '수'];
const STEM_ELEMENT: Record<string, Element> = { 갑: '목', 을: '목', 병: '화', 정: '화', 무: '토', 기: '토', 경: '금', 신: '금', 임: '수', 계: '수' };
const STEM_KR: Record<string, string> = { 甲:'갑',乙:'을',丙:'병',丁:'정',戊:'무',己:'기',庚:'경',辛:'신',壬:'임',癸:'계' };
const BRANCH_KR: Record<string, string> = { 子:'자',丑:'축',寅:'인',卯:'묘',辰:'진',巳:'사',午:'오',未:'미',申:'신',酉:'유',戌:'술',亥:'해' };
const toKoreanPillar = (value: string) => [...value].map((char) => STEM_KR[char] ?? BRANCH_KR[char] ?? char).join('');
const BRANCH_ELEMENT: Record<string, Element> = { 인: '목', 묘: '목', 사: '화', 오: '화', 진: '토', 술: '토', 축: '토', 미: '토', 신: '금', 유: '금', 해: '수', 자: '수' };

function countElements(pillars: Array<string | null>): ElementCounts {
  const counts: ElementCounts = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
  for (const pillar of pillars) {
    if (!pillar) continue;
    const [stem, branch] = [...pillar];
    const stemElement = STEM_ELEMENT[stem];
    const branchElement = BRANCH_ELEMENT[branch];
    if (stemElement) counts[stemElement] += 1;
    if (branchElement) counts[branchElement] += 1;
  }
  return counts;
}

/**
 * 한국 만세력 방식의 시간 보정. 시계 시각(KST, 동경 135도 기준)을 서울 실제 태양시(동경 127.5도 근처)로 맞추려고 30분을 빼요.
 * 그래서 시진 경계가 23:30·01:30·03:30… 처럼 30분에 떨어져요. 1987·1988년 서머타임 기간은 1시간을 더 빼요.
 */
function toSolarTime(solar: ReturnType<typeof Solar.fromYmdHms>) {
  const y = solar.getYear(), m = solar.getMonth(), d = solar.getDay(), h = solar.getHour(), mi = solar.getMinute();
  const t = Date.UTC(y, m - 1, d, h, mi);
  const dst = (y === 1987 && t >= Date.UTC(1987, 4, 10, 2) && t < Date.UTC(1987, 9, 11, 3))
    || (y === 1988 && t >= Date.UTC(1988, 4, 8, 2) && t < Date.UTC(1988, 9, 9, 3));
  const fixed = new Date(t - (30 + (dst ? 60 : 0)) * 60000);
  return Solar.fromYmdHms(fixed.getUTCFullYear(), fixed.getUTCMonth() + 1, fixed.getUTCDate(), fixed.getUTCHours(), fixed.getUTCMinutes(), 0);
}

/** Converts a birth input without retaining or returning the birth date. Lunar leap months use a negative month per lunar-javascript. */
export function calculateSaju(input: BirthInput): SajuChart {
  const { year, month, day, hour } = input;
  if (!Number.isInteger(year) || year < 1900 || year > new Date().getFullYear()) throw new Error('출생연도를 확인해 주세요.');
  if (!Number.isInteger(month) || month < 1 || month > 12) throw new Error('월을 확인해 주세요.');
  if (!Number.isInteger(day) || day < 1 || day > 31) throw new Error('일을 확인해 주세요.');
  if (hour != null && (!Number.isInteger(hour) || hour < 0 || hour > 23)) throw new Error('태어난 시간을 확인해 주세요.');

  const minute = hour == null ? 0 : (input.minute ?? 0);
  if (!Number.isInteger(minute) || minute < 0 || minute > 59) throw new Error('태어난 시간을 확인해 주세요.');
  const solar = input.calendar === 'lunar'
    ? Lunar.fromYmdHms(year, input.leapMonth ? -month : month, day, hour ?? 12, minute, 0).getSolar()
    : Solar.fromYmdHms(year, month, day, hour ?? 12, minute, 0);
  const lunar = (hour == null ? solar : toSolarTime(solar)).getLunar();
  const eight = lunar.getEightChar();
  // Sect 2 treats 23:00 as the current day's day pillar, as used by the library's default school.
  eight.setSect(2);
  const pillars = {
    year: toKoreanPillar(eight.getYear()),
    month: toKoreanPillar(eight.getMonth()),
    day: toKoreanPillar(eight.getDay()),
    hour: hour == null ? null : toKoreanPillar(eight.getTime()),
  };
  const elements = countElements([pillars.year, pillars.month, pillars.day, pillars.hour]);
  const dayMaster = [...pillars.day][0];
  return { pillars, dayMaster, elements };
}

export function weakestElement(counts: ElementCounts): Element {
  return ELEMENTS.reduce((weakest, element) => counts[element] < counts[weakest] ? element : weakest, ELEMENTS[0]);
}

export function strongestElement(counts: ElementCounts): Element {
  return ELEMENTS.reduce((strongest, element) => counts[element] > counts[strongest] ? element : strongest, ELEMENTS[0]);
}

export const dayMasterNames: Record<string, string> = {
  갑: '곧게 자라는 큰 나무', 을: '유연하게 뻗는 풀과 꽃', 병: '한여름의 태양', 정: '은은하게 빛나는 등불',
  무: '묵직하게 품어주는 산', 기: '생명을 키우는 밭', 경: '단단하게 벼린 쇠', 신: '섬세하게 빛나는 보석',
  임: '깊고 넓게 흐르는 물', 계: '촉촉하게 내리는 비',
};
