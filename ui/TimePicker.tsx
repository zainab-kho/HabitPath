// @/ui/TimePicker.tsx
// the hour : minute : am/pm wheels used everywhere a time gets picked (journal, settings,
// notifications, reminders, courses, assignments, countdowns). each wheel is a TimeWheel below
import { BUTTON_COLORS, COLORS, OPACITY } from '@/colors';
import React, { useEffect, useMemo, useRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';

/* ============================================================================
   SIZES
============================================================================ */

// each row on a wheel, and how many rows show at once. the middle one is the picked value
const ITEM_HEIGHT = 36;
const VISIBLE_ITEMS = 3;
const WHEEL_HEIGHT = VISIBLE_ITEMS * ITEM_HEIGHT;
const WHEEL_WIDTH = 60;

/* ============================================================================
   TIME PICKER
============================================================================ */

export type Meridiem = 'AM' | 'PM';

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1));
const MERIDIEMS: Meridiem[] = ['AM', 'PM'];

// '00', '05', '10'... for a step of 5. built once per step, since the wheels compare by reference
const minuteLists = new Map<number, string[]>();
function minutesEvery(step: number): string[] {
  if (!minuteLists.has(step)) {
    minuteLists.set(step, Array.from({ length: Math.ceil(60 / step) }, (_, i) => String(i * step).padStart(2, '0')));
  }
  return minuteLists.get(step)!;
}

// flips AM <-> PM
const toggleMeridiem = (m: string): Meridiem => (m === 'AM' ? 'PM' : 'AM');

interface TimePickerProps {
  // the time to show, like '9', '05', 'PM'. hours have no leading zero, minutes do
  hour: string;
  minute: string;
  meridiem: string;
  // called with the whole time whenever a wheel stops. rolling the hour past 11 <-> 12
  // flips am / pm in the same call, like a real clock
  onChange: (hour: string, minute: string, meridiem: Meridiem) => void;
  // 1 shows every minute. 5 or 15 gives a shorter wheel
  minuteStep?: number;
}

export default function TimePicker({ hour, minute, meridiem, onChange, minuteStep = 1 }: TimePickerProps) {
  const ampm: Meridiem = meridiem === 'PM' ? 'PM' : 'AM';

  return (
    <View style={styles.box}>
      <TimeWheel
        data={HOURS}
        selected={hour}
        wrapAfter="11"
        onSelect={(h, wraps) => onChange(h, minute, wraps % 2 ? toggleMeridiem(ampm) : ampm)}
      />
      <TimeWheel data={minutesEvery(minuteStep)} selected={minute} onSelect={m => onChange(hour, m, ampm)} />
      <TimeWheel data={MERIDIEMS} selected={ampm} onSelect={m => onChange(hour, minute, m as Meridiem)} />
    </View>
  );
}

/* ============================================================================
   TIME WHEEL
============================================================================ */

interface TimeWheelProps {
  data: string[];
  selected: string;
  // called when the wheel stops on a new value. wraps is how many times the wheel rolled past
  // wrapAfter (positive going forward, negative going back), or 0 without one
  onSelect: (value: string, wraps: number) => void;
  // the last value before the wheel "wraps around". the hour wheel passes '11',
  // because going 11 -> 12 (or back) is when am / pm should flip
  wrapAfter?: string;
  // endless scrolling. on by default for anything longer than am / pm
  loop?: boolean;
}

