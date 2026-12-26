export const SPEEDS = [120, 360, 720] as const;
export type Speed = (typeof SPEEDS)[number];

export const DAY_LENGTH_S = 43_200;
export const EASING_WINDOW_S = 30;
export const EASING_CAP_LEG_FRACTION = 0.25;
export const TRAIL_LENGTH_S = 600;
export const SLOW_LOAD_MS = 5_000;
export const TIMELINE_STEP_S = 600;
export const TIMELINE_PAGE_S = 3_600;
