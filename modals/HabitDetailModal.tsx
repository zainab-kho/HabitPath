import React, { useEffect, useState } from 'react';
import {
    Alert,
    Image,
    Modal,
    Pressable,
    Text,
    View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { BUTTON_COLORS, COLORS, HABIT_COLORS, OPACITY, PAGE, REWARD_COLORS } from '@/colors';
import { SYSTEM_ICONS } from '@/constants';
import ShadowBox from '@/ui/ShadowBox';
import { fontStyles } from '@/styles';
import { HabitWithStatus } from '@/hooks/useHabits';
import { clearHabitSnooze, saveHabitStartDate, saveTempSelectedDays } from '@/hooks/useDailyHabitOverrides';
import { getWeekDatesForDate, getHabitDate, parseLocalDate, formatLocalDate, daysBetween } from '@/utils/dateUtils';
import { isTimeTrackingHabit, matchesNthWeekday } from '@/utils/habitUtils';
import { confirmStopTimerFor } from '@/lib/habitTimer';

interface HabitDetailModalProps {
    visible: boolean;
    habit: HabitWithStatus | null;
    resetHour: number;
    resetMin: number;
    // the day the habit list is showing (YYYY-MM-DD). the move pickers use its week,
    // and for weekly habits it's the day being moved. defaults to today
    viewingDateStr?: string;
    onClose: () => void;
    onUpdate: () => void;
    onUndoIncrement?: (habitId: string) => void;
    // time habits: opens the add time popup
    onAddTime?: (habit: HabitWithStatus) => void;
    onStartTimer?: (habit: HabitWithStatus) => void;
    // optimistic delete/archive — removes the habit from the list immediately
    onDelete?: (habitId: string) => void;
    onArchive?: (habitId: string) => void;
    // subtasks: which steps are checked on the day being viewed, and checking one.
    // without onToggleSubtask the list is read-only (like on the inbox page)
    checkedSubtasks?: string[];
    onToggleSubtask?: (habitId: string, subtaskId: string) => void;
}

const ICON_SIZE = 20;
const ICON_TINT = COLORS.Accent;

function formatLastCompleted(dateStr?: string): string {
    if (!dateStr) return 'Never';
    const d = new Date(dateStr + 'T12:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric' });
}

function formatSelectedDays(days?: string[]): string {
    if (!days || days.length === 0) return 'Every day';
    if (days.length === 7) return 'Every day';
    const abbrev: Record<string, string> = {
        Sunday: 'Sun', Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed',
        Thursday: 'Thu', Friday: 'Fri', Saturday: 'Sat',
    };
    return days.map(d => abbrev[d] || d).join(', ');
}

const WEEK_ORDINALS: Record<number, string> = { 1: '1st', 2: '2nd', 3: '3rd', 4: '4th', 5: 'last' };

function getFrequencyLabel(habit: HabitWithStatus): string {
    if (habit.frequency === 'Weekly Goal') return 'Weekly Goal';
    if (habit.frequency === 'Weekly') return 'Weekly';
    if (habit.frequency === 'Daily') return 'Daily';
    if (habit.frequency === 'Custom') return `Every ${habit.customInterval ?? 1} ${habit.customType ?? 'days'}`;
    if (habit.frequency === 'Monthly' && habit.monthlyWeek && habit.monthlyWeekday) {
        return `Monthly · ${WEEK_ORDINALS[habit.monthlyWeek]} ${habit.monthlyWeekday}`;
    }
    return habit.frequency || 'One-time';
}

