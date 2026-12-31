// @/ui/Stepper.tsx
// a number with - and + buttons on each side, like the cost and points on the new reward page.
// the unit (like "hr" or "pts") sits outside the text field, so the cursor only ever lands in
// the number, and tapping anywhere in the middle bubble focuses it
import React, { useRef } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import type { TextInputInstance } from 'react-native';

import { COLORS } from '@/colors';
import { fontStyles } from '@/styles';
import ShadowBox from '@/ui/ShadowBox';

interface StepperProps {
  value: number;
  onChange: (next: number) => void;
  // how much - and + change the value
  step?: number;
  min?: number;
  // shown after the number, like "hr" or "pts"
  unit?: string;
  // the shadow color of all three boxes
  color?: string;
  onFocus?: () => void;
  // the number bubble's width, and the space between the three boxes. smaller fits two in a row
  width?: number;
  gap?: number;
}

export default function Stepper({
  value,
  onChange,
  step = 1,
  min = 0,
  unit,
  color = COLORS.Accent,
  onFocus,
  width = 100,
  gap = 10,
}: StepperProps) {
  const inputRef = useRef<TextInputInstance>(null);

  return (
    <View style={{ flexDirection: 'row', alignSelf: 'center', gap }}>
      <ShadowBox shadowColor={color}>
        <Pressable
          onPress={() => onChange(Math.max(min, value - step))}
          style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 3, paddingHorizontal: 8 }}
        >
          <Text style={fontStyles.body}>-</Text>
        </Pressable>
      </ShadowBox>

      <ShadowBox shadowColor={color}>
        <Pressable
          onPress={() => inputRef.current?.focus()}
          style={{
            flexDirection: 'row',
            justifyContent: 'center',
            alignItems: 'center',
            width,
            paddingVertical: 2,
            borderRadius: 20,
          }}
        >
          <TextInput
            ref={inputRef}
            style={[fontStyles.body, { padding: 0, textAlign: 'right' }]}
            keyboardType="number-pad"
            placeholder="0"
            placeholderTextColor={COLORS.Placeholder}
            value={value > 0 ? String(value) : ''}
            onChangeText={text => onChange(Number(text.replace(/[^0-9]/g, '')) || 0)}
            onFocus={onFocus}
          />
          {unit && (
            <Text style={[fontStyles.body, value <= 0 && { color: COLORS.Placeholder }]}> {unit}</Text>
          )}
        </Pressable>
      </ShadowBox>

      <ShadowBox shadowColor={color}>
        <Pressable
          onPress={() => onChange(value + step)}
          style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 3, paddingHorizontal: 8 }}
        >
          <Text style={fontStyles.body}>+</Text>
        </Pressable>
      </ShadowBox>
    </View>
  );
}
