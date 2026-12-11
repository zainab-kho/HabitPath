// @/navigation/DrawerContext.tsx
// whether the side drawer is open, and its slide-in position, shared by the drawer itself
// and anything that opens it (the More button in PageHeader)
import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Animated } from 'react-native';

// how wide the drawer is. it sits this far off the right edge when closed
export const DRAWER_WIDTH = 230;

interface DrawerContextType {
  // true while the drawer is on screen at all, sliding included
  open: boolean;
  // 0 when fully open, DRAWER_WIDTH when fully closed
  translateX: Animated.Value;
  // velocity is how fast a finger was already moving it, in points per second, so a flick
  // carries straight on instead of starting from a standstill. the More button leaves it at 0
  openDrawer: (velocity?: number) => void;
  closeDrawer: () => void;
  // puts the drawer on screen without moving it, for when a finger is about to drag it in
  showDrawer: () => void;
}

const DrawerContext = createContext<DrawerContextType | undefined>(undefined);

export function DrawerProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const translateX = useRef(new Animated.Value(DRAWER_WIDTH)).current;

  const showDrawer = useCallback(() => setOpen(true), []);

  const openDrawer = useCallback((velocity = 0) => {
    setOpen(true);
    Animated.spring(translateX, {
      toValue: 0,
      velocity,
      // a fast flick could otherwise swing the drawer past fully open and leave a gap at the edge
      overshootClamping: true,
      useNativeDriver: true,
      tension: 40,
      friction: 10,
    }).start();
  }, [translateX]);

  const closeDrawer = useCallback(() => {
    Animated.timing(translateX, {
      toValue: DRAWER_WIDTH,
      duration: 250,
      useNativeDriver: true,
    }).start(() => setOpen(false));
  }, [translateX]);

  const value = useMemo(
    () => ({ open, translateX, openDrawer, closeDrawer, showDrawer }),
    [open, translateX, openDrawer, closeDrawer, showDrawer],
  );

  return <DrawerContext.Provider value={value}>{children}</DrawerContext.Provider>;
}

export function useDrawer() {
  const context = useContext(DrawerContext);
  if (!context) throw new Error('useDrawer must be used within DrawerProvider');
  return context;
}
