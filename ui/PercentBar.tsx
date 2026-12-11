// @/ui/PercentBar.tsx
// the rounded white bar with a colored fill and the percent in the middle, used for today's
// habits on the habits page and on countdown cards
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fontStyles } from '@/styles';

interface PercentBarProps {
  // how full the bar is, 0 to 100
  percent: number;
  color: string;
  // a second, paler part stacked right after the main fill, like skipped habits
  after?: { percent: number; color: string };
  // the text in the middle
  label: string;
}

export default function PercentBar({ percent, color, after, label }: PercentBarProps) {
  return (
    <View style={styles.bar}>
      {percent > 0 && <View style={[styles.fill, { width: `${percent}%`, backgroundColor: color, zIndex: 2 }]} />}
      {!!after && after.percent > 0 && (
        <View
          style={[styles.fill, { left: `${percent}%`, width: `${after.percent}%`, backgroundColor: after.color, zIndex: 1 }]}
        />
      )}

      <View style={styles.labelBox}>
        <Text style={[fontStyles.label, styles.label]}>{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // 30 tall inside its 1-point border
  bar: {
    overflow: 'hidden',
    height: 32,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderRadius: 20,
  },
  fill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
  },
  labelBox: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 3,
  },
  // full black and a little heavier than a normal label, so it reads over the fill
  label: {
    opacity: 1,
    fontWeight: '600',
  },
});