// one scrolling column of values
function TimeWheel({ data, selected, onSelect, wrapAfter, loop = data.length > 2 }: TimeWheelProps) {
  const scrollRef = useRef<ScrollViewInstance>(null);

  // an endless wheel is really the same list repeated many times. the wheel always
  // rests in the middle copy and quietly jumps back there after every scroll,
  // so you can keep scrolling either way without ever reaching an end
  const n = data.length;
  const cycles = loop ? (Math.max(5, Math.ceil(240 / n)) | 1) : 1; // always odd, so there's a true middle copy
  const middle = Math.floor(cycles / 2) * n;
  const items = useMemo(
    () => (loop ? Array.from({ length: n * cycles }, (_, i) => data[i % n]) : data),
    [data, loop, n, cycles],
  );

  // where the wheel is resting right now
  const startIndex = data.indexOf(selected);
  const currentIndex = useRef(startIndex < 0 ? 0 : middle + startIndex);
  const mounted = useRef(false);

  // ios often reports the same stop twice (once when the finger lifts, once when the snap
  // finishes). the second report can arrive after the wheel has jumped back to the middle,
  // which used to look like a full lap and flipped am / pm by mistake. remembering the last
  // stop lets us ignore the repeat
  const lastSettled = useRef<number | null>(null);

  const scrollToIndex = (index: number, animated: boolean) => {
    currentIndex.current = index;
    scrollRef.current?.scrollTo({ y: index * ITEM_HEIGHT, animated });
  };

  // keep the wheel on the selected value whenever it changes (first render, am / pm flip, presets)
  useEffect(() => {
    const i = data.indexOf(selected);
    if (i < 0) return;

    if (!loop) {
      scrollToIndex(i, mounted.current);
    } else if (items[currentIndex.current] === selected) {
      // already showing it because the user just scrolled here. quietly jump back to the middle copy
      if (currentIndex.current !== middle + i) scrollToIndex(middle + i, false);
    } else if (!mounted.current) {
      scrollToIndex(middle + i, false);
    } else {
      // changed from outside (like a preset button). roll to the nearest copy instead of jumping
      const base = currentIndex.current - (currentIndex.current % n) + i;
      const nearest = [base - n, base, base + n].reduce((a, b) =>
        Math.abs(b - currentIndex.current) < Math.abs(a - currentIndex.current) ? b : a,
      );
      scrollToIndex(nearest, true);
    }
    mounted.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, data, loop]);

  // which lap of the wheel an index is on, counted from the wrap point (between 11 and 12 for hours)
  const wrapPosition = wrapAfter !== undefined ? data.indexOf(wrapAfter) : -1;
  const lap = (index: number) => Math.floor((index - wrapPosition - 1) / n);

  // saves whichever value the wheel came to rest on
  const settle = (offsetY: number) => {
    const index = Math.max(0, Math.min(items.length - 1, Math.round(offsetY / ITEM_HEIGHT)));
    if (index === lastSettled.current) return; // the same stop reported twice, already handled
    lastSettled.current = index;
    const value = items[index];
    const wraps = loop && wrapPosition >= 0 ? lap(index) - lap(currentIndex.current) : 0;
    currentIndex.current = index;

    if (value === selected && loop) {
      // same value as before (or a full lap), so the effect above won't run. jump back to the middle here
      scrollToIndex(middle + data.indexOf(value), false);
    }
    if (value !== selected || wraps !== 0) onSelect(value, wraps);
  };

  return (
    <View style={styles.wheel}>
      {/* the band behind the picked value */}
      <View pointerEvents="none" style={styles.centerHighlight} />

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        contentOffset={{ x: 0, y: currentIndex.current * ITEM_HEIGHT }}
        contentContainerStyle={{ paddingVertical: (WHEEL_HEIGHT - ITEM_HEIGHT) / 2 }}
        // a new drag is a new scroll, so its stop should always count
        onScrollBeginDrag={() => { lastSettled.current = null; }}
        onMomentumScrollEnd={e => settle(e.nativeEvent.contentOffset.y)}
        // a slow drag with no fling never fires onMomentumScrollEnd, so without this
        // the wheel would snap into place but the value would never be saved
        onScrollEndDrag={e => {
          const { velocity, contentOffset } = e.nativeEvent;
          if (!velocity || Math.abs(velocity.y) < 0.1) settle(contentOffset.y);
        }}
      >
        {items.map((value, i) => (
          <View key={i} style={styles.item}>
            <Text style={value === selected ? styles.selectedText : styles.itemText}>{value}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

/* ============================================================================
   STYLES
============================================================================ */

const styles = StyleSheet.create({
  // the pink box holding all three wheels
  box: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignSelf: 'center',
    width: '100%',
    padding: 5,
    backgroundColor: COLORS.TimeLabel,
    borderWidth: 1,
    borderColor: '#000',
    borderRadius: 18,
  },
  wheel: {
    width: WHEEL_WIDTH,
    height: WHEEL_HEIGHT,
    marginHorizontal: 5,
  },
  centerHighlight: {
    position: 'absolute',
    top: (WHEEL_HEIGHT - ITEM_HEIGHT) / 2,
    left: 0,
    right: 0,
    height: ITEM_HEIGHT,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: BUTTON_COLORS.Save,
  },
  item: {
    height: ITEM_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemText: {
    fontFamily: 'apercu_med',
    fontSize: 14,
    opacity: OPACITY.Faded,
  },
  selectedText: {
    fontFamily: 'apercu_bold',
    fontSize: 14,
  },
});
