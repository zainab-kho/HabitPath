// @/ui/ColorPicker.tsx
// the row of color circles used on new reward, new course, new countdown and new path.
// tap a circle to pick it. the picked one fills in with a black outline
import React from 'react';
import { Pressable, View } from 'react-native';

import { PRESET_COLORS } from '@/colors';
import ShadowBox from '@/ui/ShadowBox';

interface ColorPickerProps {
  // the hex code of the picked color
  selected: string;
  onSelect: (hex: string) => void;
  // the box behind the circles, usually the page's light background color
  backgroundColor: string;
  // hex codes to show. defaults to the preset colors
  options?: readonly string[];
}

export default function ColorPicker({
  selected,
  onSelect,
  backgroundColor,
  options = PRESET_COLORS,
}: ColorPickerProps) {
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        padding: 15,
        borderRadius: 15,
        backgroundColor,
      }}
    >
      {options.map(hex => {
        // compared without caring about upper / lower case, since older saves may differ
        const isSelected = selected.toUpperCase() === hex.toUpperCase();
        return (
          <ShadowBox
            key={hex}
            contentBackgroundColor={isSelected ? hex : '#fff'}
            contentBorderColor={isSelected ? '#000' : hex}
            contentBorderWidth={1}
            contentBorderRadius={18}
            shadowColor={isSelected ? '#000' : hex}
            shadowBorderColor={isSelected ? '#000' : hex}
            shadowBorderRadius={18}
          >
            <Pressable onPress={() => onSelect(hex)} style={{ width: 25, height: 25 }} />
          </ShadowBox>
        );
      })}
    </View>
  );
}
