// @/ui/ShadowBox.tsx
// the app's signature box: a card with a hard, solid shadow peeking out underneath.
// it's really two stacked plates. the shadow plate sits behind, nudged down by shadowOffset,
// and the content plate sits on top holding the children
import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

interface ShadowBoxProps {
  children: React.ReactNode;
  // for the outer box, like a width or margin
  style?: StyleProp<ViewStyle>;

  // the top plate, where the children go
  contentBackgroundColor?: string;
  contentBorderColor?: string;
  contentBorderWidth?: number;
  contentBorderRadius?: number;

  // the plate underneath
  shadowColor?: string;
  shadowBorderColor?: string;
  shadowBorderWidth?: number;
  shadowBorderRadius?: number;
  // how far the shadow sticks out, in points
  shadowOffset?: { x: number; y: number };
}

export default function ShadowBox({
  children,
  style,

  contentBackgroundColor = '#fff',
  contentBorderColor = '#000',
  contentBorderWidth = 1,
  contentBorderRadius = 15,

  shadowColor = '#000',
  shadowBorderColor = '#000',
  shadowBorderWidth = 1,
  shadowBorderRadius = 20,
  shadowOffset = { x: 0, y: 3 },
}: ShadowBoxProps) {
  return (
    <View style={style}>
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: shadowColor,
            borderColor: shadowBorderColor,
            borderWidth: shadowBorderWidth,
            borderRadius: shadowBorderRadius,
            transform: [{ translateX: shadowOffset.x }, { translateY: shadowOffset.y }],
          },
        ]}
      />

      <View
        style={{
          backgroundColor: contentBackgroundColor,
          borderColor: contentBorderColor,
          borderWidth: contentBorderWidth,
          borderRadius: contentBorderRadius,
        }}
      >
        {children}
      </View>
    </View>
  );
}
