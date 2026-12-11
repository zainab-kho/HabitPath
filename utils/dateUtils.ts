// @/utils/dateUtils.ts
// every date helper in the app. there are four kinds of date here, each in its own section:
//   1. the habit day: a day that ends at the reset time (4am by default), not at midnight
//   2. date strings: "YYYY-MM-DD", the form dates are saved in. always local time, never utc
//   3. display: dates and times turned into words for the screen ("Thu, Jan 14", "3:45 PM")
//   4. weeks: which day a week starts on, and the seven dates of a week
// plus a few assignment helpers at the end.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/storage/keys';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/* ============================================================================
   1. HABIT DAY
============================================================================ */

// the habit day a moment belongs to, as "YYYY-MM-DD". before the reset time it still
// counts as the day before, so ticking a habit at 1am counts for yesterday
export const getHabitDate = (
  date: Date | null,
  resetHour: number = 4,
  resetMinute: number = 0
): string => {
  // a copy, so the date passed in isn't changed
  const d = new Date(date ?? new Date());

  const beforeReset =
    d.getHours() < resetHour ||
    (d.getHours() === resetHour && d.getMinutes() < resetMinute);
  if (beforeReset) d.setDate(d.getDate() - 1);

  return formatLocalDate(d);
};

// today's habit day as a Date, at midnight so it stays the same all day
export const getCurrentHabitDay = (resetHour = 4, resetMinute = 0): Date =>
  parseLocalDate(getHabitDate(new Date(), resetHour, resetMinute));

// whether a date falls on today's habit day
export const isToday = (
  date: Date | null,
  resetHour: number = 4,
  resetMinute: number = 0
): boolean => {
  if (!date) return false;
  return getHabitDate(date, resetHour, resetMinute) === getHabitDate(new Date(), resetHour, resetMinute);
};

// the weekday of a date's habit day (0 = sunday, 6 = saturday)
export const getHabitDayOfWeek = (
  date: Date,
  resetHour: number = 4,
  resetMinute: number = 0
): number => parseLocalDate(getHabitDate(date, resetHour, resetMinute)).getDay();

/* ============================================================================
   2. DATE STRINGS ("YYYY-MM-DD")
============================================================================ */

// Date -> "YYYY-MM-DD" in local time
export const formatLocalDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// "YYYY-MM-DD" -> Date at local midnight. new Date("2026-01-14") would read it as utc
// and land on the wrong day west of greenwich, so it's split by hand instead
export const parseLocalDate = (dateString: string): Date => {
  // parseInt, not Number, so a full timestamp ("2026-01-14T09:00") still reads its date part
  const [year, month, day] = dateString.split('-').map(part => parseInt(part, 10));
  return new Date(year, month - 1, day);
};

// today as "YYYY-MM-DD" (the calendar day, not the habit day)
export const getTodayLocal = (): string => formatLocalDate(new Date());

// today plus some days, as "YYYY-MM-DD"
export const addDaysLocal = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return formatLocalDate(d);
};

// a date string plus some days, as "YYYY-MM-DD"
export const addDaysToDate = (dateString: string, days: number): string => {
  const d = parseLocalDate(dateString);
  d.setDate(d.getDate() + days);
  return formatLocalDate(d);
};

// whether a date string is before today. "YYYY-MM-DD" strings sort the same way the dates do
export const isPast = (dateString: string): boolean => dateString < getTodayLocal();

// whole days from one date to another (negative when the second is earlier)
export const daysBetween = (date1: Date, date2: Date): number => {
  const oneDay = 24 * 60 * 60 * 1000;
  return Math.round((date2.getTime() - date1.getTime()) / oneDay);
};

// the day before or after, for the arrows that step through days
export const navigateDate = (currentDate: Date, direction: 'prev' | 'next'): Date => {
  const newDate = new Date(currentDate);
  newDate.setDate(newDate.getDate() + (direction === 'prev' ? -1 : 1));
  return newDate;
};

/* ============================================================================
   3. DISPLAY
============================================================================ */

// "Thu, Jan 14"
export const formatDisplayDate = (date: Date): string =>
  date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

