declare module 'lunar-javascript' {
  export const Solar: {
    fromYmdHms(year: number, month: number, day: number, hour: number, minute: number, second: number): SolarValue;
  };
  type SolarValue = { getLunar(): LunarValue; getYear(): number; getMonth(): number; getDay(): number; getHour(): number; getMinute(): number };
  export const Lunar: {
    fromYmdHms(year: number, month: number, day: number, hour: number, minute: number, second: number): LunarValue;
  };
  type LunarValue = { getSolar(): SolarValue; getEightChar(): {
    setSect(sect: number): void;
    getYear(): string; getMonth(): string; getDay(): string; getTime(): string;
  } };
}
declare module 'mixpanel-browser' {
  interface MixpanelClient {
    init(token: string, options?: Record<string, unknown>): void;
    opt_out_tracking(): void;
    register(properties: Record<string, unknown>): void;
    track(name: string, properties?: Record<string, string | number | boolean>): void;
  }
  const mixpanel: MixpanelClient;
  export default mixpanel;
}

declare const __DEPLOY_DATE__: string;
