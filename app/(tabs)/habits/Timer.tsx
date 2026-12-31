// @/app/(tabs)/habits/Timer.tsx
// the timer for a habit with a time goal. it starts as soon as the page opens, counts up,
// and keeps running if you leave the page or lock the phone (see lib/habitTimer.ts).
// pausing and stopping save the minutes to the habit, and reaching the goal stops it by itself
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useKeepAwake } from 'expo-keep-awake';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { COLORS, HABIT_COLORS, OPACITY, withOpacity } from '@/colors';
import { HABIT_ICONS, SYSTEM_ICONS } from '@/constants';
import { useAuth } from '@/contexts/AuthContext';
import { useHabits } from '@/hooks/useHabits';
import { createHabit, getCheckedSteps, persistSubtaskHistory } from '@/lib/supabase/queries/habit';
import LeftoverTasksModal from '@/modals/habits/LeftoverTasksModal';
import { STORAGE_KEYS } from '@/storage/keys';
import {
  ActiveTimer,
  clearTimer,
  elapsedMs,
  getActiveTimer,
  pauseTimer,
  resumeTimer,
  saveTimerToHabit,
  startTimer,
} from '@/lib/habitTimer';
import { fontStyles } from '@/styles';
import { Habit } from '@/types/Habit';
import PageContainer from '@/ui/PageContainer';
import PercentBar from '@/ui/PercentBar';
import ShadowBox from '@/ui/ShadowBox';
import { formatMinutesAsTime, getHabitDate } from '@/utils/dateUtils';
import { getCompletionDate, getIncrementDate, getTimeProgress, isHabitActiveToday } from '@/utils/habitUtils';

/* ============================================================================
   HELPERS
============================================================================ */

