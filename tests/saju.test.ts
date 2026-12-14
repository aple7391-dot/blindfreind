import { describe, expect, it } from 'vitest';
import { calculateSaju } from '../src/saju';
import type { BirthInput } from '../src/saju/types';

// Cross-checked against [밑줄사주 1986년 5월 표](https://mitjulsaju.com/manse/1986/05) and [남두성의 음양 만세력](https://wikidocs.net/249577).
// Reference anchor: 1986-05-29 = 丙寅 year / 癸巳 month / 癸酉 day.
const referenceDates = Array.from({ length: 20 }, (_, index) => index + 10);
const dayPillars = ['갑인','을묘','병진','정사','무오','기미','경신','신유','임술','계해','갑자','을축','병인','정묘','무진','기사','경오','신미','임신','계유'];

describe('saju reference cases', () => {
  referenceDates.forEach((day, index) => {
    it(`solar 1986-05-${day} matches the manse calendar day pillar`, () => {
      const result = calculateSaju({ year: 1986, month: 5, day, calendar: 'solar' });
      expect(result.pillars.year).toBe('병인');
      expect(result.pillars.month).toBe('계사');
      expect(result.pillars.day).toBe(dayPillars[index]);
      expect(result.pillars.hour).toBeNull();
      expect(Object.values(result.elements).reduce((sum, value) => sum + value, 0)).toBe(6);
    });
  });
  it('converts a lunar date to the same four pillars as its solar date', () => {
    const lunar = calculateSaju({ year: 1986, month: 4, day: 21, calendar: 'lunar' });
    const solar = calculateSaju({ year: 1986, month: 5, day: 29, calendar: 'solar' });
    expect(lunar.pillars).toEqual(solar.pillars);
  });
  it('converts the 2020 leap fourth lunar month to the official solar date', () => {
    const leap = calculateSaju({ year: 2020, month: 4, day: 1, calendar: 'lunar', leapMonth: true });
    const solar = calculateSaju({ year: 2020, month: 5, day: 23, calendar: 'solar' });
    expect(leap.pillars).toEqual(solar.pillars);
  });
  it('includes the hour pillar only when the user supplied a time', () => {
    const unknown = calculateSaju({ year: 1986, month: 5, day: 29, calendar: 'solar' });
    const known = calculateSaju({ year: 1986, month: 5, day: 29, calendar: 'solar', hour: 12 });
    expect(unknown.pillars.hour).toBeNull();
    expect(known.pillars.hour).toBeTruthy();
    expect(Object.values(known.elements).reduce((sum, value) => sum + value, 0)).toBe(8);
  });
  it('keeps the same calendar day pillar at 23:00 under the chosen sect 2 rule', () => {
    const noon = calculateSaju({ year: 1986, month: 5, day: 29, calendar: 'solar', hour: 12 });
    const late = calculateSaju({ year: 1986, month: 5, day: 29, calendar: 'solar', hour: 23 });
    expect(late.pillars.day).toBe(noon.pillars.day);
    expect(late.pillars.hour).toBeTruthy();
  });
  it('rejects an impossible solar date', () => {
    expect(() => calculateSaju({ year: 1986, month: 2, day: 30, calendar: 'solar' })).toThrow();
  });
});

describe('30분 단위 시간 보정', () => {
  it('23:29는 해시, 23:30부터 자시예요 (KST 30분 보정)', () => {
    const a = calculateSaju({ year: 1999, month: 2, day: 20, calendar: 'solar', hour: 23, minute: 0 });
    const b = calculateSaju({ year: 1999, month: 2, day: 20, calendar: 'solar', hour: 23, minute: 30 });
    expect([...a.pillars.hour!][1]).toBe('해');
    expect([...b.pillars.hour!][1]).toBe('자');
  });
  it('01:00은 아직 자시, 01:30부터 축시예요', () => {
    const a = calculateSaju({ year: 1999, month: 2, day: 20, calendar: 'solar', hour: 1, minute: 0 });
    const b = calculateSaju({ year: 1999, month: 2, day: 20, calendar: 'solar', hour: 1, minute: 30 });
    expect([...a.pillars.hour!][1]).toBe('자');
    expect([...b.pillars.hour!][1]).toBe('축');
  });
  it('시간을 모르면 날짜 기둥은 보정 없이 계산해요', () => {
    expect(calculateSaju({ year: 1999, month: 2, day: 20, calendar: 'solar', hour: null }).pillars.day).toBe('계묘');
  });
});

import { compatScore } from '../src/App';
describe('합 점수: 일간 + 일지 + 양방향 오행', () => {
  const chart = (day: string, month = '병인', elements = { 목: 2, 화: 2, 토: 2, 금: 1, 수: 1 }) => ({ dayMaster: [...day][0], pillars: { year: '기묘', month, day, hour: null }, elements } as never);
  it('같은 일간 관계라도 일지 육합이면 점수가 오르고 충이면 내려가요', () => {
    const base = compatScore(chart('계묘'), chart('무인'), '', '').saju;
    const liuhe = compatScore(chart('계묘'), chart('무술'), '', '').saju; // 묘술 육합
    const clash = compatScore(chart('계묘'), chart('무유'), '', '').saju; // 묘유 충
    expect(liuhe).toBeGreaterThan(base);
    expect(clash).toBeLessThan(base);
  });
  it('천간합이 천간충보다 높아요', () => {
    expect(compatScore(chart('계묘'), chart('무인'), '', '').saju).toBeGreaterThan(compatScore(chart('계묘'), chart('정인'), '', '').saju);
  });
});
