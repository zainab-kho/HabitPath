// @/colors/pages.ts
// each page's own color scheme: its background gradient, borders and accent colors.
// the background arrays are also read by name through AppLinearGradient (variant="journal.background")
import { REWARD_COLORS } from './rewards';

export const PAGE = {
  auth: {
    background: ['#C9FFBF', '#FFAFBD'],
    primary: ['#FED0FF', '#55D7B0'],
  },
  path: {
    background: ['#FAF3DD', '#C8D5B9', '#8FC0A9'],
    primary: ['#FFF5DF', '#8FC0A9'],
  },
  journal: {
    background: ['#8F94FB', '#BEC1FF'],
    foreground: ['#F9F8FF'],
    primary: ['#ED8BE7', '#55D7B0'],
    // the "read more" link on journal entries
    link: ['#0000EE'],
  },
  notes: {
    background: ['#FFDBF7', '#FFD3FF', '#FFE7FF'],
    primary: ['#75A9FF', '#FFA4D8']
  },
  assignments: {
    background: ['#FFEFBA', '#FFFFFF'],
    foreground: ['#E9E4F0'],
    primary: ['#F5924F', '#EEA2DA'],
  },
  mealPlan: {
    background: ['#B2D1FF', '#F5FAFF'],
    primary: ['#A2A5F0', '#F494B2', '#A2ACBD'],
    mealItemBadge: ['#FFFFFF']
  },
  countdown: {
    background: ['#DBD9DC', '#DBD9DC'],
    primary: ['#FF6868', '#947591']
  },
  settings: {
    background: ['#FDFBFB', '#EBEDEE'],
  },
  rewards: {
    background: ['#F9FFA6', '#FFE8B1', '#FF7F50'],
    primary: ['#FFD581', REWARD_COLORS.Points],
  },
} as const;
