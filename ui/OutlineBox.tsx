// @/ui/OutlineBox.tsx
// shadowbox without the shadow: just the rounded, outlined box.
// same defaults as shadowbox's top plate, so swapping one for the other looks the same
import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';

interface OutlineBoxProps {
  children: React.ReactNode;
  // for the box itself, like a width or margin
  style?: StyleProp<ViewStyle>;

  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
}

export default function OutlineBox({
  children,
  style,

  backgroundColor = '#fff',
  borderColor = '#000',
  borderWidth = 1,
  borderRadius = 20,
}: OutlineBoxProps) {
  return (
    <View style={[{ backgroundColor, borderColor, borderWidth, borderRadius }, style]}>
      {children}
    </View>
  );
}
