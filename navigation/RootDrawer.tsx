// @/navigation/RootDrawer.tsx
// the side drawer with every page in the app. it slides in from the right, either from the
// More button in the page header or by swiping left from the right edge of the screen.
// it's drawn over everything here instead of in a Modal, so it can follow your finger
import { Href, useRouter } from 'expo-router';
import React, { useRef } from 'react';
import { Animated, Image, ImageSourcePropType, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS, OPACITY, withOpacity } from '@/colors';
import { SYSTEM_ICONS } from '@/constants';
import { useAuth } from '@/contexts/AuthContext';
import { DRAWER_WIDTH, useDrawer } from '@/navigation/DrawerContext';
import { fontStyles } from '@/styles';

/* ============================================================================
   SETTINGS
============================================================================ */

// the strip along the right edge that catches the swipe. it stays inside the pages' side
// margin, so it never sits over a button
const EDGE_WIDTH = 16;
// how far a finger moves sideways before it counts as a swipe and not a tap
const SWIPE_START = 10;
// let go past a third of the way (or with a quick flick) and the drawer finishes the move
const SNAP_DISTANCE = DRAWER_WIDTH / 3;
const SNAP_SPEED = 0.5;

const ICON_TINT = withOpacity('#000000', OPACITY.Secondary);

/* ============================================================================
   PAGES
============================================================================ */

type DrawerItem = { label: string; icon: ImageSourcePropType; href: Href };

// opening a page from here passes from: 'drawer', so it shows a back button instead of the bottom nav
const MENU_ITEMS: DrawerItem[] = [
  { label: 'All Goals', icon: SYSTEM_ICONS.list, href: { pathname: '/more/goals', params: { from: 'drawer' } } },
  { label: 'Paths', icon: SYSTEM_ICONS.path, href: { pathname: '/paths', params: { from: 'drawer' } } },
  { label: 'Rewards', icon: SYSTEM_ICONS.reward, href: { pathname: '/more/rewards', params: { from: 'drawer' } } },
  { label: 'Journal', icon: SYSTEM_ICONS.journal, href: { pathname: '/more/journal', params: { from: 'drawer' } } },
  { label: 'Notes', icon: SYSTEM_ICONS.lists, href: { pathname: '/more/notes', params: { from: 'drawer' } } },
  { label: 'Assignments', icon: SYSTEM_ICONS.assignment, href: { pathname: '/more/assignments', params: { from: 'drawer' } } },
  { label: 'Meal Plan', icon: SYSTEM_ICONS.grocery, href: { pathname: '/more/meal-plan', params: { from: 'drawer' } } },
  { label: 'Countdown', icon: SYSTEM_ICONS.stopwatch, href: { pathname: '/more/countdown', params: { from: 'drawer' } } },
  { label: 'Settings', icon: SYSTEM_ICONS.settings, href: '/more/settings' },
];

/* ============================================================================
   DRAWER
============================================================================ */

export function RootDrawer() {
  const router = useRouter();
  const { user } = useAuth();
  const { top, bottom } = useSafeAreaInsets();
  const { open, translateX, openDrawer, closeDrawer, showDrawer } = useDrawer();

  // keeps a drag inside the drawer's range: 0 (open) to DRAWER_WIDTH (closed)
  const clamp = (x: number) => Math.max(0, Math.min(DRAWER_WIDTH, x));

  // a swipe left from the right edge pulls the drawer out under the finger
  const edgeSwipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dx < -SWIPE_START && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        translateX.stopAnimation();
        translateX.setValue(DRAWER_WIDTH);
        showDrawer();
      },
      onPanResponderMove: (_, g) => translateX.setValue(clamp(DRAWER_WIDTH + g.dx)),
      onPanResponderRelease: (_, g) => {
        // the finger's speed comes in points per millisecond, the spring wants points per second
        if (g.vx < -SNAP_SPEED || -g.dx > SNAP_DISTANCE) openDrawer(g.vx * 1000);
        else closeDrawer();
      },
      onPanResponderTerminate: () => closeDrawer(),
    }),
  ).current;

  // a swipe right on the open drawer pushes it back out
  const drawerSwipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dx > SWIPE_START && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderGrant: () => translateX.stopAnimation(),
      onPanResponderMove: (_, g) => translateX.setValue(clamp(g.dx)),
      onPanResponderRelease: (_, g) => {
        if (g.vx > SNAP_SPEED || g.dx > SNAP_DISTANCE) closeDrawer();
        else openDrawer();
      },
      onPanResponderTerminate: () => openDrawer(),
    }),
  ).current;

  // the drawer shuts first, then the page opens, so the two moves don't overlap
  const goTo = (href: Href) => {
    closeDrawer();
    setTimeout(() => router.push(href), 200);
  };

  // the dark layer fades in as the drawer slides out
  const backdropOpacity = translateX.interpolate({
    inputRange: [0, DRAWER_WIDTH],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  // nothing to open while signed out
  if (!user) return null;

  return (
    <>
      {/* stops above the bottom nav (10 + 46 + 10 points, plus the home bar) so its last tab stays tappable */}
      <View {...edgeSwipe.panHandlers} style={[styles.edge, { bottom: bottom + 66 }]} />

      {open && (
        <View style={[StyleSheet.absoluteFill, styles.overlay]}>
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: backdropOpacity }]}>
            <Pressable onPress={closeDrawer} style={styles.backdrop} />
          </Animated.View>

          <Animated.View
            {...drawerSwipe.panHandlers}
            style={[styles.panel, { paddingTop: top + 8, paddingBottom: bottom, transform: [{ translateX }] }]}
          >
            {MENU_ITEMS.map(item => (
              <Pressable
                key={item.label}
                onPress={() => goTo(item.href)}
                style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
              >
                <Image source={item.icon} style={styles.icon} tintColor={ICON_TINT} />
                <Text style={[fontStyles.body, styles.label]}>{item.label}</Text>
                <Image source={SYSTEM_ICONS.sortRight} style={styles.arrow} tintColor={ICON_TINT} />
              </Pressable>
            ))}
          </Animated.View>
        </View>
      )}
    </>
  );
}

/* ============================================================================
   STYLES
============================================================================ */

const styles = StyleSheet.create({
  edge: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: EDGE_WIDTH,
    zIndex: 50,
  },
  // above the feedback tab and the edge strip
  overlay: {
    zIndex: 100,
  },
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.Backdrop,
  },
  panel: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: DRAWER_WIDTH,
    backgroundColor: '#fff',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  itemPressed: {
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  icon: {
    width: 24,
    height: 24,
    marginRight: 16,
  },
  label: {
    flex: 1,
    fontSize: 17,
  },
  arrow: {
    width: 15,
    height: 15,
  },
});
