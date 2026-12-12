export type Pillars = { year: string; month: string; day: string; hour: string | null };
export type Element = '목' | '화' | '토' | '금' | '수';
export type ElementCounts = Record<Element, number>;
export type SajuChart = { pillars: Pillars; dayMaster: string; elements: ElementCounts };
export type BirthInput = { year: number; month: number; day: number; calendar: 'solar' | 'lunar'; leapMonth?: boolean; hour?: number | null; minute?: number | null };
