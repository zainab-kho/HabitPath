// @/ui/ToggleRow.tsx
// a label on the left (with an optional line under it) and an on / off switch on the right.
// it has no outside spacing, so the page decides the gap around it
import React from 'react';
import { StyleProp, Switch, Text, View, ViewStyle } from 'react-native';

import { COLORS } from '@/colors';
import { fontStyles } from '@/styles';

interface ToggleRowProps {
  label: string;
  // a smaller line under the label explaining what the switch does
  description?: string;
  value: boolean;
  onValueChange: (next: boolean) => void;
  // the switch's color when it's on. defaults to the app's main green
  color?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export default function ToggleRow({
  label,
  description,
  value,
  onValueChange,
  color = COLORS.Primary,
  disabled = false,
  style,
}: ToggleRowProps) {
  return (
    <View style={[{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }, style]}>
      <View style={{ flex: 1 }}>
        <Text style={fontStyles.body}>{label}</Text>
        {!!description && <Text style={[fontStyles.label, { marginTop: 2 }]}>{description}</Text>}
      </View>

      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: '#DDDDDD', true: color }}
        thumbColor="#fff"
      />
    </View>
  );
}