function getNextAssignedDate(habit: HabitWithStatus, resetHour: number, resetMin: number): string {
    const fmt = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric' });
    const todayStr = getHabitDate(new Date(), resetHour, resetMin);

    // inbox habits haven't been given a start date yet
    if (!habit.startDate) return 'Not scheduled';

    // one-time habits are only due on their start date
    if (!habit.frequency || habit.frequency === 'None') {
        if (habit.completionHistory?.length) return 'Completed';
        if (habit.startDate === todayStr) return 'None';
        if (habit.startDate > todayStr) return fmt(parseLocalDate(habit.startDate));
        return `Was due ${fmt(parseLocalDate(habit.startDate))}`;
    }

    if (habit.frequency === 'Weekly Goal') return 'This week';

    // base all "next" math on the habit day (reset-time aware), not the wall clock
    const habitToday = parseLocalDate(todayStr);

    if (habit.frequency === 'Monthly') {
        // nth-weekday mode: scan forward for the next matching day
        if (habit.monthlyWeek && habit.monthlyWeekday) {
            for (let i = 1; i <= 62; i++) {
                const next = new Date(habitToday);
                next.setDate(habitToday.getDate() + i);
                if (matchesNthWeekday(formatLocalDate(next), habit.monthlyWeek, habit.monthlyWeekday)) {
                    return fmt(next);
                }
            }
            return 'N/A';
        }
        const startDay = parseInt(habit.startDate.split('-')[2], 10);
        const next = new Date(habitToday.getFullYear(), habitToday.getMonth(), startDay);
        if (formatLocalDate(next) <= todayStr) next.setMonth(next.getMonth() + 1);
        return fmt(next);
    }

    // custom "every N days": interval grid anchored to startDate, but the "next
    // due" counts from the last completion ("every N days after last completed").
    if (habit.frequency === 'Custom' && habit.customType === 'daily') {
        const interval = habit.customInterval && habit.customInterval > 0 ? habit.customInterval : 1;
        const start = parseLocalDate(habit.startDate);
        const completed = new Set(habit.completionHistory ?? []);

        // due today if today is on the grid and not yet checked off
        const todayDiff = daysBetween(start, habitToday);
        if (todayDiff >= 0 && todayDiff % interval === 0 && !completed.has(todayStr)) return 'Today';

        // otherwise count forward from the later of today / the last completion,
        // so completing an occurrence advances the next due date
        const lastCompletion = habit.completionHistory?.length
            ? [...habit.completionHistory].sort().at(-1)!
            : undefined;
        const refStr = lastCompletion && lastCompletion > todayStr ? lastCompletion : todayStr;
        const ref = parseLocalDate(refStr);
        for (let i = 1; i <= interval + 1; i++) {
            const next = new Date(ref);
            next.setDate(ref.getDate() + i);
            const diff = daysBetween(start, next);
            if (diff >= 0 && diff % interval === 0) return fmt(next);
        }
        return 'N/A';
    }

    // daily (or weekly with every day selected)
    if (!habit.selectedDays || habit.selectedDays.length === 0 || habit.selectedDays.length === 7) {
        return 'Tomorrow';
    }

    // weekly / custom-weekly: next selected day
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    for (let i = 1; i <= 7; i++) {
        const next = new Date(habitToday);
        next.setDate(habitToday.getDate() + i);
        const dayName = dayNames[next.getDay()];
        if (habit.selectedDays.includes(dayName)) {
            return fmt(next);
        }
    }
    return 'N/A';
}

const DAY_ABBREV: Record<string, string> = {
    Monday: 'M', Tuesday: 'T', Wednesday: 'W', Thursday: 'Th', Friday: 'F', Saturday: 'Sa', Sunday: 'Su',
};
const JS_DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
// weekday name (e.g. "Wednesday") for a YYYY-MM-DD string, noon-anchored to avoid TZ drift
const weekdayOf = (dateStr: string) => JS_DAY_NAMES[new Date(dateStr + 'T12:00:00').getDay()];

/* ============================================================
   MOVE TO A DIFFERENT DAY
============================================================ */

type PickerDay = {
    date: string;       // YYYY-MM-DD
    scheduled: boolean; // already planned for this day, so there's nothing to move to
    past: boolean;      // already gone, can't move there
};

