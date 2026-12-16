// @/lib/splash.ts
// keeps the splash screen up until the first real page is ready, instead of letting it
// hide on the app's first frame (which is blank while fonts and the session load).
// the habits page, sign-in screen and tutorial call hideSplash once they can show something.
// hideSplash is safe to call any number of times
import * as SplashScreen from 'expo-splash-screen';

// the longest the splash can stay up, so a slow load never leaves someone stuck on it
const MAX_SPLASH_MS = 4000;

let hidden = false;

export function holdSplash() {
  SplashScreen.preventAutoHideAsync().catch(() => {});
  setTimeout(hideSplash, MAX_SPLASH_MS);
}

export function hideSplash() {
  if (hidden) return;
  hidden = true;
  SplashScreen.hideAsync().catch(() => {});
}
