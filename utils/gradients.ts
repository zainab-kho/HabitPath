import { useEffect, useState } from 'react';

/* ============================================================
   TIME OF DAY GRADIENTS
============================================================ */

type Gradient = [string, string, ...string[]];

type DayPart =
  | 'sunrise'
  | 'earlyMorning'
  | 'morning'
  | 'earlyAfternoon'
  | 'afternoon'
  | 'earlyEvening'
  | 'evening'
  | 'night';

// dynamic background for HabitPage, one gradient per part of the day
const GRADIENTS: Record<DayPart, Gradient> = {
  sunrise: ['#e0c3fc', '#8ec5fc'],
  earlyMorning: ['#fdfbfb', '#fcc6c6', '#fba3b1'],
  morning: ['#fffafa', '#add8e6'],
  earlyAfternoon: ['#a1c4fd', '#c2e9fb'],
  afternoon: ['#c2e9fb', '#6495ed'],
  earlyEvening: ['#FDF1CB', '#B01041'],
  evening: ['#a8c0ff', '#3f2b96'],
  night: ['#7F5A83', '#0D324D'],
};

// the hour each part starts, in order. night runs from midnight until sunrise
// summer: while daylight saving time is on and the evenings are long
const SUMMER: [number, DayPart][] = [
  [0, 'night'],
  [5, 'sunrise'],
  [7, 'earlyMorning'],
  [9, 'morning'],
  [12, 'earlyAfternoon'],
  [15, 'afternoon'],
  [18, 'earlyEvening'],
  [21, 'evening'],
];

// winter: it gets dark sooner, so the afternoon and evening start earlier
const WINTER: [number, DayPart][] = [
  [0, 'night'],
  [5, 'sunrise'],
  [7, 'earlyMorning'],
  [9, 'morning'],
  [12, 'earlyAfternoon'],
  [14, 'afternoon'],
  [16, 'earlyEvening'],
  [19, 'evening'],
];

// daylight saving time is on when the clock is ahead of the year's standard offset.
// uses the phone's own time zone, so it works outside the us too: in the southern
// hemisphere it's on during their summer, and places without it always get winter
const isDaylightSavingTime = (date: Date): boolean => {
  const january = new Date(date.getFullYear(), 0, 1).getTimezoneOffset();
  const july = new Date(date.getFullYear(), 6, 1).getTimezoneOffset();
  return date.getTimezoneOffset() < Math.max(january, july);
};

export const getGradientForTime = (date: Date = new Date()): Gradient => {
  const schedule = isDaylightSavingTime(date) ? SUMMER : WINTER;
  const hour = date.getHours();

  // the last part that has started by this hour
  let part: DayPart = 'night';
  for (const [start, name] of schedule) {
    if (hour >= start) part = name;
  }
  return GRADIENTS[part];
};

// reactive version — re-checks the hour every minute so the background
// updates on its own instead of only when something forces a re-render
export function useGradientForTime(): [string, string, ...string[]] {
  const [gradient, setGradient] = useState<[string, string, ...string[]]>(getGradientForTime);

  useEffect(() => {
    const id = setInterval(() => {
      setGradient(prev => {
        const next = getGradientForTime();
        // keep the same array reference if unchanged to avoid pointless re-renders
        return prev.join() === next.join() ? prev : next;
      });
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  return gradient;
}