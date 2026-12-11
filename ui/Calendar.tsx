// @/ui/Calendar.tsx
// the month calendar used for picking dates: a habit's start date, snoozing, journal entries,
// assignments, countdowns, goals. with weekSelectMode it picks a whole week instead of one day
// (weekly goals, and the assignment week planner)
import React, { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';

import { SYSTEM_ICONS } from '@/constants';
import { fontStyles } from '@/styles';
import { formatLocalDate, getWeekStartDow } from '@/utils/dateUtils';
import { OPACITY } from '@/colors';

/* ============================================================================
   SIZES
============================================================================ */

// one seventh of the row, so seven days fill it
const CELL_WIDTH = '14.2857%';
// the circle around a picked day (and the ring around today)
const DAY_CIRCLE = 32;
// the band across a picked week
const WEEK_BAND_HEIGHT = 30;

const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/* ============================================================================
   HELPERS
============================================================================ */

// the first day of the week that date is in. set to noon, so daylight saving can't
// push it into the day before
function startOfWeek(date: Date, weekStartDay: number): Date {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  start.setDate(start.getDate() - ((start.getDay() - weekStartDay + 7) % 7));
  return start;
}

/* ============================================================================
   CALENDAR
============================================================================ */

interface CalendarProps {
  // the picked day. in week mode, any day in the picked week
  selectedDate?: Date;
  // in week mode this gets the first day of the picked week
  onSelectDate: (date: Date) => void;
  // the picked day's circle, the picked week's band and the ring around today
  selectedDateColor: string;
  // days before this can't be picked
  minDate?: Date;
  weekSelectMode?: boolean;
  // which day a week starts on (0 is sunday). defaults to the one picked in settings
  weekStartDay?: number;
}

export default function Calendar({
  selectedDate,
  onSelectDate,
  selectedDateColor,
  minDate,
  weekSelectMode = false,
  weekStartDay = getWeekStartDow(),
}: CalendarProps) {
  // the month on screen. starts on the picked date's month
  const [shownMonth, setShownMonth] = useState(() => {
    const start = selectedDate ?? new Date();
    return new Date(start.getFullYear(), start.getMonth(), 1);
  });
  const year = shownMonth.getFullYear();
  const month = shownMonth.getMonth();

  // every day in the grid: the end of last month so the 1st lands under the right weekday,
  // this month, then the start of next month to finish the last row
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysBefore = (new Date(year, month, 1).getDay() - weekStartDay + 7) % 7;
  const cellCount = Math.ceil((daysBefore + daysInMonth) / 7) * 7;
  const cells = Array.from({ length: cellCount }, (_, i) => new Date(year, month, 1 - daysBefore + i, 12));

  const todayKey = formatLocalDate(new Date());
  const minKey = minDate ? formatLocalDate(minDate) : null;
  const selectedKey = selectedDate ? formatLocalDate(selectedDate) : null;

  // the first and last day of the picked week, in week mode. dates as 'YYYY-MM-DD'
  // sort the same as text, so "in the week" is just "between these two"
  const weekStart = weekSelectMode && selectedDate ? startOfWeek(selectedDate, weekStartDay) : null;
  const weekStartKey = weekStart ? formatLocalDate(weekStart) : null;
  const weekEndKey = weekStart
    ? formatLocalDate(new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 6))
    : null;

  // a day from last or next month also moves the calendar to that month
  const pick = (date: Date) => {
    if (date.getMonth() !== month) setShownMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    onSelectDate(weekSelectMode ? startOfWeek(date, weekStartDay) : date);
  };

  return (
    <View style={{ padding: 10 }}>
      {/* month, with arrows to the months before and after */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 15 }}>
        <Pressable onPress={() => setShownMonth(new Date(year, month - 1, 1))} style={{ padding: 8 }}>
          <Image source={SYSTEM_ICONS.sortLeft} style={{ width: 20, height: 20 }} />
        </Pressable>
        <Text style={fontStyles.body}>
          {shownMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </Text>
        <Pressable onPress={() => setShownMonth(new Date(year, month + 1, 1))} style={{ padding: 8 }}>
          <Image source={SYSTEM_ICONS.sortRight} style={{ width: 20, height: 20 }} />
        </Pressable>
      </View>

      {/* weekday letters, starting on the week's first day */}
      <View style={{ flexDirection: 'row', marginBottom: 8 }}>
        {Array.from({ length: 7 }, (_, i) => (
          <View key={i} style={{ flex: 1, alignItems: 'center' }}>
            <Text style={[fontStyles.label, { fontSize: 11 }]}>
              {DAY_LETTERS[(weekStartDay + i) % 7]}
            </Text>
          </View>
        ))}
      </View>

      {/* the days */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {cells.map(date => {
          const key = formatLocalDate(date);
          const otherMonth = date.getMonth() !== month;
          const disabled = minKey !== null && key < minKey;
          const isToday = key === todayKey;
          const inWeek = weekStartKey !== null && weekEndKey !== null && key >= weekStartKey && key <= weekEndKey;
          const selected = weekSelectMode ? inWeek : key === selectedKey;
          const weekStarts = key === weekStartKey;
          const weekEnds = key === weekEndKey;

          return (
            <Pressable
              key={key}
              style={{ width: CELL_WIDTH, aspectRatio: 1, justifyContent: 'center', alignItems: 'center' }}
              onPress={() => pick(date)}
              disabled={disabled}
            >
              {/* the band across the picked week, rounded at both ends */}
              {inWeek && (
                <View
                  style={{
                    position: 'absolute',
                    top: 5,
                    left: weekStarts ? '12%' : 0,
                    right: weekEnds ? '12%' : 0,
                    height: WEEK_BAND_HEIGHT,
                    backgroundColor: selectedDateColor,
                    borderTopLeftRadius: weekStarts ? WEEK_BAND_HEIGHT / 2 : 0,
                    borderBottomLeftRadius: weekStarts ? WEEK_BAND_HEIGHT / 2 : 0,
                    borderTopRightRadius: weekEnds ? WEEK_BAND_HEIGHT / 2 : 0,
                    borderBottomRightRadius: weekEnds ? WEEK_BAND_HEIGHT / 2 : 0,
                  }}
                />
              )}

              {/* a filled circle for the picked day, or a ring around today */}
              <View
                style={{
                  width: DAY_CIRCLE,
                  height: DAY_CIRCLE,
                  borderRadius: DAY_CIRCLE / 2,
                  justifyContent: 'center',
                  alignItems: 'center',
                  backgroundColor: selected && !weekSelectMode ? selectedDateColor : 'transparent',
                  borderWidth: isToday && !selected ? 1.5 : 0,
                  borderColor: selectedDateColor,
                }}
              >
                {/* days that can't be picked fade the most, other months' days a little less */}
                <Text style={[fontStyles.caption, { opacity: disabled ? OPACITY.Disabled : otherMonth ? OPACITY.Faded : 1 }]}>
                  {date.getDate()}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
