import { supabase } from '@/lib/supabase';
import { Habit } from '@/types/Habit';
import { getHabitDate, getWeekDatesForDate } from '@/utils/dateUtils';
import uuid from 'react-native-uuid';


// ─── CREATE ──────────────────────────────────────────────────────────────────

// inserts a habit row. `habitData` is the same column-shaped object NewHabitPage
// builds (snake_case keys). Returns the new row id.
export async function createHabit(
  habitData: Record<string, any>,
  userId: string,
): Promise<string> {
  const id = habitData.id ? String(habitData.id) : String(uuid.v4());
  const { error } = await supabase.from('habits').insert([{
    ...habitData,
    id,
    user_id: userId,
    created_at: new Date().toISOString(),
  }]);
  if (error) throw error;
  return id;
}


// ─── LOAD ────────────────────────────────────────────────────────────────────

/**
 * loads all habits for a user from Supabase, merging completion history
 * with any cached data to avoid losing recent offline completions.
 */
export async function loadHabitsFromSupabase(
  userId: string,
): Promise<Habit[]> {
  try {
    return await fetchHabits(userId);
  } catch (err) {
    console.error('Error: loadHabitsFromSupabase failed', err);
    return [];
  }
}

// same as above, but throws when the request fails instead of returning [].
// the habits page uses this so a failed load (offline) keeps what's on screen
// rather than looking like the user has no habits
export async function fetchHabits(userId: string): Promise<Habit[]> {
  const { data, error } = await supabase
    .from('habits')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data || []).map(mapHabitRow);
}

// maps a raw `habits` row to a Habit
export function mapHabitRow(row: any): Habit {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    icon: row.icon,
    // normalize at the boundary: a null column means a one-time goal, so the
    // rest of the app can trust `frequency` is always a real HabitFrequency
    frequency: row.frequency ?? 'None',
    selectedDays: row.selected_days || [],
    selectedTimeOfDay: row.selected_time_of_day,
    tempTimeOfDay: row.temp_time_of_day ?? undefined,
    tempTimeOfDayDate: row.temp_time_of_day_date ?? undefined,
    displayOrder: row.display_order ?? undefined,
    tempOrder: row.temp_order ?? undefined,
    tempOrderDate: row.temp_order_date ?? undefined,
    tempSelectedDays: row.temp_selected_days ?? undefined,
    tempSelectedDaysWeek: row.temp_selected_days_week ?? undefined,
    // empty = inbox habit: not scheduled anywhere until the user picks a date
    startDate: row.start_date ?? '',
    selectedDate: row.selected_date,
    rewardPoints: row.reward_points || 0,
    completionHistory: row.completion_history || [],
    lastCompletedDate: row.last_completed_date ?? undefined,
    snoozedFrom: row.snoozed_from,
    snoozedUntil: row.snoozed_until,
    skippedDates: row.skipped_dates || [],
    archivedAt: row.archived_at,
    keepUntil: row.keep_until || false,
    remindMe: row.remind_me || false,
    reminderTime: row.reminder_time ?? undefined,
    increment: row.increment || false,
    incrementAmount: row.increment_amount || 0,
    incrementGoal: row.increment_goal || undefined,
    incrementStep: row.increment_step || 1,
    // Sips was renamed to Glasses
    incrementType: row.increment_type === 'Sips' ? 'Glasses' : row.increment_type || undefined,
    incrementHistory: row.increment_history || {},
    timeGoalPeriod: row.time_goal_period === 'day' ? 'day' : 'week',
    subtasks: row.subtasks || [],
    subtaskHistory: row.subtask_history || {},
    path: row.path,
    pathColor: row.path_color,
    customType: row.custom_type ?? undefined,
    customInterval: row.custom_interval ?? undefined,
    monthlyWeek: row.monthly_week ?? undefined,
    monthlyWeekday: row.monthly_weekday ?? undefined,
    monthlyDay: row.monthly_day ?? undefined,
    endDate: row.end_date ?? undefined,
    created_at: row.created_at,
  };
}

// ─── TOGGLE / UPDATE ─────────────────────────────────────────────────────────

