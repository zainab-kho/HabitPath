// @/app/(tabs)/more/settings/Notifications.tsx
// The daily nudges: a morning start, a midday progress check and an evening
// tick-off. Each can be turned off or moved to a different time. These are
// device-local (AsyncStorage), separate from the per-habit reminders set on a habit.
// Below them, one switch for the assignment due-date reminders.
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { COLORS, REWARD_COLORS } from '@/colors';
import { useAuth } from '@/contexts/AuthContext';
import {
    DEFAULT_NUDGE_PREFS,
    ensureNotificationPermission,
    formatReminderTime,
    getAssignmentRemindersEnabled,
    getNudgePrefs,
    NUDGE_SLOTS,
    NudgePrefs,
    NudgeSlot,
    resyncRemindersForUser,
    saveAssignmentRemindersEnabled,
    saveNudgePrefs,
} from '@/lib/notifications';
import { fontStyles, uiStyles } from '@/styles';
import { AppLinearGradient } from '@/ui/AppLinearGradient';
import PageContainer from '@/ui/PageContainer';
import PageHeader from '@/ui/PageHeader';
import TimePicker from '@/ui/TimePicker';
import ToggleRow from '@/ui/ToggleRow';


const NUDGE_LABELS: Record<NudgeSlot, { label: string; hint: string }> = {
    morning: { label: 'Morning nudge', hint: 'A good-morning push to start your day with a habit' },
    midday: { label: 'Midday progress', hint: 'How much of your day is done, and what is left' },
    evening: { label: 'Evening check-in', hint: 'A reminder to check off anything you did' },
};

// "HH:MM" (24h) <-> wheel values
const splitTime = (time: string) => {
    const [h, m] = time.split(':').map(Number);
    return {
        hour: String(h % 12 === 0 ? 12 : h % 12),
        minute: String(m).padStart(2, '0'),
        meridiem: h >= 12 ? 'PM' : 'AM',
    };
};

const joinTime = (hour: string, minute: string, meridiem: string) =>
    `${String((Number(hour) % 12) + (meridiem === 'PM' ? 12 : 0)).padStart(2, '0')}:${minute}`;

export default function NotificationSettings() {
    const { user } = useAuth();

    const [prefs, setPrefs] = useState<NudgePrefs>(DEFAULT_NUDGE_PREFS);
    // which row has its time wheel open — one at a time
    const [openSlot, setOpenSlot] = useState<NudgeSlot | null>(null);
    const [assignmentsOn, setAssignmentsOn] = useState(true);

    useEffect(() => {
        getNudgePrefs().then(setPrefs);
        getAssignmentRemindersEnabled().then(setAssignmentsOn);
    }, []);

    const persist = async (next: NudgePrefs) => {
        setPrefs(next);
        await saveNudgePrefs(next);
        if (user) await resyncRemindersForUser(user.id);
    };

    const toggleNudge = async (slot: NudgeSlot, enabled: boolean) => {
        // turning one on is the moment to ask for notification permission
        if (enabled) {
            const granted = await ensureNotificationPermission();
            if (!granted) {
                Alert.alert(
                    'Notifications are off',
                    'Turn on notifications for HabitPath in your device settings to get these.'
                );
                return;
            }
        }

        if (!enabled && openSlot === slot) setOpenSlot(null);
        await persist({ ...prefs, [slot]: { ...prefs[slot], enabled } });
    };

    const toggleAssignments = async (enabled: boolean) => {
        if (enabled && !(await ensureNotificationPermission())) {
            Alert.alert(
                'Notifications are off',
                'Turn on notifications for HabitPath in your device settings to get these.'
            );
            return;
        }

        setAssignmentsOn(enabled);
        await saveAssignmentRemindersEnabled(enabled);
        if (user) await resyncRemindersForUser(user.id);
    };

    const setTime = (slot: NudgeSlot, time: string) => {
        persist({ ...prefs, [slot]: { ...prefs[slot], time } });
    };

    return (
        <AppLinearGradient variant="settings.background">
            <PageContainer showBottomNav={false}>
                <PageHeader title="Notifications" showBackButton />

                <ScrollView contentContainerStyle={{ paddingHorizontal: 30, paddingBottom: 70, gap: 20 }}>
                    <Text style={[fontStyles.bodyLight, { textAlign: 'center', opacity: 0.6 }]}>
                        Daily nudges are skipped on days with nothing left to do.
                    </Text>

                    {NUDGE_SLOTS.map((slot) => {
                        const { enabled, time } = prefs[slot];
                        const parts = splitTime(time);
                        const isOpen = openSlot === slot;

                        return (
                            <View key={slot} style={{ gap: 10 }}>
                                <ToggleRow
                                    label={NUDGE_LABELS[slot].label}
                                    description={NUDGE_LABELS[slot].hint}
                                    value={enabled}
                                    onValueChange={(value) => toggleNudge(slot, value)}
                                    color={REWARD_COLORS.Accent}
                                />

                                {/* tap the time to open the wheel */}
                                {enabled && (
                                    <Pressable
                                        style={[uiStyles.badge, { backgroundColor: COLORS.TimeLabel, alignSelf: 'flex-start' }]}
                                        onPress={() => setOpenSlot(isOpen ? null : slot)}
                                    >
                                        <Text style={fontStyles.bodyLight}>{formatReminderTime(time)}</Text>
                                    </Pressable>
                                )}

                                {enabled && isOpen && (
                                    <TimePicker hour={parts.hour} minute={parts.minute} meridiem={parts.meridiem} onChange={(h, m, ap) => setTime(slot, joinTime(h, m, ap))} />
                                )}
                            </View>
                        );
                    })}

                    <ToggleRow
                        label="Assignment reminders"
                        description="2 days before and on the day something is due"
                        value={assignmentsOn}
                        onValueChange={toggleAssignments}
                        color={REWARD_COLORS.Accent}
                    />
                </ScrollView>
            </PageContainer>
        </AppLinearGradient>
    );
}
