// @/app/(tabs)/habits/Timer.tsx
// the timer for a habit with a time goal. it starts as soon as the page opens, counts up,
// and keeps running if you leave the page or lock the phone (see lib/habitTimer.ts).
// pausing and stopping save the minutes to the habit, and reaching the goal stops it by itself
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useKeepAwake } from 'expo-keep-awake';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, HABIT_COLORS, withOpacity } from '@/colors';
import { HABIT_ICONS, SYSTEM_ICONS } from '@/constants';
import { useHabits } from '@/hooks/useHabits';
import {
  ActiveTimer,
  clearTimer,
  elapsedMinutes,
  elapsedMs,
  getActiveTimer,
  markSaved,
  pauseTimer,
  resumeTimer,
  startTimer,
  updateTimerInfo,
} from '@/lib/habitTimer';
import { STORAGE_KEYS } from '@/storage/keys';
import { fontStyles } from '@/styles';
import { Habit } from '@/types/Habit';
import PageContainer from '@/ui/PageContainer';
import PercentBar from '@/ui/PercentBar';
import ShadowBox from '@/ui/ShadowBox';
import { formatMinutesAsTime, getHabitDate } from '@/utils/dateUtils';
import { getIncrementAmount, getIncrementDate, getTimeProgress } from '@/utils/habitUtils';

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
  // for the habits to load. the loaded copy takes over once it's there
  // resume: opened with a play button, so a paused timer picks back up (the floating bar
  // just opens the page, leaving it paused)
  // color: the path color, passed along so the gradient is right from the first frame
  const { habitId, habitData, resume, color: colorParam } =
    useLocalSearchParams<{ habitId: string; habitData?: string; resume?: string; color?: string }>();
  const initialHabit = useMemo<Habit | undefined>(() => {
    try { return habitData ? JSON.parse(habitData) : undefined; } catch { return undefined; }
  }, [habitData]);
  const today = useMemo(() => new Date(), []);
  const { allHabits, loading, resetTime, updateIncrement } = useHabits(today);

  const loadedHabit = allHabits.find(h => h.id === habitId);
  const habit = loadedHabit ?? initialHabit;
  const [timer, setTimer] = useState<ActiveTimer | null>(null);
  const [now, setNow] = useState(Date.now());
  const [finished, setFinished] = useState(false);
  const opened = useRef(false);

  // what's already on the habit, without this session's saved minutes
  const progressFor = useCallback((h: Habit, t: ActiveTimer) => {
    const date = getIncrementDate(h, today, resetTime.hour, resetTime.minute);
    const todayStr = getHabitDate(today, resetTime.hour, resetTime.minute);
    return {
      baseAmount: getIncrementAmount(h, date) - t.savedMinutes,
      loggedBefore: getTimeProgress(h, todayStr, date) - t.savedMinutes,
      goal: h.incrementGoal ?? 0,
    };
  }, [today, resetTime]);

  // puts the session's whole minutes on the habit, never past the goal
  // (saving needs the loaded habits, so it waits until they're in)
  const saveSession = useCallback(async (h: Habit, t: ActiveTimer, upToGoal = false): Promise<ActiveTimer> => {
    if (loading) return t;
    const { baseAmount, loggedBefore, goal } = progressFor(h, t);
    const room = Math.max(0, goal - loggedBefore);
    const minutes = upToGoal ? room : Math.min(elapsedMinutes(t), room);
    if (minutes === t.savedMinutes) return t;

    await updateIncrement(h.id, baseAmount + minutes);
    await AsyncStorage.setItem(STORAGE_KEYS.HABITS_DIRTY, '1');
    return markSaved(t, minutes);
  }, [loading, progressFor, updateIncrement]);

  // the habit's look and goal, copied onto the timer for the floating bar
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

    (async () => {
      const existing = await getActiveTimer();
      // another habit's timer: wait for the habits to load so it can be named and saved
      if (existing && existing.habitId !== habit.id && loading) return;
      if (opened.current) return;
      opened.current = true;

      if (existing?.habitId === habit.id) {
        setTimer(resume === '1' && !existing.runningSince ? await resumeTimer(existing) : existing);
        return;
      }

      // only one timer at a time
      const other = existing && allHabits.find(h => h.id === existing.habitId);
      if (existing && other) {
        Alert.alert(
          'Another timer is running',
          `Stop the timer for "${other.name}" and start this one? Its time will be saved.`,
          [
            { text: 'Cancel', style: 'cancel', onPress: () => router.back() },
            {
              text: 'Stop and start',
              onPress: async () => {
                await saveSession(other, existing);
                setTimer(await startTimer(habit.id, infoFor(habit)));
              },
            },
          ]
        );
        return;
      }

      setTimer(await startTimer(habit.id, infoFor(habit)));
    })();
  }, [loading, habit, allHabits, router, saveSession, resume, infoFor]);

  /* ---------- tick once a second while running ---------- */

  useEffect(() => {
    if (!timer?.runningSince || finished) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [timer?.runningSince, finished]);

  // the time logged before this session and the goal are copied onto the timer once, and the
  // page shows those. working them out from the habit on every render made the bar jump while
  // a save was half done (the habit updated a moment before the timer's saved minutes did)
  const infoSynced = useRef(false);
  useEffect(() => {
    if (!loadedHabit || !timer || finished || infoSynced.current) return;
    infoSynced.current = true;
    const { loggedBefore, goal } = progressFor(loadedHabit, timer);
    if (timer.loggedBefore === loggedBefore && timer.goal === goal && timer.name === loadedHabit.name) return;
    updateTimerInfo(timer, { ...infoFor(loadedHabit), loggedBefore }).then(setTimer);
  }, [loadedHabit, timer, finished, infoFor, progressFor]);

  const sessionMs = timer ? elapsedMs(timer, now) : 0;
  const fallback = habit && timer ? progressFor(habit, timer) : null;
  const loggedBefore = timer?.loggedBefore ?? fallback?.loggedBefore ?? 0;
  const goal = timer?.goal || fallback?.goal || 0;
  const doneMinutes = timer ? loggedBefore + sessionMs / 60000 : 0;
  const pct = goal > 0 ? Math.min(doneMinutes / goal, 1) : 0;

  /* ---------- reaching the goal stops it ---------- */

  useEffect(() => {
    if (!loadedHabit || !timer || finished || goal <= 0 || doneMinutes < goal) return;
    setFinished(true);
    (async () => {
      await saveSession(loadedHabit, timer, true);
      await clearTimer();
    })();
  }, [loadedHabit, timer, finished, goal, doneMinutes, saveSession]);

  /* ---------- buttons ---------- */

  const handlePauseResume = async () => {
    if (!habit || !timer) return;
    if (timer.runningSince) setTimer(await saveSession(habit, await pauseTimer(timer)));
    else setTimer(await resumeTimer(timer));
  };

  const handleStop = async () => {
    if (habit && timer && !finished) {
      await saveSession(habit, await pauseTimer(timer));
      await clearTimer();
    }
    router.back();
  };

  // leaving keeps the timer running; save what's done so far so the habit list shows it
  const handleMinimize = async () => {
    if (habit && timer && !finished) setTimer(await saveSession(habit, timer));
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
              {/* stop saves, so it waits the moment it takes for the habits to load */}
              <Pressable onPress={handleStop} disabled={!timer || loading}>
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