// pure state change — no DB. Split from the persist step so callers can apply
// the update synchronously (fixes rapid-tap races where two toggles both read
// a stale snapshot and the second overwrites the first).
export function applyToggleCompletion(
  habitId: string,
  habits: Habit[],
  dateStr: string,
  resetHour: number,
  resetMinute: number
): Habit[] {
  const todayStr = getHabitDate(new Date(), resetHour, resetMinute);

  return habits.map(habit => {
    if (habit.id !== habitId) return habit;

    const history = habit.completionHistory || [];
    const completed = history.includes(dateStr);

    return {
      ...habit,
      completionHistory: completed
        ? history.filter(d => d !== dateStr)
        : [...history, dateStr],
      // the day the completion actually happened — for keepUntil habits the
      // history entry sits on the cycle start, which can be days earlier
      lastCompletedDate: completed ? undefined : todayStr,
      // the main checkbox checks every step, and unchecking it clears them
      ...(habit.subtasks?.length
        ? { subtaskHistory: withCheckedSteps(habit, dateStr, completed ? [] : habit.subtasks.map(t => t.id)) }
        : {}),
    };
  });
}

// pure state change — no DB. checks or unchecks one step, and completes the habit
// once every step is checked (unchecking any step un-completes it)
export function applySubtaskToggle(
  habitId: string,
  subtaskId: string,
  habits: Habit[],
  dateStr: string,
  resetHour: number,
  resetMinute: number,
  // a snoozed habit's first day back: steps checked before the snooze come along
  carryFromDate?: string
): Habit[] {
  const todayStr = getHabitDate(new Date(), resetHour, resetMinute);

  return habits.map(habit => {
    if (habit.id !== habitId) return habit;

    const checked = getCheckedSteps(habit, dateStr, carryFromDate);
    const nextChecked = checked.includes(subtaskId)
      ? checked.filter(id => id !== subtaskId)
      : [...checked, subtaskId];

    // time habits are done by their time goal, so their steps are only a checklist
    if (habit.increment && habit.incrementType === 'Time') {
      return { ...habit, subtaskHistory: withCheckedSteps(habit, dateStr, nextChecked, !!carryFromDate) };
    }

    const allDone = (habit.subtasks ?? []).every(t => nextChecked.includes(t.id));
    const history = habit.completionHistory || [];
    const wasCompleted = history.includes(dateStr);

    return {
      ...habit,
      // on a carry day an empty list is kept, so unchecked steps don't come back
      subtaskHistory: withCheckedSteps(habit, dateStr, nextChecked, !!carryFromDate),
      completionHistory: allDone
        ? (wasCompleted ? history : [...history, dateStr])
        : history.filter(d => d !== dateStr),
      lastCompletedDate: allDone
        ? (wasCompleted ? habit.lastCompletedDate : todayStr)
        : undefined,
    };
  });
}

// saves only the checked steps (for time habits, whose completion the steps don't change)
export async function persistSubtaskHistory(target: Habit, userId: string): Promise<void> {
  const { error } = await supabase
    .from('habits')
    .update({ subtask_history: target.subtaskHistory ?? {} })
    .eq('id', target.id)
    .eq('user_id', userId);
  if (error) throw new Error(`Failed to update habit steps: ${error.message}`);
}

// the steps checked on a date, ignoring any that were deleted from the habit since.
// carryFromDate adds the steps checked on that date too (see applySubtaskToggle)
export function getCheckedSteps(habit: Habit, dateStr: string, carryFromDate?: string): string[] {
  const ids = new Set((habit.subtasks ?? []).map(t => t.id));
  const own = habit.subtaskHistory?.[dateStr];
  // once the day has its own record (even an empty one), it stops carrying
  const checked = own ?? (carryFromDate ? habit.subtaskHistory?.[carryFromDate] ?? [] : []);
  return checked.filter(id => ids.has(id));
}

// subtaskHistory with one date's checked steps replaced (an empty list removes the date)
function withCheckedSteps(
  habit: Habit,
  dateStr: string,
  checked: string[],
  keepEmpty = false,
): Record<string, string[]> {
  const { [dateStr]: _, ...rest } = habit.subtaskHistory ?? {};
  return checked.length || keepEmpty ? { ...rest, [dateStr]: checked } : rest;
}

export async function persistHabitCompletion(target: Habit, userId: string): Promise<void> {
  // supabase returns errors instead of throwing them, so check for one
  const { error } = await supabase
    .from('habits')
    .update({
      completion_history: target.completionHistory,
      // steps and completion are saved together so they can never disagree
      ...(target.subtasks?.length ? { subtask_history: target.subtaskHistory ?? {} } : {}),
    })
    .eq('id', target.id)
    .eq('user_id', userId);
  if (error) throw new Error(`Failed to update habit completion: ${error.message}`);

  // best-effort: column may not exist yet, never block the completion itself
  try {
    await supabase
      .from('habits')
      .update({ last_completed_date: target.lastCompletedDate ?? null })
      .eq('id', target.id)
      .eq('user_id', userId);
  } catch {}
}

