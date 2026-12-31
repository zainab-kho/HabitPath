export const STORAGE_KEYS = {
  RESET_TIME: '@reset_time',
  TOTAL_POINTS: '@total_points',

  HABITS_CACHE: '@habits_cache',
  HABITS_DIRTY: '@habits_dirty',

  TOGGLE_STATE: '@habits_toggle',
  WEEKLY_COLLAPSED: '@habits_weekly_collapsed',

  // configurable bottom-nav tabs (slots 2–4; slot 1 is always Habits)
  NAV_TABS: '@nav_tabs',

  // which quick-write button(s) the habits page shows: journal, notes or both
  QUICK_WRITE_BUTTON: '@quick_write_button',

  JOURNAL_CACHE: '@journal_cache',
  JOURNAL_DIRTY: '@journal_dirty',

  USER_SETTINGS: '@user_settings',
  USER_DAY_OF_WEEK_CHOICE: '@user_day_of_week_choice',
  // for the first-launch tutorial (not built yet)
  ONBOARDING_COMPLETE: '@onboarding_complete',

  // countdowns with reminders — read by the notification scheduler on every habit sync
  COUNTDOWNS_CACHE: '@countdowns_cache',

  // assignments with due dates — read by the notification scheduler the same way
  ASSIGNMENTS_CACHE: '@assignments_cache',

  // set once someone has seen the "tap to change the icon" hint on the new habit page.
  // a phone setting, so it isn't wiped on sign out
  ICON_HINT_SEEN: '@icon_hint_seen',

  // "fresh" or "updated": set the first time this install opens (see lib/crypto/keyStore.ts).
  // a phone setting, so it isn't wiped on sign out
  INSTALL_MARKER: '@install_marker',

  // + a user id: says the journal was unlocked on THIS install, not one that was deleted
  JOURNAL_UNLOCKED_HERE: '@journal_unlocked_here_',

  // the running habit timer, saved as timestamps so it survives leaving or closing the app
  ACTIVE_TIMER: '@active_timer',

  // which meal sections (breakfast, lunch...) show on the meal plan
  MEAL_PLAN_SECTIONS: '@meal_plan_sections',

  REDEEMED_POINTS: '@redeemed_points',
  EXCHANGE_RATE: '@exchange_rate',

  // bumped when a breaking cache change is made — triggers a one-time wipe on next launch
  CACHE_VERSION: '@cache_version',
} as const;

// increment this whenever old cached data needs to be force-wiped across all devices
export const CURRENT_CACHE_VERSION = '2';

// everything saved on the phone for the signed-in person. wiped on sign out.
// when you add a key above, decide if it belongs here: anything tied to the
// account goes in, layout preferences for this phone stay out
export const USER_CACHE_KEYS = [
  STORAGE_KEYS.RESET_TIME,
  STORAGE_KEYS.HABITS_CACHE,
  STORAGE_KEYS.HABITS_DIRTY,
  STORAGE_KEYS.TOGGLE_STATE,
  STORAGE_KEYS.JOURNAL_CACHE,
  STORAGE_KEYS.JOURNAL_DIRTY,
  STORAGE_KEYS.USER_SETTINGS,
  STORAGE_KEYS.USER_DAY_OF_WEEK_CHOICE,
  STORAGE_KEYS.TOTAL_POINTS,
  STORAGE_KEYS.REDEEMED_POINTS,
  STORAGE_KEYS.EXCHANGE_RATE,
  STORAGE_KEYS.ACTIVE_TIMER,
]
