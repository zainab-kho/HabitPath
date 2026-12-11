// @/ui/AppLinearGradient.tsx
// a page's background gradient, picked by name from colors/pages.ts: variant="journal.background"
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';

import { PAGE } from '@/colors';

// every 'page.background...' name in PAGE, worked out from PAGE itself. adding a page with a
// background there makes it usable here, and a typo in a variant name is a type error
type GradientPath = {
  [Section in keyof typeof PAGE]: {
    [Key in keyof (typeof PAGE)[Section]]: Key extends `background${string}`
      ? `${Section & string}.${Key & string}`
      : never;
  }[keyof (typeof PAGE)[Section]];
}[keyof typeof PAGE];

interface AppLinearGradientProps {
  variant: GradientPath;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

// looks up 'journal.background' as PAGE.journal.background
function gradientColors(path: GradientPath) {
  const [section, key] = path.split('.');
  return (PAGE as any)[section][key] as [string, string, ...string[]];
}

export function AppLinearGradient({ variant, children, style }: AppLinearGradientProps) {
  return (
    <LinearGradient
      colors={gradientColors(variant)}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[{ flex: 1 }, style]}
    >
      {children}
    </LinearGradient>
  );
}
