// @/lib/habitTimer.ts
// the habit timer. it's saved as timestamps, not a ticking counter, so it keeps the right time
// when you leave the timer page, lock the phone or close the app: time done is worked out
// from the timestamps whenever something asks for it. only one timer runs at a time.
// the timer page and the floating timer bar both read it, and hear about every change
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';

import { cancelTimerGoalAlert, ensureNotificationPermission, scheduleTimerGoalAlert } from '@/lib/notifications';
import { supabase } from '@/lib/supabase';
import { applyIncrementUpdate, mapHabitRow, persistHabitIncrement } from '@/lib/supabase/queries/habit';
import { getResetTime } from '@/lib/supabase/queries/settings';
import { STORAGE_KEYS } from '@/storage/keys';
import { getHabitDate } from '@/utils/dateUtils';
import { getIncrementAmount, getIncrementDate, getTimeProgress } from '@/utils/habitUtils';

export interface ActiveTimer {
  habitId: string;
  // time done in earlier stretches of this session (before the last pause), in ms
  doneMs: number;
  // when the current stretch started, or null while paused
  runningSince: number | null;
  // whole minutes of this session already saved to the habit, so saving again only adds the rest
  savedMinutes: number;

  // a copy of the habit's look and goal, so the floating bar can show it without loading habits
  name?: string;
  icon?: string;
  color?: string;
  goal?: number;
  // minutes logged before this session started
  loggedBefore?: number;
}

export type TimerInfo = Pick<ActiveTimer, 'name' | 'icon' | 'color' | 'goal' | 'loggedBefore'>;

/* ============================================================================
   LISTENERS
============================================================================ */

// told about every change: the new timer (null when it ends), and whether minutes were saved
type Listener = (timer: ActiveTimer | null, saved: boolean) => void;
const listeners = new Set<Listener>();

export function subscribeToTimer(listener: Listener): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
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

// true once this session has reached the habit's goal (only known when the goal was copied in)
export function reachedGoal(timer: ActiveTimer, now = Date.now()): boolean {
  if (!timer.goal || timer.loggedBefore === undefined) return false;
  return timer.loggedBefore + elapsedMs(timer, now) / 60000 >= timer.goal;
}

/* ============================================================================
   CHANGING
============================================================================ */

async function save(timer: ActiveTimer | null, saved = false): Promise<void> {
  if (timer) await AsyncStorage.setItem(STORAGE_KEYS.ACTIVE_TIMER, JSON.stringify(timer));
  else await AsyncStorage.removeItem(STORAGE_KEYS.ACTIVE_TIMER);
  listeners.forEach(listener => listener(timer, saved));
  syncGoalAlert(timer).catch(() => {});
}

// keeps the "goal reached" notification in step: set for when a running timer will reach
// its goal, gone while paused or stopped
async function syncGoalAlert(timer: ActiveTimer | null): Promise<void> {
  if (!timer?.runningSince || !timer.goal || timer.loggedBefore === undefined) {
    await cancelTimerGoalAlert();
    return;
  }
  const leftMs = (timer.goal - timer.loggedBefore) * 60000 - elapsedMs(timer);
  await scheduleTimerGoalAlert(timer.name ?? 'Timer', timer.goal, new Date(Date.now() + leftMs));
}

export async function startTimer(habitId: string, info: TimerInfo = {}): Promise<ActiveTimer> {
  // the goal notification needs permission. asked here, the first time a timer starts
  await ensureNotificationPermission().catch(() => false);
  const timer: ActiveTimer = { habitId, doneMs: 0, runningSince: Date.now(), savedMinutes: 0, ...info };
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

// refreshes the copied look and goal, like after time was added by hand
export async function updateTimerInfo(timer: ActiveTimer, info: TimerInfo): Promise<ActiveTimer> {
  const next = { ...timer, ...info };
  await save(next);
  return next;
}

// remembers how many of this session's minutes are already on the habit
export async function markSaved(timer: ActiveTimer, savedMinutes: number): Promise<ActiveTimer> {
  const next = { ...timer, savedMinutes };
  await save(next, true);
  return next;
}

export async function clearTimer(): Promise<void> {
  await save(null);
}

/* ============================================================================
   SAVING FROM OUTSIDE THE TIMER PAGE
============================================================================ */

/**
 * Puts the session's whole minutes on the habit, never past the goal, for the floating bar
 * (the timer page saves through useHabits instead). Loads just this habit, so it works from
 * any page. upToGoal saves the rest of the goal, for when the goal was reached.
 */
export async function saveTimerToHabit(timer: ActiveTimer, upToGoal = false): Promise<ActiveTimer> {
  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) return timer;

  const { data: row, error } = await supabase
    .from('habits').select('*').eq('id', timer.habitId).eq('user_id', userId).single();
  if (error || !row) return timer;

  const habit = mapHabitRow(row);
  const reset = await getResetTime();
  const now = new Date();
  const date = getIncrementDate(habit, now, reset.hour, reset.minute);
  const todayStr = getHabitDate(now, reset.hour, reset.minute);

  const baseAmount = getIncrementAmount(habit, date) - timer.savedMinutes;
  const loggedBefore = getTimeProgress(habit, todayStr, date) - timer.savedMinutes;
  const room = Math.max(0, (habit.incrementGoal ?? 0) - loggedBefore);
  const minutes = upToGoal ? room : Math.min(elapsedMinutes(timer), room);

  // nothing new to save: still refresh the copied total and goal if they changed elsewhere
  if (minutes === timer.savedMinutes) {
    if (timer.loggedBefore === loggedBefore && timer.goal === habit.incrementGoal) return timer;
    return updateTimerInfo(timer, { loggedBefore, goal: habit.incrementGoal });
  }

  const [updated] = applyIncrementUpdate(habit.id, [habit], date, baseAmount + minutes, reset.hour, reset.minute);
  await persistHabitIncrement(updated, baseAmount + minutes, userId);
  await AsyncStorage.setItem(STORAGE_KEYS.HABITS_DIRTY, '1');
  return markSaved({ ...timer, loggedBefore, goal: habit.incrementGoal }, minutes);
}

/* ============================================================================
   BEFORE CHANGING A HABIT
============================================================================ */

/**
 * Before editing, deleting or archiving a habit: if its timer is running or paused, asks
 * whether to stop it first (saving the time), since a changed goal or a gone habit would
 * leave the timer out of step. Resolves true when it's fine to go on.
 */
export async function confirmStopTimerFor(habitId: string): Promise<boolean> {
  const timer = await getActiveTimer();
  if (!timer || timer.habitId !== habitId) return true;

  return new Promise(resolve => {
    Alert.alert(
      'Timer running',
      'Stop the timer and save your time first?',
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        {
          text: 'Stop and continue',
          onPress: async () => {
            await saveTimerToHabit(await pauseTimer(timer));
            await clearTimer();
            resolve(true);
          },
        },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