// "YYYY-MM-DD" -> "Thu, Jan 14", or nothing when there's no date
export const formatDisplayDateString = (dateString?: string | null): string => {
  if (!dateString) return '';
  return formatDisplayDate(parseLocalDate(dateString));
};

// the date at the top of a page, "Thu, Jan 14". shows "Loading..." until the date is known
export const formatDateHeader = (date: Date | null): string =>
  date ? formatDisplayDate(date) : 'Loading...';

// "Today", "Tomorrow", or "Thu, Jan 14"
export const getDateLabel = (date: Date): string => {
  const days = daysBetween(parseLocalDate(getTodayLocal()), parseLocalDate(formatLocalDate(date)));
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return formatDisplayDate(date);
};

// "3:45 PM"
export const formatDisplayTime = (date: Date = new Date()): string =>
  date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

// today's weekday name, like "Monday"
export const getTodayWeekday = (): string => DAY_NAMES[new Date().getDay()];

// minutes as a short duration: 90 -> "1h 30m", 600 -> "10h", 45 -> "45m"
export const formatMinutesAsTime = (totalMinutes: number): string => {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = Math.round(totalMinutes % 60);

  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
};

/* ============================================================================
   4. WEEKS
============================================================================ */

// the weekday weeks start on (0 = sunday), picked in settings. it lives here, not in
// react state, so the week helpers can read it anywhere without being passed it
let weekStartDow = 0;

export function setWeekStartDay(day: string) {
  const index = DAY_NAMES.indexOf(day);
  if (index >= 0) weekStartDow = index;
}

export function getWeekStartDow(): number {
  return weekStartDow;
}

// load the saved choice as soon as this file is first imported
AsyncStorage.getItem(STORAGE_KEYS.USER_DAY_OF_WEEK_CHOICE)
  .then(day => { if (day) setWeekStartDay(day); })
  .catch(() => {});

// the seven "YYYY-MM-DD" dates of the week a date falls in, starting on the user's week start day
export const getWeekDatesForDate = (dateStr: string): string[] => {
  const date = parseLocalDate(dateStr);
  // days since the week started
  const offset = (date.getDay() - weekStartDow + 7) % 7;

  const weekStart = new Date(date);
  weekStart.setDate(date.getDate() - offset);

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return formatLocalDate(d);
  });
};

/* ============================================================================
   ASSIGNMENTS
============================================================================ */

// a due date and optional time for an assignment: "Today 3:00 PM", "Tomorrow", "Thu, Jan 14"
export const formatDueDateTimeDisplay = (dateString?: string, timeString?: string): string => {
  if (!dateString) return '';
  const dateStr = getDateLabel(parseLocalDate(dateString));
  return timeString ? `${dateStr} ${timeString}` : dateStr;
};

// sorts assignments soonest due first, with no due date at the end. on the same day the
// earlier time wins (no time counts as noon). still tied: by name, then id, so the order never jumps
export const sortByDueDate = <
  T extends {
    due_date?: string | null;
    due_time?: string | null;
    title?: string | null;
    name?: string | null;
    id?: string | null;
  }
>(
  assignments: T[]
): T[] => {
  const NOON = 12 * 60;

  // "HH:MM" -> minutes since midnight
  const toMinutes = (time?: string | null) => {
    if (!time) return NOON;
    const [hh, mm] = time.split(':').map(Number);
    if (!Number.isFinite(hh) || !Number.isFinite(mm)) return NOON;
    return hh * 60 + mm;
  };

  const byLabel = (a: T, b: T) =>
    (a.title ?? a.name ?? '').toLowerCase().localeCompare((b.title ?? b.name ?? '').toLowerCase()) ||
    (a.id ?? '').toLowerCase().localeCompare((b.id ?? '').toLowerCase());

  return [...assignments].sort((a, b) => {
    if (!a.due_date && !b.due_date) return byLabel(a, b);
    if (!a.due_date) return 1;
    if (!b.due_date) return -1;

    // "YYYY-MM-DD" strings compare the same way the dates do
    if (a.due_date !== b.due_date) return a.due_date < b.due_date ? -1 : 1;

    return toMinutes(a.due_time) - toMinutes(b.due_time) || byLabel(a, b);
  });
};
