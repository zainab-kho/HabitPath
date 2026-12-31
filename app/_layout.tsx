// @/app/_layout.tsx
// Must be first: installs a secure random source (crypto.getRandomValues) that
// the journal encryption relies on. Nothing crypto-related may run before this.
import 'react-native-get-random-values';

import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { DrawerProvider } from '@/navigation/DrawerContext';
import { NavTabsProvider } from '@/navigation/NavTabsContext';
import { RootDrawer } from '@/navigation/RootDrawer';
import TimerBanner from '@/components/TimerBanner';
import { useFonts } from "expo-font";
import { Stack, useRouter, useSegments } from "expo-router";
import { useEffect } from 'react';
import { View } from 'react-native';

import { hideSplash, holdSplash } from '@/lib/splash';

// keep the splash up until a real page is ready (see lib/splash.ts)
holdSplash();

function RootLayoutNav() {
  const { user, loading, isPasswordRecovery } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  // sends people to the right place for whether they're signed in
  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === 'auth';
    // the reset link's screen. it has to stay reachable while signed out, because the
    // link signs them in a moment after the screen opens
    const inRecoveryRoute = segments[0] === 'reset-password';
    const onResetScreen = (segments as string[])[1] === 'ResetPassword' || inRecoveryRoute;

    // signed out (or resetting a password): the sign-in screens are ready to show
    if (!user || isPasswordRecovery) hideSplash();

    // mid-reset: stay on the reset screen until the password is changed or the reset is cancelled
    if (isPasswordRecovery) {
      if (!onResetScreen) router.replace('/auth/ResetPassword');
      return;
    }

    if (!user && !inAuthGroup && !inRecoveryRoute) {
      router.replace('/auth/LoginScreen');
    } else if (user && inAuthGroup) {
      // a brand new account sees the tutorial first
      router.replace(user.user_metadata?.onboarding_complete ? '/(tabs)/habits' : '/onboarding');
    }
  }, [user, loading, segments, isPasswordRecovery]);

  // blank until the saved session has been checked, so the sign-in screen doesn't flash
  if (loading) {
    return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }} />;
  }

  return (
    <NavTabsProvider>
      <DrawerProvider>
        <View style={{ flex: 1 }} pointerEvents="box-none">
          <Stack
            screenOptions={{
              headerShown: false,
              animation: 'none',
              gestureEnabled: false,
              contentStyle: { backgroundColor: 'transparent' },
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="auth/LoginScreen" />
            <Stack.Screen name="auth/ForgotPassword" />
            <Stack.Screen name="auth/ResetPassword" />
            <Stack.Screen name="reset-password" />
            <Stack.Screen name="onboarding" />
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          </Stack>

          {/* a habit timer that's going, shown over every page */}
          {user && <TimerBanner />}

          {/* global drawer */}
          <RootDrawer />
        </View>
      </DrawerProvider>
    </NavTabsProvider>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    apercu_bold: require('@/assets/fonts/Apercu/apercu_bold_pro.otf'),
    apercu_med: require('@/assets/fonts/Apercu/apercu_medium_pro.otf'),
    apercu_reg: require('@/assets/fonts/Apercu/apercu_regular_pro.otf'),
    label: require('@/assets/fonts/Inter/Inter-Medium.otf'),
  });

  if (!fontsLoaded) return null;

  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
}