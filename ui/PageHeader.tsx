import { useDrawer } from '@/navigation/DrawerContext';
import { useRouter } from 'expo-router';
import React from 'react';
import { Image, ImageSourcePropType, Pressable, Text, View } from 'react-native';

import { SYSTEM_ICONS } from '@/constants';
import { fontStyles } from '@/styles';
import { OPACITY, withOpacity } from '@/colors';

// the right-hand icons sit a little behind the title
const SECONDARY_ICON = withOpacity('#000000', OPACITY.Secondary);

interface PageHeaderProps {
  title: string;
  showBackButton?: boolean;
  // an extra button on the right, before the More button, like the journal's lock.
  // it shows whenever rightIcon is set
  rightIcon?: ImageSourcePropType;
  onRightPress?: () => void;
  textColor?: string;
}

export default function PageHeader({
  title,
  showBackButton = false,
  rightIcon,
  onRightPress,
  textColor = 'black',
}: PageHeaderProps) {
  const router = useRouter();
  const { openDrawer } = useDrawer();

  // the More button opens the side drawer. it sits on the far right of every
  // top-level (bottom-nav) page — i.e. whenever there's no back button.
  const showMoreButton = !showBackButton;

  return (
    <View
      style={{
        height: 40,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 15,
      }}
    >
      {/* left side */}
      <View style={{ width: 40 }}>
        {showBackButton && (
          <Pressable
            onPress={() => router.back()}
            style={{ flexDirection: 'row', alignItems: 'center' }}
          >
            <Image source={SYSTEM_ICONS.sortLeft} style={{ width: 20, height: 20 }} />
          </Pressable>
        )}
      </View>

      {/* center */}
      <View style={{ flex: 1, alignItems: 'center' }}>
        <Text
          style={[fontStyles.h1, { color: textColor }]}
          numberOfLines={1}
        >
          {title}
        </Text>
      </View>

      {/* right side: [rightIcon button] [More]. More is always rightmost */}
      <View style={{ minWidth: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' }}>
        {!!rightIcon && (
          <Pressable
            style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}
            onPress={onRightPress}
          >
            <Image
              source={rightIcon}
              style={{ width: 20, height: 20 }}
              tintColor={SECONDARY_ICON}
            />
          </Pressable>
        )}

        {showMoreButton && (
          <Pressable
            style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}
            onPress={() => openDrawer()}
          >
            <Image
              source={SYSTEM_ICONS.more}
              style={{ width: 20, height: 20 }}
              tintColor={SECONDARY_ICON}
            />
          </Pressable>
        )}
      </View>
    </View>
  );
}