// small outlined button under the picker
function PickerButton({ label, onPress }: { label: string; onPress: () => void }) {
    return (
        <Pressable onPress={onPress}>
            <ShadowBox
                contentBackgroundColor={'#fff'}
                contentBorderColor={COLORS.Accent}
                shadowBorderColor={COLORS.Accent}
                shadowColor={COLORS.Accent}
            >
                <View style={{ paddingVertical: 5, paddingHorizontal: 16, alignItems: 'center' }}>
                    <Text style={[fontStyles.body, { fontSize: 13 }]}>{label}</Text>
                </View>
            </ShadowBox>
        </Pressable>
    );
}

// one row of days for the week. scheduled days are filled in, past days are faded,
// and neither can be tapped
function MoveDayPicker({ title, days, onPick, onCancel, onReset }: {
    title: string;
    days: PickerDay[];
    onPick: (date: string) => void;
    onCancel: () => void;
    onReset?: () => void;
}) {
    return (
        <View style={{ gap: 20, marginTop: 10 }}>
            <Text style={[fontStyles.label, { fontSize: 10, opacity: 0.5, textAlign: 'center', textTransform: 'uppercase' }]}>
                {title}
            </Text>
            <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 8 }}>
                {days.map(({ date, scheduled, past }) => (
                    <Pressable
                        key={date}
                        disabled={scheduled || past}
                        onPress={() => onPick(date)}
                        style={{ width: 36, opacity: scheduled ? 0.5 : past ? 0.25 : 1 }}
                    >
                        <ShadowBox
                            contentBackgroundColor={scheduled ? COLORS.Accent : '#fff'}
                            contentBorderColor={scheduled ? '#000' : COLORS.Accent}
                            shadowBorderColor={scheduled ? '#000' : COLORS.Accent}
                            shadowColor={scheduled ? '#000' : COLORS.Accent}
                        >
                            <View style={{ paddingVertical: 5, alignItems: 'center' }}>
                                <Text style={[fontStyles.bodySmall, { fontSize: 13 }]}>
                                    {DAY_ABBREV[weekdayOf(date)]}
                                </Text>
                            </View>
                        </ShadowBox>
                    </Pressable>
                ))}
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10 }}>
                {onReset && <PickerButton label="Back to original days" onPress={onReset} />}
                <PickerButton label="Cancel" onPress={onCancel} />
            </View>
        </View>
    );
}

