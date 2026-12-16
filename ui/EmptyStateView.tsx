// @/ui/EmptyStateView.tsx
// the card shown in the middle of a page when there's nothing on it yet, like no habits
// or no notes. an icon, a title, a line about what goes here, and a button to add the first one
import React from 'react';
import { Image, ImageSourcePropType, Pressable, StyleProp, Text, View, ViewStyle } from 'react-native';

import { COLORS } from '@/colors';
import { fontStyles } from '@/styles';
import ShadowBox from '@/ui/ShadowBox';

const ICON_SIZE = 30;

interface EmptyStateViewProps {
  icon: ImageSourcePropType;
  // defaults to the app's main green
  iconTintColor?: string;
  title: string;
  description?: string;
  // the button only shows when both of these are set
  buttonText?: string;
  buttonAction?: () => void;
  buttonColor?: string;
  // for the outer view, which fills the space it's given and centers the card in it
  containerStyle?: StyleProp<ViewStyle>;
}

export default function EmptyStateView({
  icon,
  iconTintColor = COLORS.Accent,
  title,
  description,
  buttonText,
  buttonAction,
  buttonColor = COLORS.Primary,
  containerStyle,
}: EmptyStateViewProps) {
  return (
    <View style={[{ flex: 1, justifyContent: 'center', alignItems: 'center' }, containerStyle]}>
      {/* full page width, so it's the same size on every page however short the text is */}
      <View style={{ alignSelf: 'stretch', backgroundColor: '#fff', borderWidth: 1, borderRadius: 20 }}>
        <View style={{ alignItems: 'center', gap: 20, paddingHorizontal: 20, paddingVertical: 30 }}>
          <Image source={icon} style={{ width: ICON_SIZE, height: ICON_SIZE, tintColor: iconTintColor }} />

          <View style={{ alignItems: 'center', gap: 5 }}>
            <Text style={[fontStyles.h2, { textAlign: 'center' }]}>{title}</Text>
            {!!description && (
              <Text style={[fontStyles.bodyLight, { textAlign: 'center' }]}>{description}</Text>
            )}
          </View>

          {!!buttonText && !!buttonAction && (
            <ShadowBox contentBackgroundColor={buttonColor}>
              <Pressable
                onPress={buttonAction}
                style={{ minWidth: 100, alignItems: 'center', paddingVertical: 6, paddingHorizontal: 12 }}
              >
                <Text style={fontStyles.body}>{buttonText}</Text>
              </Pressable>
            </ShadowBox>
          )}
        </View>
      </View>
    </View>
  );
}
