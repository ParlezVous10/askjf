import type { GooglePlace } from '@/types/restaurant';

type DayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const MINUTES_PER_DAY = 24 * 60;
const MINUTES_PER_WEEK = 7 * MINUTES_PER_DAY;

function dayIndexFromDate(date: Date): DayIndex {
  // JS: 0=Sunday..6=Saturday
  return date.getDay() as DayIndex;
}

function minutesIntoDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

function weekMinutes(date: Date): number {
  return dayIndexFromDate(date) * MINUTES_PER_DAY + minutesIntoDay(date);
}

function toWeekMinute(day: DayIndex, hour: number, minute: number): number {
  return day * MINUTES_PER_DAY + hour * 60 + minute;
}

function normalizeInterval(start: number, end: number): { start: number; end: number } {
  // If end <= start, treat it as wrapping past week boundary.
  // This also covers past-midnight cases when the API doesn't bump close.day.
  if (end <= start) {
    return { start, end: end + MINUTES_PER_WEEK };
  }
  return { start, end };
}

function getActiveClosingWeekMinute(place: GooglePlace, now: Date): number | null {
  const periods = place.regularOpeningHours?.periods;
  if (!periods || periods.length === 0) return null;

  const nowWm = weekMinutes(now);

  // Build intervals in week-minute space.
  const intervals = periods
    .map((p) => {
      if (!p.open) return null;

      const start = toWeekMinute(p.open.day, p.open.hour, p.open.minute);

      // If close is missing, treat as open for 24h from start.
      const rawEnd = p.close
        ? toWeekMinute(p.close.day, p.close.hour, p.close.minute)
        : start + MINUTES_PER_DAY;

      const { start: s, end: e } = normalizeInterval(start, rawEnd);
      return { start: s, end: e };
    })
    .filter((x): x is { start: number; end: number } => Boolean(x));

  // Duplicate intervals into the "next week" to handle Saturday->Sunday wraps.
  const expanded = intervals.flatMap((i) => [i, { start: i.start + MINUTES_PER_WEEK, end: i.end + MINUTES_PER_WEEK }]);

  // Find an interval that contains now.
  // We check both nowWm and nowWm + week to handle being in the wrap-around area.
  const candidates = [nowWm, nowWm + MINUTES_PER_WEEK];

  for (const candidateNow of candidates) {
    const active = expanded.find((i) => candidateNow >= i.start && candidateNow < i.end);
    if (active) return active.end;
  }

  return null;
}

/**
 * Reliability Filter (Operating Hours Buffer)
 * Returns places that are open now AND will remain open at least bufferMinutes from now.
 *
 * Edge cases handled:
 * - Cross-midnight closing times (e.g., closes at 2:00 AM next day)
 * - Week wrap (Saturday night into Sunday)
 */
export function getFilteredByTime<T extends GooglePlace>(places: T[], bufferMinutes: number, now: Date = new Date()): T[] {
  if (!Number.isFinite(bufferMinutes) || bufferMinutes <= 0) return places;

  const nowWm = weekMinutes(now);

  return places.filter((p) => {
    const closingWm = getActiveClosingWeekMinute(p, now);
    if (closingWm === null) return false;

    // Choose the matching "now" basis (same week vs next week) by ensuring diff is non-negative.
    const diffs = [closingWm - nowWm, closingWm - (nowWm + MINUTES_PER_WEEK)].filter((d) => d >= 0);
    const minutesUntilClose = diffs.length > 0 ? Math.min(...diffs) : null;

    if (minutesUntilClose === null) return false;
    return minutesUntilClose >= bufferMinutes;
  });
}
