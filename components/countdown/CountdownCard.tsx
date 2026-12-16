// @/components/countdown/CountdownCard.tsx
// one countdown on the countdown page: its title and date, the time left as one big number
// with the rest ticking underneath, and a progress bar like the one on the habits page. a finished countdown goes grey
// with a green outline and an Archive button
import React, { memo } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { BUTTON_COLORS, COLORS, OPACITY, PAGE } from '@/colors';
import { SYSTEM_ICONS } from '@/constants';
import { getCountdownParts, getDaysLeft, getProgressPct } from '@/lib/countdown/countdownMath';
import { fontStyles, uiStyles } from '@/styles';
import { Countdown, CountdownParts } from '@/types/Countdown';
import PercentBar from '@/ui/PercentBar';
import ShadowBox from '@/ui/ShadowBox';

interface CountdownCardProps {
  countdown: Countdown;
  // the current time, passed in so every card on the page ticks off the same clock
  now: Date;
  onPress?: () => void;
  // shows an Archive button once the countdown is finished
  onArchive?: () => void;
  // shows a Restore button on a past (archived) countdown
  onRestore?: () => void;
}

/* ============================================================================
   HELPERS
============================================================================ */

const plural = (count: number, word: string) => `${word}${count === 1 ? '' : 's'}`;
const twoDigits = (n: number) => String(n).padStart(2, '0');

// the biggest unit that isn't 0 becomes the big number, and what's left goes in the line under it:
// 1 month / 11 days · 12h 04m 30s, then 11 days / 12h 04m 30s, then 12 hours / 04m 30s, and so on
function splitTimeLeft(parts: CountdownParts): { value: number; unit: string; rest: string } {
  const clock = `${parts.hours}h ${twoDigits(parts.minutes)}m ${twoDigits(parts.seconds)}s`;

  if (parts.months > 0) {
    return { value: parts.months, unit: plural(parts.months, 'month'), rest: `${parts.days} ${plural(parts.days, 'day')} · ${clock}` };
  }
  if (parts.days > 0) return { value: parts.days, unit: plural(parts.days, 'day'), rest: clock };
  if (parts.hours > 0) {
    return { value: parts.hours, unit: plural(parts.hours, 'hour'), rest: `${twoDigits(parts.minutes)}m ${twoDigits(parts.seconds)}s` };
  }
  if (parts.minutes > 0) return { value: parts.minutes, unit: plural(parts.minutes, 'minute'), rest: `${twoDigits(parts.seconds)}s` };
  return { value: parts.seconds, unit: plural(parts.seconds, 'second'), rest: '' };
}

/* ============================================================================
   PIECES
============================================================================ */

// the total days left, in the corner. only shown while the big number is in months.
// white with a black outline like the progress bar, and the calendar in the countdown page's red
function DaysLeftBadge({ daysLeft }: { daysLeft: number }) {
  return (
    <View style={[uiStyles.badge, styles.daysBadge]}>
      <Image source={SYSTEM_ICONS.calendar} style={[uiStyles.badgeIcon, { tintColor: PAGE.countdown.primary[0] }]} />
      <Text style={uiStyles.badgeText}>
        {daysLeft} {plural(daysLeft, 'day')}
      </Text>
    </View>
  );
}

// how far along the countdown is, from when it was made to its date. rounded down, so it
// never says 100% before the day actually arrives
function CountdownProgress({ percent, isDone }: { percent: number; isDone: boolean }) {
  return (
    <View style={styles.progress}>
      <PercentBar
        percent={isDone ? 100 : percent}
        color={isDone ? COLORS.Accent : COLORS.Primary}
        label={`${isDone ? 100 : Math.floor(percent)}%`}
      />
    </View>
  );
}

// the button on a finished or past countdown, the same size as the one on an EmptyStateView
function CardButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <ShadowBox contentBackgroundColor={COLORS.Primary}>
      <Pressable onPress={onPress} style={styles.cardButton}>
        <Text style={fontStyles.body}>{label}</Text>
      </Pressable>
    </ShadowBox>
  );
}

/* ============================================================================
   CARD
============================================================================ */

function CountdownCardBase({ countdown, now, onPress, onArchive, onRestore }: CountdownCardProps) {
  const target = new Date(countdown.targetAt);
  const parts = getCountdownParts(target, now);
  const timeLeft = splitTimeLeft(parts);
  const showBadge = !parts.isDone && parts.months > 0;

  const dateLabel = target.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...(countdown.hasTime ? { hour: 'numeric', minute: '2-digit' } : {}),
  });

  return (
    <Pressable onPress={onPress} style={{ marginBottom: 15 }}>
      {/* a finished countdown goes grey with a green outline, so it stands apart from the running ones */}
      <ShadowBox
        contentBackgroundColor={parts.isDone ? BUTTON_COLORS.Quiet : (countdown.color ?? PAGE.countdown.primary[0])}
        contentBorderColor={parts.isDone ? COLORS.Primary : '#000'}
        contentBorderWidth={parts.isDone ? 1.5 : 1}
        contentBorderRadius={25}
        shadowBorderRadius={30}
        shadowOffset={{ x: 0, y: 0 }}
      >
        <View style={styles.card}>
          {showBadge && <DaysLeftBadge daysLeft={getDaysLeft(target, now)} />}

          <Text style={[fontStyles.h3, showBadge && styles.titleBesideBadge]} numberOfLines={2}>
            {countdown.title}
          </Text>
          <Text style={fontStyles.label}>{dateLabel}</Text>

          {parts.isDone ? (
            !countdown.archivedAt && onArchive && (
              <View style={[styles.section, styles.buttonSection]}>
                <CardButton label="Archive" onPress={onArchive} />
              </View>
            )
          ) : (
            <View style={styles.section}>
              <View style={styles.bigRow}>
                <Text style={fontStyles.display}>{timeLeft.value}</Text>
                <Text style={fontStyles.body}>{timeLeft.unit}</Text>
              </View>
              {!!timeLeft.rest && <Text style={styles.rest}>{timeLeft.rest}</Text>}
            </View>
          )}

          {/* a past countdown can always go back to the main list, even if its date was moved */}
          {!!countdown.archivedAt && onRestore && (
            <View style={[styles.section, styles.buttonSection]}>
              <CardButton label="Restore" onPress={onRestore} />
            </View>
          )}

          {countdown.showProgress && (
            <CountdownProgress percent={getProgressPct(new Date(countdown.createdAt), target, now)} isDone={parts.isDone} />
          )}
        </View>
      </ShadowBox>
    </Pressable>
  );
}

// memo so a card only re-renders when its own countdown or the clock changes
export const CountdownCard = memo(CountdownCardBase);

/* ============================================================================
   STYLES
============================================================================ */

const styles = StyleSheet.create({
  card: {
    padding: 18,
  },
  // keeps a long title from running under the badge
  titleBesideBadge: {
    paddingRight: 80,
  },
  daysBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: '#fff',
    borderColor: '#000',
  },
  section: {
    alignItems: 'flex-start',
    marginTop: 14,
  },
  // the archive / restore button sits in the middle of the card
  buttonSection: {
    alignItems: 'center',
  },
  bigRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  rest: {
    ...fontStyles.caption,
    marginTop: 4,
    opacity: OPACITY.Secondary,
  },
  progress: {
    marginTop: 16,
  },
  cardButton: {
    alignItems: 'center',
    minWidth: 100,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
});
