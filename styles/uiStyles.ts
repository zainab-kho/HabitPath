// @/styles/uiStyles.ts
// small shared pieces: text inputs and badges
import { StyleSheet } from 'react-native';

export const uiStyles = StyleSheet.create({
    // a white text box with a black border
    inputField: {
        backgroundColor: '#fff',
        borderWidth: 1,
        borderRadius: 12,
        padding: 15,
        fontFamily: 'apercu_med',
    },
    // a small rounded tag, like the points on a habit or the time pills in settings. give it a
    // background and border color (the border is black otherwise). pair it with badgeIcon and
    // badgeText for the tiny icon-and-number look, or put your own text in it
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 10,
        paddingVertical: 3,
        gap: 4,
        borderWidth: 1,
        borderRadius: 12,
    },
    badgeIcon: {
        width: 11,
        height: 11,
    },
    badgeText: {
        fontFamily: 'label',
        fontSize: 10,
    },
});