/** Launch moment: 5 December 2026, 12:00 AM IST (UTC+05:30). */
export const LAUNCH_AT_ISO = '2026-12-05T00:00:00+05:30';
export const LAUNCH_AT_MS = Date.parse(LAUNCH_AT_ISO);

export interface Remaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isLive: boolean;
}

/** Splits the time left until `targetMs` into days/hours/minutes/seconds. */
export function getRemaining(nowMs: number, targetMs: number = LAUNCH_AT_MS): Remaining {
  const diff = targetMs - nowMs;
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isLive: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    isLive: false,
  };
}