export async function toggleHabitCompletion(
  habitId: string,
  habits: Habit[],
  dateStr: string,
  resetHour: number,
  resetMinute: number,
  userId: string
): Promise<Habit[]> {
  const updated = applyToggleCompletion(habitId, habits, dateStr, resetHour, resetMinute);

  const target = updated.find(h => h.id === habitId);
  if (target) await persistHabitCompletion(target, userId);

  return updated;
}

// pure state change — no DB (see applyToggleCompletion for why this is split)
export function applyIncrementUpdate(
  habitId: string,
  habits: Habit[],
  dateStr: string,
  newAmount: number,
  resetHour: number = 4,
  resetMinute: number = 0
): Habit[] {
  const todayStr = getHabitDate(new Date(), resetHour, resetMinute);

  return habits.map(habit => {
    if (habit.id !== habitId) return habit;

    const incrementHistory = habit.incrementHistory || {};

    // keepUntil increments: track the day the goal was actually reached, since
    // the increment history sits on the cycle start
    let lastCompletedDate = habit.lastCompletedDate;
    if (habit.keepUntil && habit.increment) {
      const goal = habit.incrementGoal && habit.incrementGoal > 0 ? habit.incrementGoal : 1;
      if (newAmount >= goal) lastCompletedDate = todayStr;
      else lastCompletedDate = undefined;
    }

    // one-time habits have a single lifetime total (their readers SUM all
    // buckets) — consolidate into one bucket on every write so the stored
    // history matches the newAmount instead of double-counting old buckets
    const isOneTime = !habit.frequency || habit.frequency === 'None';

    return {
      ...habit,
      incrementAmount: newAmount,
      incrementHistory: isOneTime
        ? { [dateStr]: newAmount }
        : { ...incrementHistory, [dateStr]: newAmount },
      lastCompletedDate,
    };
  });
}

export async function persistHabitIncrement(target: Habit, newAmount: number, userId: string): Promise<void> {
  const { error } = await supabase
    .from('habits')
    .update({
      increment_amount: newAmount,
      increment_history: target.incrementHistory,
    })
    .eq('id', target.id)
    .eq('user_id', userId);

  if (error) throw new Error(`Failed to update habit increment: ${error.message}`);

  // best-effort, separate so a missing column never blocks the increment
  if (target.keepUntil && target.increment) {
    try {
      await supabase
        .from('habits')
        .update({ last_completed_date: target.lastCompletedDate ?? null })
        .eq('id', target.id)
        .eq('user_id', userId);
    } catch {}
  }
}

export async function updateHabitIncrement(
  habitId: string,
  habits: Habit[],
  dateStr: string,
  newAmount: number,
  userId: string,
  resetHour: number = 4,
  resetMinute: number = 0
): Promise<Habit[]> {
  const updated = applyIncrementUpdate(habitId, habits, dateStr, newAmount, resetHour, resetMinute);

  const target = updated.find(h => h.id === habitId);
  if (target) await persistHabitIncrement(target, newAmount, userId);

  return updated;
}

// ─── SNOOZE / SKIP / DELETE ───────────────────────────────────────────────────

/**
 * Snooze a habit until a specific date (YYYY-MM-DD string, no time component).
 * Pass `null` as snoozeDateStr to undo a snooze.
 */
export async function snoozeHabit(
  habitId: string,
  habits: Habit[],
  snoozeDateStr: string | null,
  userId: string,
  snoozedFrom?: string
): Promise<Habit[]> {
  const target = habits.find(h => h.id === habitId);
  const clearArchive = target?.keepUntil && snoozeDateStr;

  const updated = habits.map(h =>
    h.id === habitId
      ? {
          ...h,
          snoozedUntil: snoozeDateStr ?? undefined,
          snoozedFrom: snoozedFrom ?? undefined,
          ...(clearArchive ? { archivedAt: undefined } : {}),
        }
      : h
  );

  await supabase
    .from('habits')
    .update({
      snoozed_until: snoozeDateStr,
      snoozed_from: snoozedFrom ?? null,
      ...(clearArchive ? { archived_at: null } : {}),
    })
    .eq('id', habitId)
    .eq('user_id', userId);

  return updated;
}

