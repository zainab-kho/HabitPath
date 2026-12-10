// @/styles/journalStyles.ts
// the cards on the journal entry pages (new entry and viewing an entry)
import { PAGE } from '@/colors';
import { StyleSheet } from 'react-native';

export const journalStyles = StyleSheet.create({
    // the mood picker card
    card: {
        borderWidth: 2,
        borderColor: PAGE.journal.primary[1],
        backgroundColor: PAGE.journal.foreground[0],
        borderRadius: 20,
        paddingVertical: 10,
        paddingHorizontal: 10,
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
        fontSize: 11,
        opacity: 0.5,
    },

    // where you were when you wrote it
    locationCard: {
        borderWidth: 2,
        borderColor: PAGE.journal.primary[1],
        backgroundColor: '#fff',
        borderRadius: 20,
        paddingHorizontal: 10,
        marginBottom: 10, 
    },

    // the card holding the entry text, and the text box inside it
    journalCard: {
        borderWidth: 2,
        borderColor: PAGE.journal.primary[1],
        backgroundColor: '#fff',
        borderRadius: 20,
        paddingHorizontal: 10,
        paddingVertical: 10,
        maxHeight: 300,
    },

    textArea: {
        height: 250,
        paddingVertical: 12,
        paddingHorizontal: 10,
        fontSize: 15,
        lineHeight: 22,
        overflow: 'hidden',
    },
});