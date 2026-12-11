// @/ui/PageContainer.tsx
// the frame every page sits in: keeps the content below the status bar with space on the
// sides, and adds the bottom nav bar on the main pages
import React, { ReactNode } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomNav } from '@/navigation/BottomNav';

interface PageContainerProps {
  children?: ReactNode;
  // for the content area, inside the side margins
  style?: StyleProp<ViewStyle>;
  // the main pages (habits, paths...) have the nav bar. pages you go into from them don't
  showBottomNav?: boolean;
}

export default function PageContainer({ children, style, showBottomNav = false }: PageContainerProps) {
  // the status bar's height on this phone (the notch or dynamic island), so the page
  // starts right under it on every iphone instead of at a guessed distance
  const { top } = useSafeAreaInsets();

  return (
    <View style={{ flex: 1 }}>
      <View style={[{ flex: 1, marginTop: top, marginHorizontal: '5%' }, style]}>
        {children}
      </View>

      {showBottomNav && <BottomNav />}
    </View>
  );
}