// 3725000 ms -> "01:02:05"
function formatClock(ms: number): string {
  const total = Math.floor(ms / 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
}

/* ============================================================================
   TIMER PAGE
============================================================================ */

export default function TimerPage() {
  useKeepAwake();
  const router = useRouter();
  // the habit comes along from the list, so the page shows right away instead of waiting
  // for the habits to load
  // resume: opened with a play button, so a paused timer picks back up (the floating bar
  // just opens the page, leaving it paused)
  // color: the path color, passed along so the gradient is right from the first frame
  const { habitId, habitData, resume, color: colorParam } =
    useLocalSearchParams<{ habitId: string; habitData?: string; resume?: string; color?: string }>();
  const initialHabit = useMemo<Habit | undefined>(() => {
    try { return habitData ? JSON.parse(habitData) : undefined; } catch { return undefined; }
  }, [habitData]);
  const today = useMemo(() => new Date(), []);
  const { user } = useAuth();
  const { allHabits, resetTime, toggleSubtask, getCheckedSubtasks } = useHabits(today);
  // the loaded copy, for checking off steps (which saves through useHabits)
  const loadedHabit = allHabits.find(h => h.id === habitId);

  // the copy from the list is the freshest (it already has time added a moment ago, which a
  // load from Supabase can miss if that save hasn't landed yet), so it's preferred
  const habit = initialHabit ?? allHabits.find(h => h.id === habitId);
  const [timer, setTimer] = useState<ActiveTimer | null>(null);
  const [now, setNow] = useState(Date.now());
  const [finished, setFinished] = useState(false);
  const [showLeftovers, setShowLeftovers] = useState(false);
  const opened = useRef(false);

  // the habit's look, goal and time logged so far, copied onto the timer. the page and the
  // floating bar show these, and every save refreshes them from Supabase
  const infoFor = useCallback((h: Habit) => ({
    name: h.name,
    icon: h.icon,
    color: h.pathColor || COLORS.Primary,
    goal: h.incrementGoal ?? 0,
    loggedBefore: getTimeProgress(
      h,
      getHabitDate(today, resetTime.hour, resetTime.minute),
      getIncrementDate(h, today, resetTime.hour, resetTime.minute),
    ),
  }), [today, resetTime]);

  /* ---------- open: pick up this habit's timer, or start one ---------- */

  useEffect(() => {
    if (!habit || opened.current) return;
    opened.current = true;

    (async () => {
      const existing = await getActiveTimer();

      if (existing?.habitId === habit.id) {
        setTimer(resume === '1' && !existing.runningSince ? await resumeTimer(existing) : existing);
        return;
      }

      // only one timer at a time
      if (existing) {
        Alert.alert(
          'Another timer is running',
          `Stop the timer for "${existing.name ?? 'another habit'}" and start this one? Its time will be saved.`,
          [
            { text: 'Cancel', style: 'cancel', onPress: () => router.back() },
            {
              text: 'Stop and start',
              onPress: async () => {
                await saveTimerToHabit(await pauseTimer(existing));
                setTimer(await startTimer(habit.id, infoFor(habit)));
              },
            },
          ]
        );
        return;
      }

      setTimer(await startTimer(habit.id, infoFor(habit)));
    })();
  }, [habit, router, resume, infoFor]);

  /* ---------- tick once a second while running ---------- */

  useEffect(() => {
    if (!timer?.runningSince || finished) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [timer?.runningSince, finished]);

  // the habit's steps, and which are checked today
  const steps = habit?.subtasks ?? [];
  // until the habits load, the copy from the list says which are checked, so they don't flash unchecked
  const checkedSteps = loadedHabit
    ? getCheckedSubtasks(loadedHabit)
    : habit ? getCheckedSteps(habit, getCompletionDate(habit, today, resetTime.hour, resetTime.minute)) : [];
  const leftovers = steps.filter(t => !checkedSteps.includes(t.id));

  const sessionMs = timer ? elapsedMs(timer, now) : 0;
  const fallback = habit ? infoFor(habit) : null;
  const loggedBefore = timer?.loggedBefore ?? fallback?.loggedBefore ?? 0;
  const goal = timer?.goal || fallback?.goal || 0;
  const doneMinutes = timer ? loggedBefore + sessionMs / 60000 : 0;
  const pct = goal > 0 ? Math.min(doneMinutes / goal, 1) : 0;

  /* ---------- reaching the goal stops it ---------- */

  useEffect(() => {
    if (!timer || finished || goal <= 0 || doneMinutes < goal) return;
    setFinished(true);
    (async () => {
      await saveTimerToHabit(timer, true);
      await clearTimer();
      // steps still open: ask what to do with them
      if (leftovers.length > 0) setShowLeftovers(true);
    })();
  }, [timer, finished, goal, doneMinutes, leftovers.length]);

  // checking a step here saves it; the habit list reloads when you go back
  const handleToggleStep = async (subtaskId: string) => {
    await toggleSubtask(habitId, subtaskId);
    await AsyncStorage.setItem(STORAGE_KEYS.HABITS_DIRTY, '1');
  };

  /* ---------- leftover steps at the goal ---------- */

  // on the habit's next scheduled day, the steps finished today start checked, so only the
  // leftovers are open
  const handleMoveToNext = async () => {
    if (!loadedHabit || !user) return;
    const next = new Date(today);
    for (let i = 1; i <= 60; i++) {
      next.setDate(next.getDate() + 1);
      if (isHabitActiveToday(loadedHabit, next, resetTime.hour, resetTime.minute)) {
        const nextDate = getHabitDate(next, resetTime.hour, resetTime.minute);
        await persistSubtaskHistory(
          { ...loadedHabit, subtaskHistory: { ...loadedHabit.subtaskHistory, [nextDate]: checkedSteps } },
          user.id,
        );
        await AsyncStorage.setItem(STORAGE_KEYS.HABITS_DIRTY, '1');
        break;
      }
    }
    setShowLeftovers(false);
  };

  // a one-time habit for tomorrow holding just the unfinished steps
  const handleNewHabit = async () => {
    if (!loadedHabit || !user) return;
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    await createHabit({
      name: `${loadedHabit.name} (leftover)`,
      icon: loadedHabit.icon,
      frequency: 'None',
      start_date: getHabitDate(tomorrow, resetTime.hour, resetTime.minute),
      selected_date: 'Tomorrow',
      selected_time_of_day: loadedHabit.selectedTimeOfDay ?? 'Anytime',
      reward_points: 0,
      path: loadedHabit.path ?? null,
      path_color: loadedHabit.pathColor ?? null,
      subtasks: leftovers,
    }, user.id);
    await AsyncStorage.setItem(STORAGE_KEYS.HABITS_DIRTY, '1');
    setShowLeftovers(false);
  };

  /* ---------- buttons ---------- */

  // saving reads the habit fresh from Supabase, so it always adds to the latest total
  const handlePauseResume = async () => {
    if (!timer) return;
    if (timer.runningSince) setTimer(await saveTimerToHabit(await pauseTimer(timer)));
    else setTimer(await resumeTimer(timer));
  };

  const handleStop = async () => {
    if (timer && !finished) {
      await saveTimerToHabit(await pauseTimer(timer));
      await clearTimer();
    }
    router.back();
  };

  // leaving keeps the timer running; save what's done so far so the habit list shows it
  const handleMinimize = async () => {
    if (timer && !finished) setTimer(await saveTimerToHabit(timer));
    router.back();
  };

  /* ---------- page ---------- */

  const color = habit?.pathColor || colorParam || COLORS.Primary;
  const running = !!timer?.runningSince && !finished;

  return (
    <View style={styles.page}>
      <LinearGradient
        colors={[withOpacity(color, 0.12), withOpacity(color, 0.55)]}
        style={StyleSheet.absoluteFill}
      />
      <PageContainer>
        {/* back to the habits, with the timer still running */}
        <Pressable onPress={handleMinimize} hitSlop={15} style={styles.back}>
          <Image source={SYSTEM_ICONS.sortLeft} style={styles.backIcon} />
        </Pressable>

        {habit && (
          <View style={styles.center}>
            <Image source={HABIT_ICONS[habit.icon]} style={styles.habitIcon} />
            <Text style={[fontStyles.h2, styles.name]} numberOfLines={2}>{habit.name}</Text>

            {/* the habit's whole time today (or this week), not just this session, so starting
                again carries on from where it was. (chunks will count their own time later) */}
            <Text style={styles.clock}>{formatClock(loggedBefore * 60000 + sessionMs)}</Text>

            {/* time done out of the goal, this session included. the same bar as the habits page */}
            <View style={styles.bar}>
              <PercentBar
                percent={pct * 100}
                color={finished ? COLORS.Accent : HABIT_COLORS.Progress}
                label={finished
                  ? 'Goal reached'
                  : `${formatMinutesAsTime(Math.floor(doneMinutes))} / ${formatMinutesAsTime(goal)}`}
              />
            </View>

            {/* the habit's steps, checkable while the clock runs. scrolls when there are many */}
            {steps.length > 0 && (
              <ScrollView style={styles.steps} contentContainerStyle={styles.stepsContent}>
                {steps.map(task => {
                  const done = checkedSteps.includes(task.id);
                  return (
                    <Pressable
                      key={task.id}
                      onPress={() => handleToggleStep(task.id)}
                      disabled={!loadedHabit}
                      style={styles.stepRow}
                    >
                      <ShadowBox shadowBorderRadius={6} contentBorderRadius={6} shadowOffset={{ x: 0, y: 1 }}>
                        <View style={styles.stepBox}>
                          {done && <Text style={styles.stepCheck}>✓</Text>}
                        </View>
                      </ShadowBox>
                      <Text style={[fontStyles.body, styles.stepText, done && { opacity: OPACITY.Faded }]}>
                        {task.title}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </View>
        )}

        {/* pause or play, and stop, in a box of the path color like the color picker's. once the goal
            is reached, just Done */}
        {habit && <View style={[styles.buttons, { backgroundColor: withOpacity(color, 0.8) }]}>
          {finished ? (
            <Pressable onPress={() => router.back()}>
              <ShadowBox contentBorderRadius={20} shadowBorderRadius={20}>
                <View style={styles.doneButton}>
                  <Text style={fontStyles.body}>Done</Text>
                </View>
              </ShadowBox>
            </Pressable>
          ) : (
            <>
              <Pressable onPress={handlePauseResume} disabled={!timer}>
                <ShadowBox contentBorderRadius={24} shadowBorderRadius={24}>
                  <View style={styles.roundButton}>
                    <Image source={running ? SYSTEM_ICONS.pause : SYSTEM_ICONS.play} style={styles.buttonIcon} />
                  </View>
                </ShadowBox>
              </Pressable>
              <Pressable onPress={handleStop} disabled={!timer}>
                <ShadowBox contentBorderRadius={24} shadowBorderRadius={24}>
                  <View style={styles.roundButton}>
                    <Image source={SYSTEM_ICONS.stop} style={styles.buttonIcon} />
                  </View>
                </ShadowBox>
              </Pressable>
            </>
          )}
        </View>}
      </PageContainer>

      <LeftoverTasksModal
        visible={showLeftovers}
        title={`${formatMinutesAsTime(goal)} done`}
        leftovers={leftovers}
        onMoveToNext={handleMoveToNext}
        onNewHabit={handleNewHabit}
        onLeave={() => setShowLeftovers(false)}
      />
    </View>
  );
}

/* ============================================================================
   STYLES
============================================================================ */

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#fff',
  },

  back: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
  },
  backIcon: {
    width: 20,
    height: 20,
  },

  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  habitIcon: {
    width: 44,
    height: 44,
    marginBottom: 10,
  },
  name: {
    marginBottom: 30,
    textAlign: 'center',
  },
  clock: {
    ...fontStyles.display,
    marginBottom: 24,
    fontSize: 56,
    lineHeight: 64,
    fontVariant: ['tabular-nums'],
  },

  bar: {
    width: '75%',
  },

  steps: {
    width: '75%',
    maxHeight: 170,
    marginTop: 24,
  },
  stepsContent: {
    gap: 10,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepBox: {
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepCheck: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#54d697',
  },
  stepText: {
    flex: 1,
    fontSize: 14,
  },

  buttons: {
    flexDirection: 'row',
    alignSelf: 'center',
    gap: 22,
    marginBottom: 60,
    padding: 20,
    paddingHorizontal: 50,
    borderRadius: 25,
  },
  roundButton: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonIcon: {
    width: 18,
    height: 18,
  },
  doneButton: {
    paddingVertical: 8,
    paddingHorizontal: 40,
  },
});
