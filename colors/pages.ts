// @/colors/pages.ts
// each page's own color scheme: its background gradient, borders and accent colors.
// the background arrays are also read by name through AppLinearGradient (variant="journal.background")
import { REWARD_COLORS } from './rewards';

export const PAGE = {
  auth: {
    background: ['#C9FFBF', '#FFAFBD'],
    primary: ['#FED0FF', '#55d7b0ff'],
  },
  path: {
    background: ['#faf3dd', '#c8d5b9', '#8fc0a9'],
    primary: ['#FFF5DF', '#8fc0a9'],
  },
  journal: {
    background: ['#8f94fb', '#bec1ffff'],
    foreground: ['#F9F8FF'],
    primary: ['#ED8BE7', '#55d7b0ff'],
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
    mealItemBadge: ['#fff']
  },
  countdown: {
    background: ['#DBD9DC', '#DBD9DC'],
    primary: ['#ff6868', '#947591']
  },
  settings: {
    background: ['#fdfbfb', '#ebedee'],
  },
  rewards: {
    background: ['#f9ffa6', '#ffe8b1', '#FF7F50'],
    primary: ['#FFD581', REWARD_COLORS.Points],
  },
} as const;
