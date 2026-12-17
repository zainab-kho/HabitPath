// @/app/tabs/more/settings/index.tsx
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BUTTON_COLORS, COLORS } from '@/colors';
import { supabase } from '@/lib/supabase';
import { fontStyles, uiStyles } from '@/styles';
import { AppLinearGradient } from '@/ui/AppLinearGradient';
import PageContainer from '@/ui/PageContainer';
import PageHeader from '@/ui/PageHeader';
import ShadowBox from '@/ui/ShadowBox';
import TimePicker from '@/ui/TimePicker';
import { getResetTime } from '@/lib/supabase/queries';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearWishlist, resetPointsBalance, getExchangeRate, saveExchangeRate } from '@/services/rewards/rewards';
import ExchangeRateModal from '@/modals/rewards/ExchangeRateModal';
import FeedbackModal from '@/modals/FeedbackModal';
import DeleteAccountModal from '@/modals/DeleteAccountModal';
import { STORAGE_KEYS } from '@/storage/keys';
import { getWeekStartDow, setWeekStartDay } from '@/utils/dateUtils';
import { QUICK_WRITE_OPTIONS, useQuickWriteButton } from '@/hooks/useQuickWriteButton';

// the app's public pages (github pages). apple wants the privacy policy reachable from inside the app
const SUPPORT_URL = 'https://zainab-kho.github.io/habitpath-site/';
const PRIVACY_URL = 'https://zainab-kho.github.io/habitpath-site/privacy.html';

const openPage = (url: string) => {
    Linking.openURL(url).catch(() => Alert.alert('Error', "Couldn't open the page. Please try again."));
};

const WEEK_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];


