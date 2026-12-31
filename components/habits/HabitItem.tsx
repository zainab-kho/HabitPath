// @/components/habits/HabitItem.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';

import { useActiveTimer } from '@/hooks/useActiveTimer';
import { elapsedMs, pauseTimer, saveTimerToHabit } from '@/lib/habitTimer';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Swipeable, { SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { SharedValue } from 'react-native-reanimated';

import { COLORS, HABIT_COLORS, REWARD_COLORS } from '@/colors';
import { HABIT_ICONS, SYSTEM_ICONS } from '@/constants';
import { fontStyles, uiStyles } from '@/styles';
import ShadowBox from '@/ui/ShadowBox';
import SwipeActionSlide from '@/ui/SwipeActionSlide';
import { HabitWithStatus } from '@/hooks/useHabits';
import { formatMinutesAsTime, getHabitDate } from '@/utils/dateUtils';
import { getHabitCycleStart, getIncrementAmount, getTimeProgress, isTimeTrackingHabit } from '@/utils/habitUtils';
import UnskipHabitModal from '@/modals/habits/UnskipHabit';

interface HabitItemProps {
  habit: HabitWithStatus;
  dateStr: string;
  currentDate: Date;
  resetTime: { hour: number; minute: number };
  onToggle: () => void;
  onPress?: () => void;
  onIncrementUpdate?: (habitId: string, newAmount: number) => void;
  onSkip?: () => void;
  onUnskip?: () => void;
  onUnskipAndComplete?: () => void;
  onSnooze?: () => void;
  onOpenTimeLog?: (habit: HabitWithStatus) => void;
  // replaces the checkbox on the right (e.g. "Do today" on the inbox page)
  rightAction?: React.ReactNode;
  // extra badge in the badges row (e.g. "until Jul 10" for snoozed habits)
  statusBadge?: string;
  // how many of the habit's subtasks are checked on this day
  checkedSubtaskCount?: number;
}

const AUTO_COMPLETE_ON_GOAL = false;

export default function HabitItem({
  habit,
  dateStr,
  currentDate,
  resetTime,
  onToggle,
  onPress,
  onIncrementUpdate,
  onSkip,
  onUnskip,
  onUnskipAndComplete,
  onSnooze,
  onOpenTimeLog,
  rightAction,
  statusBadge,
  checkedSubtaskCount = 0,
}: HabitItemProps) {
  const router = useRouter();
  // this habit's timer, while it's counting
  const activeTimer = useActiveTimer();
  const timerRunning = !!activeTimer?.runningSince && activeTimer.habitId === habit.id;
  const swipeableRef = useRef<SwipeableMethods>(null);
  const habitIconFile = HABIT_ICONS[habit.icon];
  const habitColor = habit.pathColor || COLORS.Primary;

  const isCompleted = habit.status === 'completed';
  const isSkipped = habit.status === 'skipped';
  const [unskipModalVisible, setUnskipModalVisible] = useState(false);
  const showStreak = (habit.streak ?? 0) >= 3;

  const isIncrement = !!habit.increment;
  const isTimeTracking = isTimeTrackingHabit(habit);

  // keepUntil / Weekly Goal: use cycle start (walks back to find stored data)
  // snoozed: use snoozedFrom only while snooze is active — for increment habits
  // include the arrival day (<=) so pre-snooze progress follows the habit
  const snoozeDay = habit.snoozedUntil?.slice(0, 10);
  const isSnoozedNow = habit.snoozedFrom && snoozeDay &&
    (habit.increment ? dateStr <= snoozeDay : dateStr < snoozeDay);
  const effectiveDateStr = (habit.keepUntil || habit.frequency === 'Weekly Goal')
    ? getHabitCycleStart(habit, currentDate, resetTime.hour, resetTime.minute)
    : isSnoozedNow
      ? habit.snoozedFrom!
      : dateStr;

  // source of truth for today's increment progress (one-time habits sum every
  // bucket — snoozing scatters their increments across dates)
  const currentAmount = getIncrementAmount(habit, effectiveDateStr);

  // time-tracking habits: the week's total or the day's, depending on the goal. while this
  // habit's timer runs, the bar counts along with it (refreshed every few seconds)
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setTick(t => t + 1), 5000);
    return () => clearInterval(id);
  }, [timerRunning]);
  const savedTime = isTimeTracking ? getTimeProgress(habit, dateStr, effectiveDateStr) : 0;
  // the timer's own total while it's going or paused, so pausing doesn't flash the older saved
  // total for the moment before the list reloads
  const timerForHabit = activeTimer?.habitId === habit.id ? activeTimer : null;
  const timeTotal = timerForHabit
    ? Math.max(savedTime, (timerForHabit.loggedBefore ?? savedTime) + elapsedMs(timerForHabit) / 60000)
    : savedTime;

  // step size from increment_step
  const step = habit.incrementStep && habit.incrementStep > 0 ? habit.incrementStep : 1;

  // normalize goal: if increment is true, ensure goal is at least 1
  const goalAmount = useMemo(() => {
    if (!isIncrement) return 0;

    // for keepUntil increments, goal MUST exist (default to 1)
    if (habit.keepUntil) {
      return habit.incrementGoal && habit.incrementGoal > 0 ? habit.incrementGoal : 1;
    }

    // for non-keepUntil increments, goal is optional
    return habit.incrementGoal ?? 0;
  }, [isIncrement, habit.keepUntil, habit.incrementGoal]);

  const hasGoal = goalAmount > 0;
  const incrementType = habit.incrementType;

  const effectiveAmount = isTimeTracking ? timeTotal : currentAmount;
  const isGoalReached = isIncrement && hasGoal && effectiveAmount >= goalAmount;
  const effectivelyCompleted = isCompleted || isGoalReached;

  // subtasks: a completed habit always reads as every step done
  const subtaskTotal = habit.subtasks?.length ?? 0;
  const subtaskDone = effectivelyCompleted ? subtaskTotal : Math.min(checkedSubtaskCount, subtaskTotal);
  // increment habits with a goal already show a bar; their steps get a badge instead
  const hasProgressBar = isIncrement && hasGoal;

  const progressPercentage = useMemo(() => {
    if (!isIncrement || !hasGoal || goalAmount <= 0) return 0;
    return Math.min((effectiveAmount / goalAmount) * 100, 100);
  }, [isIncrement, hasGoal, goalAmount, effectiveAmount]);

  /**
   * right-side label behavior:
   * - normal habits: ✓ if completed else empty
   * - increment habits:
   *    - ✓ if goal reached
   *    - number if currentAmount > 0
   *    - + if 0
   */
  const rightLabel = useMemo(() => {
    if (!isIncrement) return effectivelyCompleted ? '✓' : '';
    if (isGoalReached) return '✓';
    if (isTimeTracking) return '+';  // always show + for time tracking (opens modal)
    if (currentAmount > 0) return String(currentAmount);
    return '+';
  }, [isIncrement, effectivelyCompleted, isGoalReached, isTimeTracking, currentAmount]);

  const handleRightAction = (e: any) => {
    e.stopPropagation();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // normal habits behave like checkbox toggle
    if (!isIncrement) {
      onToggle();
      return;
    }

    // time-tracking habits: play starts the timer (for today only), and pause pauses it
    // while it runs. once the goal is reached, or on another day, it opens add time instead
    if (isTimeTracking) {
      if (timerRunning && activeTimer) {
        pauseTimer(activeTimer).then(paused => saveTimerToHabit(paused));
        return;
      }
      const isToday = dateStr === getHabitDate(new Date(), resetTime.hour, resetTime.minute);
      if (effectivelyCompleted || !isToday) onOpenTimeLog?.(habit);
      else router.push({ pathname: '/(tabs)/habits/Timer', params: { habitId: habit.id, habitData: JSON.stringify(habit), resume: '1', color: habit.pathColor || COLORS.Primary } });
      return;
    }

    // increment habits:
    // - don't do anything if goal already reached
    if (isGoalReached) return;

    const newTotal = currentAmount + step;
    onIncrementUpdate?.(habit.id, newTotal);

    if (AUTO_COMPLETE_ON_GOAL && hasGoal && newTotal >= goalAmount) {
      onToggle();
    }
  };

  const handleLongPress = (e: any) => {
    e.stopPropagation();

    // only for increment habits
    if (!isIncrement) return;
    if (currentAmount <= 0) return;

    const newTotal = Math.max(0, currentAmount - step);
    onIncrementUpdate?.(habit.id, newTotal);
  };

  // snooze and skip slide in from the right as the card is swiped open
  const renderRightActions = (progress: SharedValue<number>) => (
    <View style={swipeStyles.actionsContainer}>
      <SwipeActionSlide progress={progress} startOffset={60}>
        <Pressable
          onPress={() => {
            swipeableRef.current?.close();
            if (onSnooze) onSnooze();
          }}
          style={swipeStyles.actionButtonInner}
        >
          <Image source={SYSTEM_ICONS.snooze} style={swipeStyles.actionIcon} />
        </Pressable>
      </SwipeActionSlide>

      <SwipeActionSlide progress={progress} startOffset={120} style={swipeStyles.actionButton}>
        <Pressable
          onPress={() => {
            swipeableRef.current?.close();
            if (onSkip) onSkip();
          }}
          style={swipeStyles.actionButtonInner}
        >
          <Image source={SYSTEM_ICONS.skip} style={swipeStyles.actionIcon} />
        </Pressable>
      </SwipeActionSlide>
    </View>
  );

  // skipped habits: muted style, no swipe actions, no checkbox
  if (isSkipped) {
    return (
      <>
        <ShadowBox
          style={styles.container}
          contentBackgroundColor="#ded4d4"
          shadowOffset={{ x: 0, y: 0 }}
        >
          <View style={styles.content}>
            <View style={styles.mainRow}>
              <Pressable onPress={onPress} style={{ flex: 1 }}>
                <View style={styles.leftSection}>
                  <View style={styles.iconContainer}>
                    {habitIconFile ? (
                      <Image source={habitIconFile} style={styles.iconImage} />
                    ) : (
                      <Text style={styles.icon} />
                    )}
                  </View>
                  <View style={styles.textSection}>
                    <Text style={[fontStyles.body, styles.habitName]}>
                      {habit.name}
                    </Text>
                    <View style={styles.badgesRow}>
                      {!!habit.rewardPoints && habit.rewardPoints > 0 && (
                        <View style={[uiStyles.badge, styles.pointsBadge]}>
                          <Image
                            source={SYSTEM_ICONS.reward}
                            style={[uiStyles.badgeIcon, { tintColor: REWARD_COLORS.Points }]}
                          />
                          <Text style={uiStyles.badgeText}>{habit.rewardPoints}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              </Pressable>

              {/* unskip button */}
              <Pressable onPress={() => setUnskipModalVisible(true)}>
                <ShadowBox
                  shadowBorderRadius={8}
                  contentBorderRadius={8}
                  contentBorderColor="#000"
                  contentBackgroundColor='#54d697'
                  shadowOffset={{ x: 0, y: 1 }}
                >
                  <View style={{ width: 28, height: 28, borderRadius: 8, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' }}>
                    <Image
                      source={SYSTEM_ICONS.undo}
                      style={{ width: 20, height: 20, tintColor: 'white' }}
                    />
                  </View>
                </ShadowBox>
              </Pressable>
            </View>
          </View>
        </ShadowBox>

        <UnskipHabitModal
          visible={unskipModalVisible}
          onClose={() => setUnskipModalVisible(false)}
          habit={habit}
          onUnskip={() => {
            setUnskipModalVisible(false);
            onUnskip?.();
          }}
          onMarkCompleted={() => {
            setUnskipModalVisible(false);
            onUnskipAndComplete?.();
          }}
        />
      </>
    );
  }

  return (
    <Swipeable
      ref={swipeableRef}
      renderRightActions={renderRightActions}
      overshootRight={false}
      friction={2}
    >
      <ShadowBox
        style={styles.container}
        contentBackgroundColor={effectivelyCompleted ? habitColor : '#fff'}
        shadowOffset={effectivelyCompleted ? { x: 0, y: 0 } : { x: 0, y: 5 }}
        shadowColor={effectivelyCompleted ? '#000' : habitColor}
      >
        <Pressable onPress={onPress} style={styles.content}>
          <View style={styles.mainRow}>
            <View style={styles.leftSection}>
              {/* icon */}
              <View style={styles.iconContainer}>
                {habitIconFile ? (
                  <Image source={habitIconFile} style={styles.iconImage} />
                ) : (
                  <Text style={styles.icon} />
                )}
              </View>

              {/* name and badges */}
              <View style={styles.textSection}>
                <Text style={[fontStyles.body, styles.habitName]}>
                  {habit.name}
                </Text>

                <View style={styles.badgesRow}>
                  {/* status badge (e.g. snoozed-until on the inbox page) */}
                  {statusBadge && (
                    <View style={[uiStyles.badge, { backgroundColor: COLORS.Accent, borderColor: COLORS.Primary }]}>
                      <Image
                        source={SYSTEM_ICONS.snooze}
                        style={uiStyles.badgeIcon}
                      />
                      <Text style={uiStyles.badgeText}>{statusBadge}</Text>
                    </View>
                  )}

                  {/* points badge */}
                  {!!habit.rewardPoints && habit.rewardPoints > 0 && (
                    <View style={[uiStyles.badge, styles.pointsBadge]}>
                      <Image
                        source={SYSTEM_ICONS.reward}
                        style={[uiStyles.badgeIcon, { tintColor: REWARD_COLORS.Points }]}
                      />
                      <Text style={uiStyles.badgeText}>{habit.rewardPoints}</Text>
                    </View>
                  )}

                  {/* streak badge */}
                  {showStreak && (
                    <View style={styles.streak}>
                      <Image source={SYSTEM_ICONS.fire} style={styles.streakIcon} />
                      <Text style={[uiStyles.badgeText]}>
                        {habit.streak}d
                      </Text>
                    </View>
                  )}


                  {/* increment badge (no goal) */}
                  {isIncrement && !hasGoal && (
                    <View style={[uiStyles.badge, styles.incrementBadge]}>
                      <Image
                        source={SYSTEM_ICONS.star}
                        style={[uiStyles.badgeIcon, { tintColor: COLORS.Star }]}
                      />
                      <Text style={styles.incrementBadgeText}>{currentAmount}</Text>
                    </View>
                  )}

                  {/* subtasks badge, when the habit already has a progress bar (time goes first) */}
                  {!!subtaskTotal && hasProgressBar && (
                    <View style={[uiStyles.badge, styles.subtasksBadge]}>
                      <Image source={SYSTEM_ICONS.list} style={uiStyles.badgeIcon} />
                      <Text style={uiStyles.badgeText}>{subtaskDone}/{subtaskTotal}</Text>
                    </View>
                  )}

                  {/* subtasks bar: same look as the increment bar, filled by steps checked */}
                  {!!subtaskTotal && !hasProgressBar && (
                    <View style={styles.progressBarContainer}>
                      <View
                        style={[
                          styles.progressBarFill,
                          {
                            width: `${(subtaskDone / subtaskTotal) * 100}%`,
                            backgroundColor: effectivelyCompleted ? COLORS.Accent : HABIT_COLORS.Progress,
                          },
                        ]}
                      />
                      <View style={styles.progressOverlay} pointerEvents="none">
                        <Image source={SYSTEM_ICONS.list} style={uiStyles.badgeIcon} />
                        <Text style={styles.incrementBadgeText}>
                          {subtaskDone} / {subtaskTotal}
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* progress bar (goal exists) */}
                  {isIncrement && hasGoal && (
                    <View style={styles.progressBarContainer}>
                      <View
                        style={[
                          styles.progressBarFill,
                          {
                            width: `${progressPercentage}%`,
                            backgroundColor: isGoalReached ? COLORS.Accent : HABIT_COLORS.Progress,
                          },
                        ]}
                      />
                      <View style={styles.progressOverlay} pointerEvents="none">
                        <Image
                          source={SYSTEM_ICONS.star}
                          style={[uiStyles.badgeIcon, { tintColor: COLORS.Star }]}
                        />

                        <Text style={styles.incrementBadgeText}>
                          {isTimeTracking
                            ? `${formatMinutesAsTime(Math.floor(effectiveAmount))} / ${formatMinutesAsTime(goalAmount)}`
                            : incrementType && incrementType !== 'None'
                              ? `${goalAmount - currentAmount} ${incrementType.toLowerCase()} left`
                              : `${currentAmount} / ${goalAmount}`}
                        </Text>
                      </View>
                    </View>
                  )}
                </View>
              </View>
            </View>

            {/* right-side action — custom replacement (e.g. "Do today") or the checkbox */}
            {rightAction ? (
              <View style={{ paddingLeft: 10 }}>{rightAction}</View>
            ) : (
            <Pressable
              onPress={handleRightAction}
              onLongPress={undefined}
              delayLongPress={600}
              hitSlop={{ top: 15, bottom: 15, left: 10, right: 20 }}
              style={{ paddingLeft: 10 }}
            >
              <ShadowBox
                shadowBorderRadius={8}
                contentBorderRadius={8}
                contentBorderColor={habit.keepUntil ? COLORS.Primary : '#000'}
                // a running timer fills the box, like the skipped checkbox
                contentBackgroundColor={timerRunning ? COLORS.Primary : '#fff'}
                shadowColor={habit.keepUntil ? COLORS.Primary : '#000'}
                shadowBorderColor={habit.keepUntil ? COLORS.Primary : '#000'}
                shadowOffset={{ x: 0, y: 1 }}
              >
                <View style={styles.checkbox}>
                  {isTimeTracking && timerRunning ? (
                    <Image source={SYSTEM_ICONS.pause} style={styles.playIcon} tintColor="#fff" />
                  ) : isTimeTracking && !effectivelyCompleted ? (
                    <Image source={SYSTEM_ICONS.play} style={styles.playIcon} tintColor={COLORS.Primary} />
                  ) : isIncrement ? (
                    <Text
                      style={[
                        styles.rightTextDone,
                      ]}
                      numberOfLines={1}
                    >
                      {effectivelyCompleted ? '✓' : '+'}
                    </Text>
                  ) : (
                    effectivelyCompleted && <Text style={styles.rightTextDone}>✓</Text>
                  )}
                </View>
              </ShadowBox>
            </Pressable>
            )}
          </View>
        </Pressable>
      </ShadowBox>
    </Swipeable>
  );
}

// your original styles - untouched!
const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
    overflow: 'visible',
  },
  content: {
    padding: 12,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 15,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    fontSize: 24,
  },
  iconImage: {
    width: 40,
    height: 40,
    resizeMode: 'contain',
  },
  textSection: {
    flex: 1,
    gap: 6,
  },
  habitName: {
    fontSize: 15,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  pointsBadge: {
    backgroundColor: REWARD_COLORS.Background,
    borderWidth: 1,
    borderColor: REWARD_COLORS.Accent,
  },
  subtasksBadge: {
    backgroundColor: '#fff',
  },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  streakIcon: {
    width: 16,
    height: 16
  },
  incrementBadge: {
    backgroundColor: HABIT_COLORS.Progress,
    borderColor: COLORS.Secondary,
    borderWidth: 0,
  },
  incrementBadgeText: {
    fontFamily: 'label',
    fontSize: 11,
    fontWeight: '600',
  },

  playIcon: {
    width: 12,
    height: 12,
  },
  checkbox: {
    width: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rightText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000',
  },
  rightTextDone: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#54d697',
  },

  progressBarContainer: {
    height: 20,
    minWidth: 125,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#E9E4F0',
    position: 'relative',
  },
  // no corner radius: the right edge stays flat, and the bar's own rounded ends clip the left
  progressBarFill: {
    height: '100%',
  },
  progressOverlay: {
    position: 'absolute',
    left: 8,
    right: 8,
    top: 0,
    bottom: 0,
    gap: 5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
});

// New styles only for swipe actions
const swipeStyles = StyleSheet.create({
  actionsContainer: {
    flexDirection: 'row',
    marginBottom: 12,
    gap: 8,
    paddingLeft: 10,
  },
  actionButton: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 50,
    height: '100%',
  },
  actionButtonInner: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    borderRadius: 15,
    gap: 4,
  },
  actionIcon: {
    width: 30,
    height: 30,
    tintColor: '#54d697'
  },
  actionText: {
    color: 'white',
    fontSize: 11,
    fontFamily: 'label',
    fontWeight: '600',
  },
});