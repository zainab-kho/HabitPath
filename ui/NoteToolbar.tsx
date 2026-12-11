// @/ui/NoteToolbar.tsx
// the formatting bar above the keyboard on a note (bold, headings, lists...). it replaces
// tentap's built-in icon toolbar with a pill in the notes colors that scrolls sideways.
// like tentap's own, it only shows while you're typing in the note
import {
  type BridgeState,
  type EditorBridge,
  useBridgeState,
  useKeyboard,
} from '@10play/tentap-editor';
import { Pressable, ScrollView, StyleSheet, Text, type TextStyle, View } from 'react-native';

import { OPACITY, PAGE } from '@/colors';
import { fontStyles } from '@/styles';

/* ============================================================================
   BUTTONS
============================================================================ */

type ToolbarItem = {
  key: string;
  label: string;
  // extra styling so the label previews what it does, like the "I" in italics
  labelStyle?: TextStyle;
  // whether the cursor is already in this style, so the button shows as on
  isActive: (state: BridgeState) => boolean;
  onPress: (editor: EditorBridge, state: BridgeState) => void;
};

const ITEMS: ToolbarItem[] = [
  { key: 'bold', label: 'B', labelStyle: { fontFamily: 'apercu_bold' },
    isActive: s => s.isBoldActive, onPress: e => e.toggleBold() },
  { key: 'italic', label: 'I', labelStyle: { fontStyle: 'italic' },
    isActive: s => s.isItalicActive, onPress: e => e.toggleItalic() },
  { key: 'underline', label: 'U', labelStyle: { textDecorationLine: 'underline' },
    isActive: s => s.isUnderlineActive, onPress: e => e.toggleUnderline() },
  { key: 'h1', label: 'H1',
    isActive: s => s.headingLevel === 1, onPress: e => e.toggleHeading(1) },
  { key: 'h2', label: 'H2',
    isActive: s => s.headingLevel === 2, onPress: e => e.toggleHeading(2) },
  { key: 'h3', label: 'H3',
    isActive: s => s.headingLevel === 3, onPress: e => e.toggleHeading(3) },
  // back to normal text: turns off whichever heading is on
  { key: 'body', label: 'Aa',
    isActive: s => !s.headingLevel,
    onPress: (e, s) => { if (s.headingLevel) e.toggleHeading(s.headingLevel as 1 | 2 | 3 | 4 | 5 | 6); } },
  { key: 'bullet', label: '•',
    isActive: s => s.isBulletListActive, onPress: e => e.toggleBulletList() },
  { key: 'ordered', label: '1.',
    isActive: s => s.isOrderedListActive, onPress: e => e.toggleOrderedList() },
  { key: 'task', label: '☑',
    isActive: s => s.isTaskListActive, onPress: e => e.toggleTaskList() },
  { key: 'quote', label: '❝',
    isActive: s => s.isBlockquoteActive, onPress: e => e.toggleBlockquote() },
];

/* ============================================================================
   TOOLBAR
============================================================================ */

// each button's height, and the padding around the row of them
const BUTTON_HEIGHT = 34;
const BAR_PADDING = 6;

export function NoteToolbar({ editor }: { editor: EditorBridge }) {
  const state = useBridgeState(editor);
  const { isKeyboardUp } = useKeyboard();

  if (!isKeyboardUp || !state.isFocused) return null;

  return (
    <View style={styles.bar}>
      <ScrollView
        horizontal
        directionalLockEnabled
        alwaysBounceVertical={false}
        alwaysBounceHorizontal={false}
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
        style={styles.scroll}
        contentContainerStyle={styles.row}
      >
        {ITEMS.map(item => {
          const active = item.isActive(state);
          return (
            <Pressable
              key={item.key}
              style={({ pressed }) => [styles.button, active && styles.buttonActive, pressed && styles.buttonPressed]}
              onPress={() => item.onPress(editor, state)}
            >
              <Text style={[fontStyles.bodySmall, item.labelStyle, active && styles.labelActive]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

/* ============================================================================
   STYLES
============================================================================ */

const styles = StyleSheet.create({
  // the pill. it clips the scrolling buttons to its rounded corners
  bar: {
    overflow: 'hidden',
    marginHorizontal: 10,
    marginBottom: 10,
    backgroundColor: PAGE.notes.primary[1],
    borderWidth: 2,
    borderColor: PAGE.notes.primary[0],
    borderRadius: 20,
  },
  // exactly as tall as the buttons plus padding, so the bar can only scroll sideways
  scroll: {
    height: BUTTON_HEIGHT + BAR_PADDING * 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: BAR_PADDING,
    paddingHorizontal: 8,
    gap: 4,
  },
  button: {
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 40,
    height: BUTTON_HEIGHT,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  buttonActive: {
    backgroundColor: '#000',
  },
  // fades while your finger is on it, like the bottom nav
  buttonPressed: {
    opacity: OPACITY.Pressed,
  },
  labelActive: {
    color: '#fff',
  },
});
