// @/lib/habitTimer.ts
// the habit timer. it's saved as timestamps, not a ticking counter, so it keeps the right time
// when you leave the timer page, lock the phone or close the app: time done is worked out
// from the timestamps whenever something asks for it. only one timer runs at a time
import AsyncStorage from '@react-native-async-storage/async-storage';

import { STORAGE_KEYS } from '@/storage/keys';

export interface ActiveTimer {
  habitId: string;
  // time done in earlier stretches of this session (before the last pause), in ms
  doneMs: number;
  // when the current stretch started, or null while paused
  runningSince: number | null;
  // whole minutes of this session already saved to the habit, so saving again only adds the rest
  savedMinutes: number;
}

/* ============================================================================
   READING
============================================================================ */

export async function getActiveTimer(): Promise<ActiveTimer | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.ACTIVE_TIMER);
    return raw ? (JSON.parse(raw) as ActiveTimer) : null;
  } catch {
    return null;
  }
}

// time done this session, in ms. a clock set backwards never makes it go down
export function elapsedMs(timer: ActiveTimer, now = Date.now()): number {
  const running = timer.runningSince ? Math.max(0, now - timer.runningSince) : 0;
  return timer.doneMs + running;
}

export const elapsedMinutes = (timer: ActiveTimer, now = Date.now()) =>
  Math.floor(elapsedMs(timer, now) / 60000);

/* ============================================================================
   CHANGING
============================================================================ */

async function save(timer: ActiveTimer | null): Promise<void> {
  if (timer) await AsyncStorage.setItem(STORAGE_KEYS.ACTIVE_TIMER, JSON.stringify(timer));
  else await AsyncStorage.removeItem(STORAGE_KEYS.ACTIVE_TIMER);
}

export async function startTimer(habitId: string): Promise<ActiveTimer> {
  const timer: ActiveTimer = { habitId, doneMs: 0, runningSince: Date.now(), savedMinutes: 0 };
  await save(timer);
  return timer;
}

export async function pauseTimer(timer: ActiveTimer): Promise<ActiveTimer> {
  const paused = { ...timer, doneMs: elapsedMs(timer), runningSince: null };
  await save(paused);
  return paused;
}

export async function resumeTimer(timer: ActiveTimer): Promise<ActiveTimer> {
  const running = { ...timer, runningSince: Date.now() };
  await save(running);
  return running;
}

// remembers how many of this session's minutes are already on the habit
export async function markSaved(timer: ActiveTimer, savedMinutes: number): Promise<ActiveTimer> {
  const next = { ...timer, savedMinutes };
  await save(next);
  return next;
}

export async function clearTimer(): Promise<void> {
  await save(null);
}
