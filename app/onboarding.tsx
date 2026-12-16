// @/app/onboarding.tsx
// the first-time tutorial: a few swipeable cards, one for each part of the app.
// shows once per account after the first sign in. "done" is saved on the account
// (supabase user metadata), so a new phone doesn't show it again.
// settings can open it again with ?replay=1, which goes back to settings at the end
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PAGE } from '@/colors';
import { SYSTEM_ICONS } from '@/constants';
import { hideSplash } from '@/lib/splash';
import { supabase } from '@/lib/supabase';
import { fontStyles } from '@/styles';
import ShadowBox from '@/ui/ShadowBox';
import { getGradientForTime } from '@/utils/gradients';

/* ============================================================
   CARDS
============================================================ */

type Card = {
  title: string;
  icon: any;
  colors: readonly [string, string, ...string[]];
  lines: string[]; // each one is its own paragraph
};

// built when the screen opens, so the habit cards match the habit page's gradient right now
const buildCards = (): Card[] => [
  {
    title: 'Welcome to HabitPath',
    icon: SYSTEM_ICONS.star,
    colors: PAGE.auth.background,
    lines: [
      'Your habits, school and journal, all in one place.',
      "Here's a quick look around. You can watch this again any time from Settings.",
    ],
  },
  {
    title: 'Habits',
    icon: SYSTEM_ICONS.habit,
    colors: getGradientForTime(),
    lines: [
      'Tap the checkbox to check a habit off. If you stay up after midnight, change your end of day time in settings.',
      'Swipe left on a habit to snooze or skip it.',
      'Tap a habit to see your streak, edit it, or move it to another day.',
    ],
  },
  {
    title: 'Paths',
    icon: SYSTEM_ICONS.path,
    colors: PAGE.path.background,
    lines: [
      'Paths keep you accountable for the different areas of your life, like health, school or friends.',
      "One quick glance shows you which part you've been neglecting.",
    ],
  },
  {
    title: 'Rewards',
    icon: SYSTEM_ICONS.reward,
    colors: PAGE.rewards.background,
    lines: [
      'Finishing habits earns you points.',
      "Want to buy something? Add it to your wishlist. Once you've earned enough points, buy it guilt-free. You deserve it.",
    ],
  },
  {
    title: 'Journal',
    icon: SYSTEM_ICONS.journal,
    colors: PAGE.journal.background,
    lines: [
      'Write about your day, pick a mood, or add a song, book or show.',
      'Set up encryption in Settings so nobody else can read your entries, not even me.',
      "Write your passphrase and recovery key down somewhere safe. If you lose both, your entries can't be unlocked.",
    ],
  },
  {
    title: 'Assignments',
    icon: SYSTEM_ICONS.assignment,
    colors: PAGE.assignments.background,
    lines: [
      "Add your courses and everything that's due. You'll get a reminder 2 days before and on the day.",
      "Use the week plan to decide which assignments you'll work on each day of the week.",
    ],
  },
  {
    title: 'Make it yours',
    icon: SYSTEM_ICONS.more,
    colors: PAGE.notes.background,
    lines: [
      'Notes, meal plan and countdowns live in the More tab.',
      'Pick which pages sit in your nav bar in Settings.',
    ],
  },
];

/* ============================================================
   SCREEN
============================================================ */

export default function Onboarding() {
  const router = useRouter();
  const { replay } = useLocalSearchParams<{ replay?: string }>();
  const { width } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();

  const [cards] = useState(buildCards);
  const [index, setIndex] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const scrollRef = useRef<ScrollViewInstance>(null);

  const isLast = index === cards.length - 1;

  // a new account opens straight onto the tutorial
  useEffect(() => {
    hideSplash();
  }, []);

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  const goNext = () => {
    if (isLast) return finish();
    scrollRef.current?.scrollTo({ x: (index + 1) * width, animated: true });
    setIndex(index + 1);
  };

  const finish = async () => {
    if (finishing) return;
    setFinishing(true);

    if (replay) {
      router.back();
      return;
    }

    // saved on the account. if it fails (offline) they just see it once more next time
    const { error } = await supabase.auth.updateUser({ data: { onboarding_complete: true } });
    if (error) console.error('[onboarding] could not save that the tutorial was seen:', error);
    router.replace('/(tabs)/habits');
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
      >
        {cards.map(card => (
          <LinearGradient
            key={card.title}
            colors={card.colors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.page, { width }]}
          >
            <ShadowBox
              contentBackgroundColor="#fff"
              contentBorderRadius={20}
              shadowBorderRadius={20}
            >
              <View style={styles.card}>
                <Image source={card.icon} style={styles.icon} />
                <Text style={[fontStyles.h1, { textAlign: 'center' }]}>{card.title}</Text>
                {card.lines.map(line => (
                  <Text key={line} style={[fontStyles.body, { textAlign: 'center' }]}>{line}</Text>
                ))}
              </View>
            </ShadowBox>
          </LinearGradient>
        ))}
      </ScrollView>

      {/* skip, hidden on the last card where the main button already finishes */}
      {!isLast && (
        <Pressable onPress={finish} hitSlop={12} style={[styles.skip, { top: top + 10 }]}>
          <Text style={fontStyles.bold}>Skip</Text>
        </Pressable>
      )}

      {/* dots and the next / get started button */}
      <View style={[styles.footer, { paddingBottom: bottom + 30 }]}>
        <View style={styles.dots}>
          {cards.map((card, i) => (
            <View key={card.title} style={[styles.dot, { opacity: i === index ? 1 : 0.3 }]} />
          ))}
        </View>

        <Pressable onPress={goNext} disabled={finishing}>
          <ShadowBox contentBackgroundColor="#fff" contentBorderRadius={20} shadowBorderRadius={20}>
            <View style={styles.button}>
              <Text style={fontStyles.bold}>
                {isLast ? (replay ? 'Done' : 'Get started') : 'Next'}
              </Text>
            </View>
          </ShadowBox>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    justifyContent: 'center',
    paddingHorizontal: 30,
    paddingBottom: 100,
  },
  card: {
    alignItems: 'center',
    gap: 15,
    padding: 30,
  },
  icon: {
    width: 40,
    height: 40,
  },
  skip: {
    position: 'absolute',
    right: 30,
  },
  footer: {
    position: 'absolute',
    left: 30,
    right: 30,
    bottom: 0,
    gap: 20,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#000',
  },
  button: {
    alignItems: 'center',
    paddingVertical: 12,
  },
});