export default function SettingsPage() {
    const router = useRouter();
    const { user, signOut, startCodeRecovery } = useAuth();
    // journal, notes or both on the habits page
    const quickWrite = useQuickWriteButton();


    // set default reset time to 4:00AM
    const [hour, setHour] = useState('4');
    const [minute, setMinute] = useState('00');
    const [meridiem, setMeridiem] = useState<'AM' | 'PM'>('AM');
    const [showTimePicker, setShowTimePicker] = useState(false);

    // which day the user's week starts on (weekly goals, week views, etc.).
    // seed from the in-memory value (loaded at login) so there's no flash of
    // the default before the async load lands
    const [weekStartDay, setWeekStartDayState] = useState(WEEK_DAYS[getWeekStartDow()] ?? 'Sunday');
    const [showWeekStartPicker, setShowWeekStartPicker] = useState(false);

    const [showFeedbackModal, setShowFeedbackModal] = useState(false);

    // points exchange rate (points per $1) — editable via the same modal rewards uses
    const [showExchangeModal, setShowExchangeModal] = useState(false);
    const [exchangeRate, setExchangeRate] = useState<number | null>(null);
    const [signingOut, setSigningOut] = useState(false);
    const [showDeleteAccount, setShowDeleteAccount] = useState(false);

    // greys the button out while signing out, so it can't be tapped twice.
    // on success this page goes away; if it fails the button comes back
    const handleSignOut = async () => {
        if (signingOut) return;
        setSigningOut(true);
        try {
            await signOut();
        } catch (error) {
            console.error('Error signing out:', error);
            Alert.alert('Error', "Couldn't sign out. Please try again.");
        } finally {
            setSigningOut(false);
        }
    };

    const openExchangeModal = async () => {
        const rate = await getExchangeRate();
        setExchangeRate(rate);
        setShowExchangeModal(true);
    };

    const handleExchangeRateSet = async (rate: number) => {
        await saveExchangeRate(rate);
        setExchangeRate(rate);
        setShowExchangeModal(false);
    };

    // load saved time on mount
    useEffect(() => {
        (async () => {
            if (!user) return;

            const { hour, minute } = await getResetTime();

            // convert 24h → 12h for picker
            const isPM = hour >= 12;
            const hour12 =
                hour === 0 ? 12 :
                    hour > 12 ? hour - 12 :
                        hour;

            setHour(String(hour12));
            setMinute(String(minute).padStart(2, '0'));
            setMeridiem(isPM ? 'PM' : 'AM');

            // week start day: local cache first, then supabase
            const cachedDay = await AsyncStorage.getItem(STORAGE_KEYS.USER_DAY_OF_WEEK_CHOICE);
            if (cachedDay) setWeekStartDayState(cachedDay);

            const { data } = await supabase
                .from('user_settings')
                .select('week_start_day')
                .eq('user_id', user.id)
                .single();
            if (data?.week_start_day) {
                setWeekStartDayState(data.week_start_day);
                setWeekStartDay(data.week_start_day); // apply to week calculations
                await AsyncStorage.setItem(STORAGE_KEYS.USER_DAY_OF_WEEK_CHOICE, data.week_start_day);
            }
        })();
    }, [user]);

    const onSelectWeekStart = async (day: string) => {
        setWeekStartDayState(day);
        setShowWeekStartPicker(false);
        // apply immediately to all week calculations
        setWeekStartDay(day);

        try {
            await AsyncStorage.setItem(STORAGE_KEYS.USER_DAY_OF_WEEK_CHOICE, day);

            if (user) {
                // include the reset-time fields so a first-time insert satisfies
                // the table's NOT NULL columns
                const { error } = await supabase
                    .from('user_settings')
                    .upsert({
                        user_id: user.id,
                        week_start_day: day,
                        end_of_day_hour: hour,
                        end_of_day_minute: minute,
                        end_of_day_meridiem: meridiem,
                        updated_at: new Date().toISOString(),
                    }, { onConflict: 'user_id' });
                if (error) console.error('Error saving week start day:', error);
            }
        } catch (err) {
            console.error('Unexpected error saving week start day:', err);
        }
    };

    const onDone = async () => {
        setShowTimePicker(false);

        if (!user) return;

        try {
            const { data, error } = await supabase
                .from('user_settings')
                .upsert({
                    user_id: user.id,
                    end_of_day_hour: hour,
                    end_of_day_minute: minute,
                    end_of_day_meridiem: meridiem,
                    updated_at: new Date().toISOString(),
                // one settings row per person, same as the week start day save above
                }, { onConflict: 'user_id' })
                .select();

            if (error) {
                console.error('Error saving settings to Supabase:', error);
                Alert.alert('Error', "Couldn't save your end of day time. Please try again.");
            } else {
                const hour24 =
                    meridiem === 'AM'
                        ? hour === '12' ? 0 : Number(hour)
                        : hour === '12' ? 12 : Number(hour) + 12;

                // the same key getResetTime reads first. it used to be written to an old
                // key, so the app kept reading the previous time and the change never stuck
                await AsyncStorage.setItem(
                    STORAGE_KEYS.RESET_TIME,
                    JSON.stringify({
                        hour: hour24,
                        minute: Number(minute),
                    })
                );
                // the habits page reloads with the new day boundary (and reschedules reminders)
                await AsyncStorage.setItem(STORAGE_KEYS.HABITS_DIRTY, '1');
            }
        } catch (err) {
            console.error('Unexpected error saving settings:', err);
        }
    };

    const handleResetPassword = () => {
        const email = user?.email;
        if (!email) {
            Alert.alert('Error', 'No email found for your account.');
            return;
        }

        Alert.alert(
            'Reset Password',
            `We'll email a code to ${email}.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Send Code',
                    onPress: async () => {
                        try {
                            // flips into recovery mode — the root layout routes to the
                            // ResetPassword screen, which collects the code + new password
                            await startCodeRecovery(email);
                        } catch (err) {
                            Alert.alert('Error', 'Something went wrong. Please try again.');
                        }
                    },
                },
            ]
        );
    };

    const handleClearWishlist = () => {
        Alert.alert(
            'Clear Wishlist',
            'This will permanently delete all items from your wishlist. Your points balance will not change. This cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Clear Wishlist',
                    style: 'destructive',
                    onPress: async () => {
                        if (!user) return;
                        try {
                            await clearWishlist(user.id);
                            Alert.alert('Done', 'Your wishlist has been cleared.');
                        } catch (err) {
                            Alert.alert('Error', 'Something went wrong. Please try again.');
                        }
                    },
                },
            ]
        );
    };

    const handleResetPointsBalance = () => {
        Alert.alert(
            'Reset Points Balance',
            'This will zero out your available points. Your habits and wishlist will not be affected. This cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Reset Balance',
                    style: 'destructive',
                    onPress: async () => {
                        if (!user) return;
                        try {
                            // Convert picker state (12h) back to 24h for the reset calculation
                            const hour24 = meridiem === 'AM'
                                ? Number(hour) === 12 ? 0 : Number(hour)
                                : Number(hour) === 12 ? 12 : Number(hour) + 12;
                            await resetPointsBalance(hour24, Number(minute));
                            Alert.alert('Done', 'Your points balance has been reset to zero.');
                        } catch (err) {
                            Alert.alert('Error', 'Something went wrong. Please try again.');
                        }
                    },
                },
            ]
        );
    };

    return (
        <AppLinearGradient variant="settings.background">
            <PageContainer showBottomNav={false}>
                <PageHeader title="Settings" showBackButton />

                <ScrollView contentContainerStyle={{
                    paddingHorizontal: 30,
                    paddingBottom: 50,
                    gap: 20,
                }}>
                    {/* <View style={{gap: 10}} */}
                    <Text style={[fontStyles.h3, { textAlign: 'center' }]}>
                        Preferences
                    </Text>

                    {/* time selection row */}
                    <View style={settingsStyle.row}>
                        <Text style={fontStyles.body}>End of day time</Text>

                        <Pressable
                            style={[uiStyles.badge, { backgroundColor: COLORS.TimeLabel }]}
                            onPress={() => setShowTimePicker(prev => !prev)}
                        >
                            <Text style={fontStyles.bodyLight}>{hour}:{minute} {meridiem}</Text>
                        </Pressable>
                    </View>

                    {showTimePicker && (
                        <View style={{ alignItems: 'center', gap: 10, }}>
                            <TimePicker hour={hour} minute={minute} meridiem={meridiem} onChange={(h, m, ap) => { setHour(h); setMinute(m); setMeridiem(ap); }} />

                            <ShadowBox
                                shadowBorderRadius={20}
                                contentBackgroundColor={BUTTON_COLORS.Save}
                                style={{}}
                            >
                                <Pressable
                                    onPress={onDone}
                                    style={{
                                        alignItems: 'center',
                                        paddingVertical: 5,
                                        paddingHorizontal: 15
                                    }}
                                >
                                    <Text style={fontStyles.bodySmall}>Done</Text>
                                </Pressable>
                            </ShadowBox>
                        </View>
                    )}

                    {/* week start day */}
                    <View style={settingsStyle.row}>
                        <Text style={fontStyles.body}>Week starts on</Text>

                        <Pressable
                            style={[uiStyles.badge, { backgroundColor: COLORS.TimeLabel }]}
                            onPress={() => setShowWeekStartPicker(prev => !prev)}
                        >
                            <Text style={fontStyles.bodyLight}>{weekStartDay}</Text>
                        </Pressable>
                    </View>

                    {showWeekStartPicker && (
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                            {WEEK_DAYS.map((day) => {
                                const isSelected = weekStartDay === day;
                                return (
                                    <Pressable key={day} onPress={() => onSelectWeekStart(day)}>
                                        <ShadowBox
                                            contentBackgroundColor={isSelected ? COLORS.TimeLabel : '#fff'}
                                            contentBorderColor={isSelected ? '#000' : COLORS.TimeLabel}
                                            shadowBorderColor={isSelected ? '#000' : COLORS.TimeLabel}
                                            shadowColor={isSelected ? '#000' : COLORS.TimeLabel}
                                        >
                                            <View style={{ paddingVertical: 6, paddingHorizontal: 12 }}>
                                                <Text style={fontStyles.bodySmall}>{day.slice(0, 3)}</Text>
                                            </View>
                                        </ShadowBox>
                                    </Pressable>
                                );
                            })}
                        </View>
                    )}

                    {/* the quick-write button on the habits page */}
                    <View style={{ gap: 8 }}>
                        <Text style={fontStyles.body}>Quick button on Habits</Text>

                        <View style={{ flexDirection: 'row', gap: 8 }}>
                            {QUICK_WRITE_OPTIONS.map(({ value, label }) => {
                                const isSelected = quickWrite.choice === value;
                                return (
                                    <Pressable key={value} onPress={() => quickWrite.choose(value)}>
                                        <ShadowBox
                                            contentBackgroundColor={isSelected ? COLORS.TimeLabel : '#fff'}
                                            contentBorderColor={isSelected ? '#000' : COLORS.TimeLabel}
                                            shadowBorderColor={isSelected ? '#000' : COLORS.TimeLabel}
                                            shadowColor={isSelected ? '#000' : COLORS.TimeLabel}
                                        >
                                            <View style={{ paddingVertical: 6, paddingHorizontal: 10 }}>
                                                <Text style={fontStyles.bodySmall}>{label}</Text>
                                            </View>
                                        </ShadowBox>
                                    </Pressable>
                                );
                            })}
                        </View>

                        <Text style={fontStyles.label}>
                            {QUICK_WRITE_OPTIONS.find(option => option.value === quickWrite.choice)?.hint}
                        </Text>
                    </View>

                    {/* navigation bar customization */}
                    <ShadowBox
                        contentBorderRadius={20}
                        shadowBorderRadius={20}
                        contentBackgroundColor={BUTTON_COLORS.Quiet}
                    >
                        <Pressable
                            onPress={() => router.push('/more/settings/NavBar')}
                            style={{ paddingVertical: 5, paddingHorizontal: 15, flex: 1, alignItems: 'center' }}
                        >
                            <Text style={fontStyles.bodySmall}>Customize Navigation bar</Text>
                        </Pressable>
                    </ShadowBox>

                    {/* daily nudges */}
                    <ShadowBox
                        contentBorderRadius={20}
                        shadowBorderRadius={20}
                        contentBackgroundColor={BUTTON_COLORS.Quiet}
                    >
                        <Pressable
                            onPress={() => router.push('/more/settings/Notifications')}
                            style={{ paddingVertical: 5, paddingHorizontal: 15, flex: 1, alignItems: 'center' }}
                        >
                            <Text style={fontStyles.bodySmall}>Notifications</Text>
                        </Pressable>
                    </ShadowBox>

                    {/* the first-time tutorial, again */}
                    <ShadowBox
                        contentBorderRadius={20}
                        shadowBorderRadius={20}
                        contentBackgroundColor={BUTTON_COLORS.Quiet}
                    >
                        <Pressable
                            onPress={() => router.push({ pathname: '/onboarding', params: { replay: '1' } })}
                            style={{ paddingVertical: 5, paddingHorizontal: 15, flex: 1, alignItems: 'center' }}
                        >
                            <Text style={fontStyles.bodySmall}>Replay Tutorial</Text>
                        </Pressable>
                    </ShadowBox>

                    <Text style={[fontStyles.h3, { textAlign: 'center', marginTop: 10 }]}>
                        Data
                    </Text>

                    {/* clear wishlist */}
                    <ShadowBox
                        contentBorderRadius={20}
                        shadowBorderRadius={20}
                        contentBackgroundColor={BUTTON_COLORS.Quiet}
                    >
                        <Pressable
                            onPress={handleClearWishlist}
                            style={{ paddingVertical: 5, paddingHorizontal: 15, flex: 1, alignItems: 'center' }}
                        >
                            <Text style={fontStyles.bodySmall}>Clear Wishlist</Text>
                        </Pressable>
                    </ShadowBox>

                    {/* reset points balance */}
                    <ShadowBox
                        contentBorderRadius={20}
                        shadowBorderRadius={20}
                        contentBackgroundColor={BUTTON_COLORS.Quiet}
                    >
                        <Pressable
                            onPress={handleResetPointsBalance}
                            style={{ paddingVertical: 5, paddingHorizontal: 15, flex: 1, alignItems: 'center' }}
                        >
                            <Text style={fontStyles.bodySmall}>Reset Points Balance</Text>
                        </Pressable>
                    </ShadowBox>

                    {/* points exchange rate */}
                    <ShadowBox
                        contentBorderRadius={20}
                        shadowBorderRadius={20}
                        contentBackgroundColor={BUTTON_COLORS.Quiet}
                    >
                        <Pressable
                            onPress={openExchangeModal}
                            style={{ paddingVertical: 5, paddingHorizontal: 15, flex: 1, alignItems: 'center' }}
                        >
                            <Text style={fontStyles.bodySmall}>Points Exchange Rate</Text>
                        </Pressable>
                    </ShadowBox>

                    {/* send feedback */}
                    <ShadowBox
                        contentBorderRadius={20}
                        shadowBorderRadius={20}
                        contentBackgroundColor={BUTTON_COLORS.Quiet}
                    >
                        <Pressable
                            onPress={() => setShowFeedbackModal(true)}
                            style={{ paddingVertical: 5, paddingHorizontal: 15, flex: 1, alignItems: 'center' }}
                        >
                            <Text style={fontStyles.bodySmall}>Send Feedback</Text>
                        </Pressable>
                    </ShadowBox>

                    <Text style={[fontStyles.h3, { textAlign: 'center', marginTop: 10 }]}>
                        Security
                    </Text>

                    {/* journal encryption */}
                    <ShadowBox
                        contentBorderRadius={20}
                        shadowBorderRadius={20}
                        contentBackgroundColor={BUTTON_COLORS.Quiet}
                    >
                        <Pressable
                            onPress={() => router.push('/more/journal/SetUpEncryption')}
                            style={{ paddingVertical: 5, paddingHorizontal: 15, flex: 1, alignItems: 'center' }}
                        >
                            <Text style={fontStyles.bodySmall}>Journal Encryption</Text>
                        </Pressable>
                    </ShadowBox>

                    {/* edit pin */}
                    <ShadowBox
                        contentBorderRadius={20}
                        shadowBorderRadius={20}
                        contentBackgroundColor={BUTTON_COLORS.Quiet}
                    >
                        <Pressable
                            onPress={() => router.push('/more/settings/EditPin')}
                            style={{ paddingVertical: 5, paddingHorizontal: 15, flex: 1, alignItems: 'center' }}
                        >
                            <Text style={fontStyles.bodySmall}>Edit Pin</Text>
                        </Pressable>
                    </ShadowBox>

                    {/* reset password */}
                    <ShadowBox contentBackgroundColor={BUTTON_COLORS.Quiet}>
                        <Pressable
                            onPress={handleResetPassword}
                            style={{ paddingVertical: 5, paddingHorizontal: 15, flex: 1, alignItems: 'center' }}
                        >
                            <Text style={fontStyles.bodySmall}>Reset Password</Text>
                        </Pressable>
                    </ShadowBox>

                    <Text style={[fontStyles.h3, { textAlign: 'center', marginTop: 10 }]}>
                        About
                    </Text>

                    {/* credits — app author + required icon attribution */}
                    <ShadowBox
                        contentBorderRadius={20}
                        shadowBorderRadius={20}
                        contentBackgroundColor={BUTTON_COLORS.Quiet}
                    >
                        <Pressable
                            onPress={() => router.push('/more/settings/Credentials')}
                            style={{ paddingVertical: 5, paddingHorizontal: 15, flex: 1, alignItems: 'center' }}
                        >
                            <Text style={fontStyles.bodySmall}>Credentials</Text>
                        </Pressable>
                    </ShadowBox>

                    {/* help page and privacy policy, opened in the browser */}
                    <ShadowBox
                        contentBorderRadius={20}
                        shadowBorderRadius={20}
                        contentBackgroundColor={BUTTON_COLORS.Quiet}
                    >
                        <Pressable
                            onPress={() => openPage(SUPPORT_URL)}
                            style={{ paddingVertical: 5, paddingHorizontal: 15, flex: 1, alignItems: 'center' }}
                        >
                            <Text style={fontStyles.bodySmall}>Help & Support</Text>
                        </Pressable>
                    </ShadowBox>

                    <ShadowBox
                        contentBorderRadius={20}
                        shadowBorderRadius={20}
                        contentBackgroundColor={BUTTON_COLORS.Quiet}
                    >
                        <Pressable
                            onPress={() => openPage(PRIVACY_URL)}
                            style={{ paddingVertical: 5, paddingHorizontal: 15, flex: 1, alignItems: 'center' }}
                        >
                            <Text style={fontStyles.bodySmall}>Privacy Policy</Text>
                        </Pressable>
                    </ShadowBox>

                    <ShadowBox
                        contentBackgroundColor={signingOut ? BUTTON_COLORS.Disabled : COLORS.Primary}
                        contentBorderRadius={20}
                        shadowBorderRadius={20}
                        style={{marginTop: 50}}
                    >
                        <Pressable
                            onPress={handleSignOut}
                            disabled={signingOut}
                            style={{
                                alignItems: 'center',
                                paddingVertical: 5,
                                paddingHorizontal: 15
                            }}>
                            <Text style={fontStyles.body}>{signingOut ? 'Signing out...' : 'Sign Out'}</Text>
                        </Pressable>
                    </ShadowBox>

                    {/* delete account, required by apple. the modal asks for their email and password first */}
                    <ShadowBox
                        contentBackgroundColor={BUTTON_COLORS.Delete}
                        contentBorderRadius={20}
                        shadowBorderRadius={20}
                    >
                        <Pressable
                            onPress={() => setShowDeleteAccount(true)}
                            style={{
                                alignItems: 'center',
                                paddingVertical: 5,
                                paddingHorizontal: 15
                            }}>
                            <Text style={fontStyles.body}>Delete Account</Text>
                        </Pressable>
                    </ShadowBox>
                </ScrollView>

                <DeleteAccountModal
                    visible={showDeleteAccount}
                    onClose={() => setShowDeleteAccount(false)}
                />

                <FeedbackModal
                    visible={showFeedbackModal}
                    onClose={() => setShowFeedbackModal(false)}
                />

                <ExchangeRateModal
                    visible={showExchangeModal}
                    initialRate={exchangeRate ?? undefined}
                    onComplete={handleExchangeRateSet}
                    onCancel={() => setShowExchangeModal(false)}
                />
            </PageContainer>
        </AppLinearGradient >
    );
}

const settingsStyle = StyleSheet.create({
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
});