export default function HabitDetailModal({ visible, habit, resetHour, resetMin, viewingDateStr, onClose, onUpdate, onUndoIncrement, onAddTime, onStartTimer, onDelete, onArchive, checkedSubtasks, onToggleSubtask }: HabitDetailModalProps) {
    const { user } = useAuth();
    const router = useRouter();
    const [showMore, setShowMore] = useState(false);
    const [movingDay, setMovingDay] = useState(false);

    // the picker always starts closed, even if the modal was closed with it open
    useEffect(() => {
        setMovingDay(false);
    }, [visible, habit?.id]);

    if (!habit) return null;

    /* ---------- move to a different day ---------- */

    const todayStr = getHabitDate(new Date(), resetHour, resetMin);
    // the week being looked at, or this week if that one is already over
    const pickerWeek = getWeekDatesForDate(viewingDateStr && viewingDateStr > todayStr ? viewingDateStr : todayStr);
    const weekStart = pickerWeek[0];
    const isThisWeek = weekStart === getWeekDatesForDate(todayStr)[0];
    const weekName = isThisWeek ? 'this week' : 'that week';

    // inbox habits (no start date yet) have no day to move from
    const moveKind =
        !habit.startDate ? null
            : habit.frequency === 'Weekly' ? 'weekly'
            : (!habit.frequency || habit.frequency === 'None') && !habit.keepUntil && habit.startDate ? 'once'
                : habit.frequency === 'Custom' && habit.customType === 'daily' && habit.startDate ? 'interval'
                    : null;

    // weekly: the days planned for the picker's week, with any move for that week applied
    const hasWeekMove = !!habit.tempSelectedDays?.length && habit.tempSelectedDaysWeek === weekStart;
    const weekPlan = hasWeekMove ? habit.tempSelectedDays! : (habit.selectedDays ?? []);
    const plannedDates = pickerWeek.filter(d => weekPlan.includes(weekdayOf(d)));
    // the day being moved: the one being looked at if it's planned, otherwise the
    // next planned day still to come, otherwise the last one
    const sourceDate =
        viewingDateStr && plannedDates.includes(viewingDateStr) ? viewingDateStr
            : plannedDates.find(d => d >= todayStr) ?? plannedDates.at(-1);

    // every N days: is this date on the repeat grid
    const interval = habit.customInterval && habit.customInterval > 0 ? habit.customInterval : 1;
    const isOnGrid = (dateStr: string) => {
        if (!habit.startDate) return false;
        const diff = daysBetween(parseLocalDate(habit.startDate), parseLocalDate(dateStr));
        return diff >= 0 && diff % interval === 0;
    };

    const pickerDays: PickerDay[] = pickerWeek.map(date => ({
        date,
        past: date < todayStr,
        scheduled: moveKind === 'weekly' ? plannedDates.includes(date)
            : moveKind === 'once' ? date === habit.startDate
                : isOnGrid(date),
    }));

    const moveLabel =
        moveKind === 'weekly' && hasWeekMove ? `Moved to ${formatSelectedDays(plannedDates.map(weekdayOf))} ${weekName}. Change?`
            : moveKind === 'weekly' ? `Move to a different day ${weekName}`
                : 'Move to a different day';

    const pickerTitle =
        moveKind === 'weekly' ? `Do it ${weekName} on:`
            : moveKind === 'once' ? 'Do it on:'
                : `Repeat every ${interval} days from:`;

    // after any move: a snooze covering the new day would hide it, so it goes.
    // then refresh the list and close
    const finishMove = async (target?: string) => {
        if (!user) return;
        const until = habit.snoozedUntil?.slice(0, 10);
        const from = habit.snoozedFrom?.slice(0, 10);
        if (target && until && target < until && (!from || target >= from)) {
            await clearHabitSnooze(habit.id, user.id);
        }
        await AsyncStorage.setItem('@habits_dirty', '1');
        setMovingDay(false);
        onUpdate();
        onClose();
    };

    const handlePickDay = async (target: string) => {
        if (!user || !moveKind) return;
        try {
            if (moveKind === 'weekly') {
                // swap only the day being moved, the rest of the week stays
                const sourceDay = sourceDate ? weekdayOf(sourceDate) : undefined;
                const nextDays = pickerWeek
                    .map(weekdayOf)
                    .filter(day => day === weekdayOf(target) || (weekPlan.includes(day) && day !== sourceDay));
                // landing back on the usual days just clears the move
                const original = habit.selectedDays ?? [];
                const isOriginal = nextDays.length === original.length && nextDays.every(d => original.includes(d));
                await saveTempSelectedDays(habit.id, user.id, isOriginal ? [] : nextDays, isOriginal ? '' : weekStart);
            } else if (moveKind === 'once') {
                await saveHabitStartDate(habit.id, user.id, target);
            } else {
                // drop completions that no longer fit the new grid, but keep
                // genuine older history (dates before the new start)
                const anchor = parseLocalDate(target);
                const cleanedHistory = (habit.completionHistory ?? []).filter(d => {
                    if (d < target) return true;
                    const diff = daysBetween(anchor, parseLocalDate(d));
                    return diff >= 0 && diff % interval === 0;
                });
                await saveHabitStartDate(habit.id, user.id, target, cleanedHistory);
            }
            await finishMove(target);
        } catch {
            Alert.alert('Error', "Couldn't move this habit. Please try again.");
        }
    };

    const handleResetWeek = async () => {
        if (!user) return;
        try {
            await saveTempSelectedDays(habit.id, user.id, [], '');
            await finishMove();
        } catch {
            Alert.alert('Error', "Couldn't move this habit. Please try again.");
        }
    };

    // a running or paused timer is stopped (and saved) first, if you say so
    const handleEdit = async () => {
        if (!(await confirmStopTimerFor(habit.id))) return;
        onClose();
        router.push({ pathname: '/(tabs)/habits/NewHabitPage', params: { editId: habit.id, editData: JSON.stringify(habit) } });
    };

    const handleDuplicate = () => {
        onClose();
        const { id, completionHistory, completionEntries, incrementHistory, incrementAmount, subtaskHistory, streak, bestStreak, lastCompletedDate, snoozedFrom, snoozedUntil, skippedDates, archivedAt, ...rest } = habit;
        router.push({ pathname: '/(tabs)/habits/NewHabitPage', params: { editData: JSON.stringify(rest) } });
    };

    const handleArchive = async () => {
        if (!(await confirmStopTimerFor(habit.id))) return;
        Alert.alert(
            'Archive Habit',
            'This habit will be hidden. You can restore it later.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Archive',
                    onPress: async () => {
                        // mark other screens dirty, then hand off to the hook's
                        // optimistic archive so the row disappears immediately
                        // (it also stamps archived_at in Supabase)
                        await AsyncStorage.setItem('@habits_dirty', '1');
                        onClose();
                        onArchive?.(habit.id);
                    },
                },
            ]
        );
    };

    const handleDelete = async () => {
        if (!(await confirmStopTimerFor(habit.id))) return;
        Alert.alert(
            'Delete Habit',
            'Are you sure? This cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        // mark other screens dirty, then hand off to the hook's
                        // optimistic delete so the row disappears immediately
                        // (it also removes it from Supabase)
                        await AsyncStorage.setItem('@habits_dirty', '1');
                        onClose();
                        onDelete?.(habit.id);
                    },
                },
            ]
        );
    };

    const frequencyLabel = getFrequencyLabel(habit);
    const isViewingToday = !viewingDateStr || viewingDateStr === getHabitDate(new Date(), resetHour, resetMin);
    const canStartTimer = !!onStartTimer && isViewingToday && habit.status !== 'completed';
    const daysLabel = formatSelectedDays(habit.selectedDays);

    return (
        <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
            <Pressable style={{ flex: 1, backgroundColor: COLORS.Backdrop, justifyContent: 'center' }} onPress={onClose}>
                <Pressable
                    style={{
                        backgroundColor: '#fff',
                        borderRadius: 20,
                        borderWidth: 3,
                        borderColor: COLORS.Accent,
                        width: '90%',
                        alignSelf: 'center',
                    }}
                    onPress={(e) => e.stopPropagation()}
                >
                    {/* header */}
                    <View style={{ paddingTop: 20, paddingBottom: 12, paddingHorizontal: 20 }}>
                        <Text style={[fontStyles.h2, { textAlign: 'center', marginBottom: 4 }]}>
                            {habit.name}
                        </Text>
                        <Text style={[fontStyles.label, { textAlign: 'center', opacity: 0.5, textTransform: 'uppercase' }]}>
                            {frequencyLabel}
                        </Text>
                    </View>

                    <View style={{ height: 1, backgroundColor: 'rgba(0,0,0,0.1)', marginHorizontal: 20 }} />

                    {/* subtasks: the habit is done once every step is checked */}
                    {!!habit.subtasks?.length && (
                        <>
                            <View style={{ paddingHorizontal: 20, paddingVertical: 14, gap: 12 }}>
                                {habit.subtasks.map((task) => {
                                    const done = !!checkedSubtasks?.includes(task.id);
                                    return (
                                        <Pressable
                                            key={task.id}
                                            onPress={() => onToggleSubtask?.(habit.id, task.id)}
                                            disabled={!onToggleSubtask}
                                            style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
                                        >
                                            {/* same checkbox as the habit cards, a size smaller */}
                                            <ShadowBox
                                                shadowBorderRadius={6}
                                                contentBorderRadius={6}
                                                contentBorderColor={habit.keepUntil ? COLORS.Primary : '#000'}
                                                shadowColor={habit.keepUntil ? COLORS.Primary : '#000'}
                                                shadowBorderColor={habit.keepUntil ? COLORS.Primary : '#000'}
                                                shadowOffset={{ x: 0, y: 1 }}
                                            >
                                                <View style={{ width: 20, height: 20, justifyContent: 'center', alignItems: 'center' }}>
                                                    {done && <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#54d697' }}>✓</Text>}
                                                </View>
                                            </ShadowBox>
                                            <Text style={[fontStyles.body, { flex: 1, fontSize: 14, opacity: done ? OPACITY.Faded : 1 }]}>
                                                {task.title}
                                            </Text>
                                        </Pressable>
                                    );
                                })}
                            </View>
                            <View style={{ height: 1, backgroundColor: 'rgba(0,0,0,0.1)', marginHorizontal: 20 }} />
                        </>
                    )}

                    {/* stats (recurring habits only) */}
                    {habit.frequency !== 'None' && habit.frequency && (
                        <>
                            <View style={{
                                flexDirection: 'row',
                                justifyContent: 'center',
                                alignItems: 'center',
                                paddingVertical: 14,
                                paddingHorizontal: 20,
                                gap: 12,
                                marginHorizontal: 20,
                                marginVertical: 10,
                                borderRadius: 12,
                                borderWidth: 1,
                                borderColor: '#000',
                                backgroundColor: COLORS.Accent,
                            }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                                    <Image source={SYSTEM_ICONS.fire} style={{ width: 18, height: 18 }} />
                                    <Text style={{ fontSize: 12, fontFamily: 'label' }}>{habit.streak ?? 0}d</Text>
                                </View>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                                    <Image source={SYSTEM_ICONS.fireBlue} style={{ width: 18, height: 18 }} />
                                    <Text style={{ fontSize: 12, fontFamily: 'label' }}>{habit.bestStreak ?? 0}d</Text>
                                </View>
                                <View style={{
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    gap: 5,
                                    paddingHorizontal: 8,
                                    paddingVertical: 3,
                                    borderRadius: 8,
                                    borderWidth: 1,
                                    backgroundColor: REWARD_COLORS.Background,
                                    borderColor: REWARD_COLORS.Accent,
                                }}>
                                    <Image source={SYSTEM_ICONS.reward} style={{ width: 14, height: 14, tintColor: REWARD_COLORS.Points }} />
                                    <Text style={{ fontSize: 12, fontFamily: 'label' }}>{habit.rewardPoints ?? 0}</Text>
                                </View>
                                <View style={{
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    gap: 5,
                                    paddingHorizontal: 8,
                                    paddingVertical: 3,
                                    borderRadius: 8,
                                    borderWidth: 1,
                                    backgroundColor: HABIT_COLORS.Progress,
                                    borderColor: COLORS.Secondary,
                                }}>
                                    <Image source={SYSTEM_ICONS.star} style={{ width: 14, height: 14, tintColor: COLORS.Star }} />
                                    <Text style={{ fontSize: 12, fontFamily: 'label' }}>{habit.completionHistory?.length ?? 0}</Text>
                                </View>
                            </View>
                        </>
                    )}

                    {/* details */}
                    <View style={{ paddingHorizontal: 20, paddingVertical: 14, gap: 12 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                            <Image source={SYSTEM_ICONS.stats} style={{ width: ICON_SIZE, height: ICON_SIZE, tintColor: ICON_TINT }} />
                            <Text style={[fontStyles.body, { fontSize: 14, opacity: 0.7 }]}>
                                {formatLastCompleted(habit.completionHistory?.length ? [...habit.completionHistory].sort().at(-1) : undefined)}
                            </Text>
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                            <Image source={SYSTEM_ICONS.calendar} style={{ width: ICON_SIZE, height: ICON_SIZE, tintColor: ICON_TINT }} />
                            <Text style={[fontStyles.body, { fontSize: 14, opacity: 0.7 }]}>
                                {getNextAssignedDate(habit, resetHour, resetMin)}
                            </Text>
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                            <Image source={SYSTEM_ICONS.repeat} style={{ width: ICON_SIZE, height: ICON_SIZE, tintColor: ICON_TINT }} />
                            <Text style={[fontStyles.body, { fontSize: 14, opacity: 0.7 }]}>
                                {frequencyLabel}
                                {habit.selectedDays && habit.selectedDays.length > 0 && habit.selectedDays.length < 7
                                    ? `  ·  ${daysLabel}`
                                    : ''}
                            </Text>
                        </View>
                    </View>

                    {/* time habits: add time, and start the timer (today only, and not once the goal is reached) */}
                    {isTimeTrackingHabit(habit) && onAddTime && (
                        <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginBottom: 10 }}>
                            <Pressable onPress={() => onAddTime(habit)} style={{ flex: 1 }}>
                                <ShadowBox
                                    contentBorderRadius={20}
                                    shadowBorderRadius={20}
                                    contentBackgroundColor={HABIT_COLORS.Progress}
                                >
                                    <View style={{ paddingVertical: 5, paddingHorizontal: 15, alignItems: 'center' }}>
                                        <Text style={fontStyles.body}>Add time</Text>
                                    </View>
                                </ShadowBox>
                            </Pressable>
                            <Pressable
                                onPress={() => onStartTimer?.(habit)}
                                disabled={!canStartTimer}
                                style={{ flex: 1 }}
                            >
                                <ShadowBox
                                    contentBorderRadius={20}
                                    shadowBorderRadius={20}
                                    contentBackgroundColor={canStartTimer ? COLORS.Accent : BUTTON_COLORS.Disabled}
                                >
                                    <View style={{ paddingVertical: 5, paddingHorizontal: 15, alignItems: 'center' }}>
                                        <Text style={fontStyles.body}>Start timer</Text>
                                    </View>
                                </ShadowBox>
                            </Pressable>
                        </View>
                    )}

                    {/* undo increment (time habits use Add time's Remove instead) */}
                    {habit.increment && !isTimeTrackingHabit(habit) && onUndoIncrement && (
                        <View style={{ paddingHorizontal: 20, marginBottom: 10 }}>
                            <ShadowBox
                                contentBorderRadius={20}
                                shadowBorderRadius={20}
                                contentBackgroundColor={HABIT_COLORS.Progress}
                            >
                                <Pressable
                                    onPress={() => { onUndoIncrement(habit.id); onClose(); }}
                                    style={{ paddingVertical: 5, paddingHorizontal: 15, alignItems: 'center' }}
                                >
                                    <Text style={fontStyles.body}>Undo Increment</Text>
                                </Pressable>
                            </ShadowBox>
                        </View>
                    )}

                    {/* more options */}
                    <Pressable
                        onPress={() => setShowMore(!showMore)}
                        style={{ alignSelf: 'center', paddingVertical: 8, marginBottom: showMore ? 15 : 0 }}
                    >
                        <Text style={[fontStyles.bodyLight, { fontSize: 13, opacity: 0.5 }]}>
                            {showMore ? 'Less options' : 'More options'}
                        </Text>
                    </Pressable>

                    {/* actions */}
                    {showMore && (
                        <View style={{
                            flexDirection: 'row',
                            justifyContent: 'center',
                            gap: 28,
                            paddingBottom: 8,
                            paddingHorizontal: 20,
                        }}>
                            <Pressable onPress={handleEdit} style={{ alignItems: 'center', gap: 6 }}>
                                <ShadowBox
                                    contentBackgroundColor={COLORS.Accent}
                                    contentBorderRadius={20}
                                    shadowBorderRadius={20}
                                    shadowOffset={{ x: 2, y: 2 }}
                                >
                                    <View style={{ padding: 10 }}>
                                        <Image source={SYSTEM_ICONS.write} style={{ width: ICON_SIZE, height: ICON_SIZE }} />
                                    </View>
                                </ShadowBox>
                                <Text style={[fontStyles.label, { fontSize: 10, opacity: 0.6 }]}>Edit</Text>
                            </Pressable>
                            <Pressable onPress={handleDuplicate} style={{ alignItems: 'center', gap: 6 }}>
                                <ShadowBox
                                    contentBackgroundColor={COLORS.Accent}
                                    contentBorderRadius={20}
                                    shadowBorderRadius={20}
                                    shadowOffset={{ x: 2, y: 2 }}
                                >
                                    <View style={{ padding: 10 }}>
                                        <Image source={SYSTEM_ICONS.duplicate} style={{ width: ICON_SIZE, height: ICON_SIZE }} />
                                    </View>
                                </ShadowBox>
                                <Text style={[fontStyles.label, { fontSize: 10, opacity: 0.6 }]}>Duplicate</Text>
                            </Pressable>
                            <Pressable onPress={handleArchive} style={{ alignItems: 'center', gap: 6 }}>
                                <ShadowBox
                                    contentBackgroundColor={'#D3D3D3'}
                                    contentBorderRadius={20}
                                    shadowBorderRadius={20}
                                    shadowOffset={{ x: 2, y: 2 }}
                                >
                                    <View style={{ padding: 10 }}>
                                        <Image source={SYSTEM_ICONS.archive} style={{ width: ICON_SIZE, height: ICON_SIZE }} />
                                    </View>
                                </ShadowBox>
                                <Text style={[fontStyles.label, { fontSize: 10, opacity: 0.6 }]}>Archive</Text>
                            </Pressable>
                            <Pressable onPress={handleDelete} style={{ alignItems: 'center', gap: 6 }}>
                                <ShadowBox
                                    contentBackgroundColor={'#FFE0E0'}
                                    contentBorderRadius={20}
                                    shadowBorderRadius={20}
                                    shadowOffset={{ x: 2, y: 2 }}
                                >
                                    <View style={{ padding: 10 }}>
                                        <Image source={SYSTEM_ICONS.trash} style={{ width: ICON_SIZE, height: ICON_SIZE }} />
                                    </View>
                                </ShadowBox>
                                <Text style={[fontStyles.label, { fontSize: 10, opacity: 0.6 }]}>Delete</Text>
                            </Pressable>
                        </View>
                    )}

                    {/* move to a different day. weekly habits move one day for just that week,
                        one-time habits get a new date, and "every N days" habits restart
                        their count from the new day (permanent) */}
                    {showMore && moveKind && (
                        <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 4 }}>
                            {!movingDay ? (
                                <Pressable onPress={() => setMovingDay(true)}>
                                    <ShadowBox contentBackgroundColor={BUTTON_COLORS.Quiet}>
                                        <View style={{ paddingVertical: 5, paddingHorizontal: 10, alignItems: 'center' }}>
                                            <Text style={[fontStyles.body, { fontSize: 14 }]}>
                                                {moveLabel}
                                            </Text>
                                        </View>
                                    </ShadowBox>
                                </Pressable>
                            ) : (
                                <MoveDayPicker
                                    title={pickerTitle}
                                    days={pickerDays}
                                    onPick={handlePickDay}
                                    onCancel={() => setMovingDay(false)}
                                    onReset={moveKind === 'weekly' && hasWeekMove ? handleResetWeek : undefined}
                                />
                            )}
                        </View>
                    )}

                    <View style={{ height: 12 }} />
                </Pressable>
            </Pressable>
        </Modal>
    );
}
