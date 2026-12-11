// @/hooks/useQuickWriteButton.ts
// which quick-write button the habits page shows next to the add-habit button: a new journal
// entry, a new note, or both. it's a layout choice for this phone, so it's saved here and not
// on the account (and isn't wiped on sign out)
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { STORAGE_KEYS } from '@/storage/keys';

export type QuickWriteButton = 'journal' | 'notes' | 'both';

// the choices in settings, in order
export const QUICK_WRITE_OPTIONS: { value: QuickWriteButton; label: string; hint: string }[] = [
  { value: 'journal', label: 'Journal', hint: 'Opens a new journal entry' },
  { value: 'notes', label: 'Notes', hint: 'Opens a new note, ready to type' },
  { value: 'both', label: 'Both', hint: 'Notes on the left, journal on the right' },
];

// reads the choice every time the screen comes into view, so a change in settings shows
// up as soon as you go back to habits. `loaded` is false until the first read finishes,
// so the habits page doesn't flash the wrong button
export function useQuickWriteButton() {
  const [choice, setChoice] = useState<QuickWriteButton>('journal');
  const [loaded, setLoaded] = useState(false);

  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem(STORAGE_KEYS.QUICK_WRITE_BUTTON)
        .then(saved => {
          if (QUICK_WRITE_OPTIONS.some(option => option.value === saved)) setChoice(saved as QuickWriteButton);
        })
        .catch(() => {})
        .finally(() => setLoaded(true));
    }, []),
  );

  const choose = useCallback((next: QuickWriteButton) => {
    setChoice(next);
    AsyncStorage.setItem(STORAGE_KEYS.QUICK_WRITE_BUTTON, next).catch(() => {});
  }, []);

  return { choice, choose, loaded };
}
