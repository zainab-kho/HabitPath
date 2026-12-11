// @/styles/journalStyles.ts
// the cards on the journal entry pages (new entry and viewing an entry)
import { OPACITY, PAGE } from '@/colors';
import { StyleSheet } from 'react-native';

// what every journal card shares: the rounded border in the journal's green
const cardBase = {
  borderWidth: 2,
  borderColor: PAGE.journal.primary[1],
  borderRadius: 20,
  paddingHorizontal: 10,
};

export const journalStyles = StyleSheet.create({
  // the mood picker card
  card: {
    ...cardBase,
    backgroundColor: PAGE.journal.foreground[0],
    paddingVertical: 10,
  },

  // the row of moods, and each mood in it
  moodRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },

  moodItem: {
    alignItems: 'center',
    gap: 8,
  },

  moodLabel: {
    fontFamily: 'label',
    fontSize: 11,
    opacity: OPACITY.Secondary,
  },

  // where you were when you wrote it
  locationCard: {
    ...cardBase,
    backgroundColor: '#fff',
    marginBottom: 10,
  },

  // the card holding the entry text, and the text box inside it.
  // the text box uses fontStyles.body for its font and size
  journalCard: {
    ...cardBase,
    backgroundColor: '#fff',
    paddingVertical: 10,
    maxHeight: 300,
  },

  textArea: {
    height: 250,
    paddingVertical: 12,
    paddingHorizontal: 10,
    lineHeight: 20,
    overflow: 'hidden',
  },
});
