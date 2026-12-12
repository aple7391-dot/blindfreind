declare module 'lunar-javascript' {
  export const Solar: {
    fromYmdHms(year: number, month: number, day: number, hour: number, minute: number, second: number): { getLunar(): LunarValue };
  };
  export const Lunar: {
    fromYmdHms(year: number, month: number, day: number, hour: number, minute: number, second: number): LunarValue;
  };
  type LunarValue = { getSolar(): { getYear(): number; getMonth(): number; getDay(): number }; getEightChar(): {
    setSect(sect: number): void;
    getYear(): string; getMonth(): string; getDay(): string; getTime(): string;
  } };
}
