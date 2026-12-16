import { BUTTON_COLORS, COLORS, HABIT_COLORS, PAGE } from '@/colors';
import { TIME_OPTIONS } from '@/constants';
import { useAuth } from '@/contexts/AuthContext';
import HabitItem from '@/components/habits/HabitItem';
import HabitDetailModal from '@/modals/HabitDetailModal';
import { HabitWithStatus, useHabits } from '@/hooks/useHabits';
import { supabase } from '@/lib/supabase';
import { fontStyles } from '@/styles';
import { Habit } from '@/types/Habit';
import PageContainer from '@/ui/PageContainer';
import PageHeader from '@/ui/PageHeader';
import ShadowBox from '@/ui/ShadowBox';
import Calendar from '@/ui/Calendar';
import { STORAGE_KEYS } from '@/storage/keys';
import { formatDisplayDateString, formatLocalDate, getHabitDate, parseLocalDate } from '@/utils/dateUtils';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useGradientForTime } from '@/utils/gradients';
import { useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

export default function InboxPage() {
  const { user } = useAuth();
  const gradient = useGradientForTime();
  // stable date object — a fresh `new Date()` each render makes useHabits loop
  const [today] = useState(() => new Date());
  const { allHabits, loading, resetTime, unsnoozeToToday, loadHabits, deleteHabit, archiveHabit } = useHabits(today);

  // don't render the "empty" states until the first load has actually finished,
  // otherwise the empty text flashes before habits arrive
  const [loadedOnce, setLoadedOnce] = useState(false);
  useEffect(() => {
    if (!loading) setLoadedOnce(true);
  }, [loading]);
  const showLoading = loading || !loadedOnce;

  // coming back from editing a habit: reload so the list shows the changes.
  // skips the first focus, since useHabits already loads on open
  const focusedOnce = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (focusedOnce.current) loadHabits();
      focusedOnce.current = true;
    }, [loadHabits])
  );

  // the detail popup (edit, delete, archive, duplicate), opened by tapping a habit
  const [detailHabit, setDetailHabit] = useState<HabitWithStatus | null>(null);

  const todayStr = getHabitDate(today, resetTime.hour, resetTime.minute);

  // schedule modal state
  const [schedulingHabit, setSchedulingHabit] = useState<Habit | null>(null);
  const [scheduleDate, setScheduleDate] = useState<Date>(parseLocalDate(todayStr));
  const [scheduleTime, setScheduleTime] = useState<string>('Anytime');
  const [saving, setSaving] = useState(false);

  // inbox: created without a start date, waiting to be scheduled
  const inboxHabits = allHabits.filter(h => !h.startDate && !h.archivedAt);

  // snoozed away from today
  const snoozedHabits = allHabits.filter(h => {
    const from = h.snoozedFrom?.slice(0, 10);
    const until = h.snoozedUntil?.slice(0, 10);
    return from && until && todayStr >= from && todayStr < until;
  });

  // inbox habits aren't scheduled, so they have no streak to compute
  const withStatus = (h: Habit): HabitWithStatus => ({ ...h, status: 'active', streak: 0, bestStreak: 0 });

  const openSchedule = (habit: Habit) => {
    setScheduleDate(parseLocalDate(todayStr));
    setScheduleTime(habit.selectedTimeOfDay ?? 'Anytime');
    setSchedulingHabit(habit);
  };

  const handleSaveSchedule = async () => {
    if (!schedulingHabit || !user) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('habits')
        .update({
          start_date: formatLocalDate(scheduleDate),
          selected_time_of_day: scheduleTime,
        })
        .eq('id', schedulingHabit.id)
        .eq('user_id', user.id);
      if (error) throw error;

      setSchedulingHabit(null);
      // this page has its own useHabits instance — flag the habits page to reload on focus
      await AsyncStorage.setItem(STORAGE_KEYS.HABITS_DIRTY, '1');
      await loadHabits();
    } catch (err) {
      console.error('Error scheduling habit:', err);
      Alert.alert('Error', 'Failed to schedule habit. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDoToday = async (habitId: string) => {
    await unsnoozeToToday(habitId);
    // this page has its own useHabits instance — flag the habits page to reload on focus
    await AsyncStorage.setItem(STORAGE_KEYS.HABITS_DIRTY, '1');
  };

  // real habit item — the action button replaces the checkbox
  const renderHabit = (
    habit: Habit,
    actionLabel: string,
    actionColor: string,
    onAction: () => void,
    statusBadge?: string,
  ) => (
    <View key={habit.id}>
      <HabitItem
        habit={withStatus(habit)}
        dateStr={todayStr}
        currentDate={today}
        resetTime={resetTime}
        onToggle={() => {}}
        // the habit opens its details; only the button on the right schedules or moves it
        onPress={() => setDetailHabit(withStatus(habit))}
        statusBadge={statusBadge}
        rightAction={
          <Pressable onPress={onAction}>
            <ShadowBox contentBackgroundColor={actionColor} shadowBorderRadius={20}>
              <View style={{ paddingVertical: 5, paddingHorizontal: 14, alignItems: 'center' }}>
                <Text style={fontStyles.body}>{actionLabel}</Text>
              </View>
            </ShadowBox>
          </Pressable>
        }
      />
    </View>
  );

  return (
    <LinearGradient
      colors={gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ flex: 1 }}
    >
      <GestureHandlerRootView style={{ flex: 1 }}>
      <PageContainer>
        <PageHeader title="Inbox & Snoozed" showBackButton />

        {showLoading ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <ActivityIndicator size="small" color={COLORS.Primary} />
          </View>
        ) : (
          <ScrollView contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>

            {/* inbox — habits without a start date */}
            <Text style={styles.sectionLabel}>INBOX</Text>
            {inboxHabits.length === 0 ? (
              <Text style={styles.emptyText}>
                Nothing here! Habits saved with "No date" land in the inbox until you schedule them.
              </Text>
            ) : (
              inboxHabits.map(habit =>
                renderHabit(habit, 'Schedule', COLORS.Accent, () => openSchedule(habit))
              )
            )}

            {/* snoozed — hidden from today until their snooze day.
                only shown when there's at least one snoozed habit */}
            {snoozedHabits.length > 0 && (
              <>
                <Text style={[styles.sectionLabel, { marginTop: 25 }]}>SNOOZED</Text>
                {snoozedHabits.map(habit =>
                  renderHabit(
                    habit,
                    'Do today',
                    COLORS.Primary,
                    () => handleDoToday(habit.id),
                    `${formatDisplayDateString(habit.snoozedUntil?.slice(0, 10))}`
                  )
                )}
              </>
            )}

          </ScrollView>
        )}

        <HabitDetailModal
          visible={!!detailHabit}
          habit={detailHabit}
          resetHour={resetTime.hour}
          resetMin={resetTime.minute}
          onClose={() => setDetailHabit(null)}
          onUpdate={loadHabits}
          onDelete={deleteHabit}
          onArchive={archiveHabit}
        />

        {/* schedule modal — pick a date + time of day for an inbox habit */}
        <Modal
          visible={!!schedulingHabit}
          transparent
          animationType="none"
          onRequestClose={() => setSchedulingHabit(null)}
        >
          <Pressable style={styles.overlay} onPress={() => setSchedulingHabit(null)}>
            <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>

              <View style={{ marginTop: 20 }}>
                <Text style={[fontStyles.h2, { textAlign: 'center' }]}>Schedule Habit</Text>
                <Text style={[fontStyles.label, { textAlign: 'center', marginTop: 4, marginBottom: 16 }]}>
                  {schedulingHabit?.name}
                </Text>
              </View>

              <View style={{ paddingHorizontal: 20, gap: 16 }}>
                <ShadowBox>
                  <Calendar
                    selectedDate={scheduleDate}
                    onSelectDate={setScheduleDate}
                    selectedDateColor={COLORS.Accent}
                  />
                </ShadowBox>

                <View style={{ gap: 10 }}>
                  <Text style={fontStyles.label}>TIME OF DAY</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {TIME_OPTIONS.map((time) => {
                      const isSelected = scheduleTime === time;
                      return (
                        <Pressable key={time} onPress={() => setScheduleTime(time)}>
                          <ShadowBox
                            contentBackgroundColor={isSelected ? HABIT_COLORS.TimeOfDay : '#fff'}
                            contentBorderColor={isSelected ? '#000' : HABIT_COLORS.TimeOfDay}
                            shadowBorderColor={isSelected ? '#000' : HABIT_COLORS.TimeOfDay}
                            shadowColor={isSelected ? '#000' : HABIT_COLORS.TimeOfDay}
                          >
                            <View style={{ paddingVertical: 6, paddingHorizontal: 12 }}>
                              <Text style={fontStyles.bodySmall}>{time}</Text>
                            </View>
                          </ShadowBox>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </View>

              <View style={{ flexDirection: 'row', borderTopWidth: 1, padding: 10, gap: 10, marginTop: 16 }}>
                <Pressable onPress={() => setSchedulingHabit(null)} style={{ flex: 1 }}>
                  <ShadowBox contentBackgroundColor={BUTTON_COLORS.Cancel} shadowBorderRadius={15}>
                    <View style={{ paddingVertical: 6 }}>
                      <Text style={[fontStyles.body, { textAlign: 'center' }]}>Cancel</Text>
                    </View>
                  </ShadowBox>
                </Pressable>

                <Pressable onPress={saving ? undefined : handleSaveSchedule} style={{ flex: 1, opacity: saving ? 0.5 : 1 }}>
                  <ShadowBox contentBackgroundColor={BUTTON_COLORS.Save} shadowBorderRadius={15}>
                    <View style={{ paddingVertical: 6 }}>
                      <Text style={[fontStyles.body, { textAlign: 'center' }]}>
                        {saving ? 'Saving...' : 'Save'}
                      </Text>
                    </View>
                  </ShadowBox>
                </Pressable>
              </View>

            </Pressable>
          </Pressable>
        </Modal>
      </PageContainer>
      </GestureHandlerRootView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  sectionLabel: {
    fontSize: 12,
    fontFamily: 'label',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    opacity: 0.7,
    marginBottom: 10,
    marginTop: 10,
  },
  emptyText: {
    fontSize: 13,
    fontFamily: 'label',
    opacity: 0.5,
    marginBottom: 10,
    alignSelf: 'center'
  },
  overlay: {
    flex: 1,
    backgroundColor: COLORS.Backdrop,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 3,
    borderColor: COLORS.Accent,
    maxHeight: '85%',
    width: '90%',
    alignSelf: 'center',
  },
});
