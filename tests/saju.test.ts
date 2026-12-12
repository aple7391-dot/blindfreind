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
