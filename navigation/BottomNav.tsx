// @/navigation/BottomNav.tsx
// the tab bar along the bottom of the main pages. habits is always first, the other three
// are whichever pages were picked in settings. the open page's icon turns green
import { useRouter, usePathname } from 'expo-router';
import React from 'react';
import { Image, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS, OPACITY, withOpacity } from '@/colors';
import { FIXED_TAB, NAV_DESTINATIONS } from '@/constants';
import { useNavTabs } from '@/navigation/NavTabsContext';

const ICON_SIZE = 30;
// the space above the icons, and below them before the home bar
const BAR_PADDING = 10;
// the icons of the pages that aren't open
const INACTIVE_TINT = withOpacity('#000000', OPACITY.Faded);

export function BottomNav() {
  const router = useRouter();
  const pathname = usePathname();
  const { bottom } = useSafeAreaInsets();
  const { navTabs } = useNavTabs();

  const tabs = [NAV_DESTINATIONS[FIXED_TAB], ...navTabs.map(id => NAV_DESTINATIONS[id])];

  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-around',
        // the bar grows by the home bar's height on phones that have one
        paddingTop: BAR_PADDING,
        paddingBottom: bottom + BAR_PADDING,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#000',
      }}
    >
      {tabs.map(tab => {
        // usePathname leaves out route groups like "(tabs)", which is what `match` is written for.
        // a page inside a tab's section (like a single note) keeps that tab lit
        const isActive = pathname === tab.match || pathname.startsWith(tab.match + '/');

        return (
          <Pressable
            key={tab.id}
            onPress={() => router.replace(tab.route)}
            style={({ pressed }) => ({
              flex: 1,
              alignItems: 'center',
              paddingVertical: 8,
              opacity: pressed ? OPACITY.Pressed : 1,
            })}
          >
            <Image
              source={tab.icon}
              style={{ width: ICON_SIZE, height: ICON_SIZE }}
              tintColor={isActive ? COLORS.Primary : INACTIVE_TINT}
            />
          </Pressable>
        );
      })}
    </View>
  );
}
