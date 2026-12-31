// @/colors/core.ts
// the colors used all over the app. anything that only belongs to one feature
// has its own file instead (rewards.ts, habits.ts) or lives in pages.ts
import { withOpacity } from './withOpacity';

// how see-through things get, so every faded or pressed thing in the app fades the same amount
export const OPACITY = {
  // anything while your finger is on it
  Pressed: 0.6,
  // labels, hints and icons that sit behind the main content
  Secondary: 0.7,
  // placeholders, wheel values that aren't picked, days from other months
  Faded: 0.4,
  // things you can't tap right now
  Disabled: 0.25,
  // whole cards that are tucked away but still readable, like archived paths and past countdowns
  Archived: 0.6,
  // very strong opacity
  Strong: 0.8,
} as const;

export const COLORS = {
  // the app's main green: selected tabs, checkboxes, buttons
  Primary: '#9BDEAC',
  // the pink that goes with it: today's date, highlights, finished progress bars
  Accent: '#F682A4',
  // a strong red for things that need to stand out, like a date that isn't today
  Secondary: '#DD2D4A',
  // starred / favorite icons
  Star: '#EA3434',
  // faded text, like a placeholder in an empty input
  Placeholder: withOpacity('#000000', OPACITY.Faded),
  // the soft pink behind times, like on the time wheel and in settings
  TimeLabel: '#FFE6FF',
  // the dark see-through layer behind every popup
  Backdrop: 'rgba(0,0,0,0.5)',
} as const;