/**
 * Skip a habit for a specific date.
 * - Repeating habits: adds dateStr to skippedDates array
 * - One-time habits (freq = None): archives the habit, since its only
 *   occurrence is now dealt with. That includes keepUntil one-offs — skipping
 *   one retires it rather than letting it carry forward forever.
 */
export async function skipHabit(
  habitId: string,
  habits: Habit[],
  dateStr: string,
  userId: string
): Promise<Habit[]> {
  const target = habits.find(h => h.id === habitId);
  if (!target) return habits;

  // week goals are week-scoped: the skip is recorded on the week's start day,
  // which is what getHabitStatus checks — so the whole week reads as skipped
  // and the goal comes back fresh on its next occurrence (next week / next month)
  if (target.frequency === 'Weekly Goal') {
    dateStr = getWeekDatesForDate(dateStr)[0];
  }

  const isOneTime = !target.frequency || target.frequency === 'None';

  if (isOneTime) {
    const archiveIso = new Date().toISOString();

    const updated = habits.map(h => {
      if (h.id !== habitId) return h;

      const currentSkipped = h.skippedDates || [];
      const nextSkipped = currentSkipped.includes(dateStr)
        ? currentSkipped
        : [...currentSkipped, dateStr];

      return {
        ...h,
        skippedDates: nextSkipped,
        archivedAt: archiveIso,
      };
    });

    const updatedTarget = updated.find(h => h.id === habitId);

    await supabase
      .from('habits')
      .update({
        skipped_dates: updatedTarget?.skippedDates ?? [dateStr],
        archived_at: archiveIso,
      })
      .eq('id', habitId)
      .eq('user_id', userId);

    return updated;
  }

  // repeating habits: append to skippedDates
  const updated = habits.map(h => {
    if (h.id !== habitId) return h;
    const currentSkipped = h.skippedDates || [];
    if (currentSkipped.includes(dateStr)) return h;
    return { ...h, skippedDates: [...currentSkipped, dateStr] };
  });

  const updatedTarget = updated.find(h => h.id === habitId);
  if (updatedTarget) {
    await supabase
      .from('habits')
      .update({ skipped_dates: updatedTarget.skippedDates })
      .eq('id', habitId)
      .eq('user_id', userId);
  }

  return updated;
}

export async function unskipHabit(
  habitId: string,
  habits: Habit[],
  dateStr: string,
  userId: string
): Promise<Habit[]> {
  // mirror skipHabit: week goals record their skip on the week's start day
  const unskipTarget = habits.find(h => h.id === habitId);
  if (unskipTarget?.frequency === 'Weekly Goal') {
    dateStr = getWeekDatesForDate(dateStr)[0];
  }

  // skipping a one-off archives it, so unskipping has to bring it back
  const wasArchivedBySkip = !unskipTarget?.frequency || unskipTarget.frequency === 'None';

  const updated = habits.map(h => {
    if (h.id !== habitId) return h;
    return {
      ...h,
      skippedDates: (h.skippedDates ?? []).filter(d => d !== dateStr),
      ...(wasArchivedBySkip ? { archivedAt: undefined } : {}),
    };
  });

  const target = updated.find(h => h.id === habitId);
  if (target) {
    await supabase
      .from('habits')
      .update({
        skipped_dates: target.skippedDates,
        ...(wasArchivedBySkip ? { archived_at: null } : {}),
      })
      .eq('id', habitId)
      .eq('user_id', userId);
  }

  return updated;
}

export async function deleteHabit(
  habitId: string,
  habits: Habit[],
  userId: string
): Promise<Habit[]> {
  await supabase
    .from('habits')
    .delete()
    .eq('id', habitId)
    .eq('user_id', userId);

  return habits.filter(h => h.id !== habitId);
}

// soft-hide a habit — stamps archived_at; the row stays in the DB so it can be
// restored later. Returns the list with archivedAt applied.
export async function archiveHabit(
  habitId: string,
  habits: Habit[],
  userId: string,
  archivedAt: string = new Date().toISOString()
): Promise<Habit[]> {
  const { error } = await supabase
    .from('habits')
    .update({ archived_at: archivedAt })
    .eq('id', habitId)
    .eq('user_id', userId);
  if (error) throw error;

  return habits.map(h => (h.id === habitId ? { ...h, archivedAt } : h));
}

