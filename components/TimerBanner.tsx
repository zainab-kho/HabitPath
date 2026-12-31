// @/components/TimerBanner.tsx
// the floating bar that shows a running habit timer while you're on other pages: the habit,
// the time, and pause. tapping it opens the timer page. it sits just under the page header,
// and hides on the timer page itself, and once the timer is paused or stopped
import { usePathname, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS, OPACITY } from '@/colors';
import { HABIT_ICONS, SYSTEM_ICONS } from '@/constants';
import { useActiveTimer } from '@/hooks/useActiveTimer';
import {
  clearTimer,
  elapsedMs,
  pauseTimer,
  reachedGoal,
  resumeTimer,
  saveTimerToHabit,
} from '@/lib/habitTimer';
import { fontStyles } from '@/styles';
import ShadowBox from '@/ui/ShadowBox';

// the page header is 40 tall with 15 under it (see ui/PageHeader.tsx)
const HEADER_SPACE = 55;

// 3725000 ms -> "1:02:05", 125000 -> "2:05"
function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

export default function TimerBanner() {
  const timer = useActiveTimer();
  const router = useRouter();
  const pathname = usePathname();
  const { top } = useSafeAreaInsets();
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);

  const onTimerPage = pathname.endsWith('/Timer');
  const inApp = !pathname.startsWith('/auth') && pathname !== '/onboarding';
  const running = !!timer?.runningSince;

  // tick once a second while running, and stop the timer once the goal is reached.
  // the timer page does both itself, so this waits while that page is open
  useEffect(() => {
    if (!timer || !running || onTimerPage) return;
    const tick = async () => {
      setNow(Date.now());
      if (reachedGoal(timer)) {
        await saveTimerToHabit(timer, true);
        await clearTimer();
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [timer, running, onTimerPage]);

  // only while it's counting: a paused timer is picked back up with the habit's play button
  if (!timer || !running || onTimerPage || !inApp) return null;

  const handlePauseResume = async () => {
    if (busy) return;
    setBusy(true);
    try {
      // pausing saves the minutes done so far, like the timer page does
      if (running) await saveTimerToHabit(await pauseTimer(timer));
      else await resumeTimer(timer);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[styles.wrap, { top: top + HEADER_SPACE }]} pointerEvents="box-none">
      {/* built like a habit card: white, with a shadow in the path color, the icon, the name,
          and a checkbox-sized button on the right (pause or play) next to the time */}
      <ShadowBox
        contentBackgroundColor="#fff"
        shadowColor={timer.color || COLORS.Primary}
        shadowOffset={{ x: 0, y: 5 }}
      >
        <Pressable
          onPress={() => router.push({ pathname: '/(tabs)/habits/Timer', params: { habitId: timer.habitId, color: timer.color || COLORS.Primary } })}
          style={styles.row}
        >
          {!!timer.icon && HABIT_ICONS[timer.icon] && (
            <Image source={HABIT_ICONS[timer.icon]} style={styles.icon} />
          )}
          <Text style={[fontStyles.body, styles.name]} numberOfLines={1}>{timer.name}</Text>
          <Text style={[fontStyles.body, styles.time]}>{formatTime((timer.loggedBefore ?? 0) * 60000 + elapsedMs(timer, now))}</Text>

          <Pressable onPress={handlePauseResume} hitSlop={{ top: 15, bottom: 15, left: 10, right: 20 }} disabled={busy}>
            {/* same as the habit card's box: filled with white pause while running, white with play when paused */}
            <ShadowBox
              shadowBorderRadius={8}
              contentBorderRadius={8}
              shadowOffset={{ x: 0, y: 1 }}
              contentBackgroundColor={running ? COLORS.Primary : '#fff'}
            >
              <View style={styles.checkbox}>
                <Image
                  source={running ? SYSTEM_ICONS.pause : SYSTEM_ICONS.play}
                  style={styles.control}
                  tintColor={running ? '#fff' : COLORS.Primary}
                />
              </View>
            </ShadowBox>
          </Pressable>
        </Pressable>
      </ShadowBox>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: '5%',
    right: '5%',
    zIndex: 50,
    opacity: OPACITY.Strong,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 15,
  },
  icon: {
    width: 40,
    height: 40,
    resizeMode: 'contain',
  },
  name: {
    flex: 1,
    fontSize: 15,
  },
  time: {
    fontVariant: ['tabular-nums'],
  },
  checkbox: {
    width: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  control: {
    width: 12,
    height: 12,
  },
});
