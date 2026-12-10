// @/constants/journal.ts
// the five moods shown on a new or edited journal entry. any other mood can still be picked
// from the full list, and then takes the middle spot. their colors are in colors/journal.ts
import type { Mood } from '@/colors';

export const MAIN_MOODS: Mood[] = ['stressed', 'sad', 'okay', 'relaxed', 'happy'];
