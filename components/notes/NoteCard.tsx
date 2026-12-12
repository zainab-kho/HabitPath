// @/components/notes/NoteCard.tsx
import React, { useRef } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Swipeable, { SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { SharedValue } from 'react-native-reanimated';

import { BUTTON_COLORS, PAGE } from '@/colors';
import { SYSTEM_ICONS } from '@/constants';
import { notePreview } from '@/lib/editor/noteContent';
import { Note } from '@/types/Note';
import ShadowBox from '@/ui/ShadowBox';
import SwipeActionSlide from '@/ui/SwipeActionSlide';
import { fontStyles } from '@/styles';

interface NoteCardProps {
    note: Note;
    onPress: () => void;
    // standard actions (regular list)
    onPin?: () => void;
    onFolder?: () => void;
    onDelete?: () => void;
    // deleted-notes actions — when provided these replace the standard ones
    onRecover?: () => void;
    onDeleteForever?: () => void;
}

const formatEditedDate = (iso: string) =>
    new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const formatEditedTime = (iso: string) =>
    new Date(iso)
        .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
        .replace(' ', '')
        .toLowerCase();

export default function NoteCard({
    note,
    onPress,
    onPin,
    onFolder,
    onDelete,
    onRecover,
    onDeleteForever,
}: NoteCardProps) {
    const swipeableRef = useRef<SwipeableMethods>(null);

    const closeThen = (fn?: () => void) => () => {
        swipeableRef.current?.close();
        fn?.();
    };

    // swipe left reveals the actions on the right (same pattern as habit cards)
    const renderRightActions = (progress: SharedValue<number>) => {
        const actions = onRecover || onDeleteForever
            ? [
                { icon: SYSTEM_ICONS.undo, onPress: closeThen(onRecover), tint: '#54d697' },
                { icon: SYSTEM_ICONS.trash, onPress: closeThen(onDeleteForever), tint: BUTTON_COLORS.Delete },
            ]
            : [
                { icon: SYSTEM_ICONS.pin, onPress: closeThen(onPin), tint: PAGE.notes.primary[0] },
                { icon: SYSTEM_ICONS.folder, onPress: closeThen(onFolder), tint: PAGE.notes.primary[1] },
                { icon: SYSTEM_ICONS.trash, onPress: closeThen(onDelete), tint: '#FF7A7A' },
            ];

        return (
            <View style={styles.actionsContainer}>
                {actions.map((action, i) => (
                    <SwipeActionSlide key={i} progress={progress} startOffset={(actions.length - i) * 60}>
                        <Pressable onPress={action.onPress} style={styles.actionButton}>
                            <Image source={action.icon} style={[styles.actionIcon, { tintColor: action.tint }]} />
                        </Pressable>
                    </SwipeActionSlide>
                ))}
            </View>
        );
    };

    const body = notePreview(note);

    return (
        <Swipeable
            ref={swipeableRef}
            renderRightActions={renderRightActions}
            overshootRight={false}
            friction={2}
        >
            <ShadowBox
                contentBorderRadius={20}
                shadowColor={PAGE.notes.primary[0]}
                shadowBorderRadius={25}
                shadowOffset={{ x: 0, y: 5 }}
                style={styles.cardWrap}>
                <Pressable onPress={onPress} style={styles.card}>
                    <View style={styles.row}>
                        <Text style={styles.title} numberOfLines={1}>
                            {note.title.trim() || 'body'}
                        </Text>
                        <Text style={styles.date}>{formatEditedDate(note.updatedAt)}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.body} numberOfLines={2}>
                            {body || ''}
                        </Text>
                        <Text style={styles.time}>{formatEditedTime(note.updatedAt)}</Text>
                    </View>
                </Pressable>
            </ShadowBox>
        </Swipeable>
    );
}

const styles = StyleSheet.create({
    cardWrap: {
        marginBottom: 18,
    },
    card: {
        // match the journal entry card
        padding: 20,
        gap: 10,
        marginBottom: 5,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 10,
    },
    title: {
        ...fontStyles.bold,
        flex: 1,
    },
    date: {
        ...fontStyles.body,
    },
    body: {
        ...fontStyles.bodyLight,
        flex: 1,
        lineHeight: 20,
    },
    time: {
        fontFamily: 'label',
        fontSize: 13,
        opacity: 0.6,
    },
    actionsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingLeft: 10,
        marginBottom: 12,
    },
    actionButton: {
        width: 44,
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 15,
    },
    actionIcon: {
        width: 26,
        height: 26,
    },
});
