// @/ui/FormCard.tsx
// the white card every "new / edit something" page is built on (new habit, countdown,
// meal, assignment, course, reward). the fields scroll inside it, and the button bar
// stays pinned along its bottom edge.
//
// when the keyboard opens, the card shrinks in one step so its bottom edge (and the button
// bar) sits right above the keyboard. the bar fades out first and back in after, so the
// jump is never seen
import { ReactNode, Ref, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle,
} from 'react-native';
import type { ScrollViewInstance, ViewInstance } from 'react-native';

import { fontStyles } from '@/styles';
import ShadowBox from '@/ui/ShadowBox';

// space under the card when the keyboard is down, so the buttons clear the iphone's home bar
const CARD_MARGIN_BOTTOM = 40;
// space between the card and the top of the keyboard when it's up
const KEYBOARD_GAP = 8;
// how fast the button bar fades out and back in around the jump (ms)
const FADE_OUT = 40;
const FADE_IN = 80;

export interface FormCardHandle {
  // scrolls the field being typed in back into view. pages call it from a field's onFocus,
  // for when the keyboard is already up and the person taps a different field
  scrollToFocusedInput: () => void;
}

interface FormCardProps {
  children: ReactNode;
  // the buttons along the bottom, usually FormButtons
  footer: ReactNode;
  // padding and spacing inside the scrolling part. most forms use the default
  contentStyle?: StyleProp<ViewStyle>;
  ref?: Ref<FormCardHandle>;
}

/* ============================================================================
   CARD
============================================================================ */

export default function FormCard({ children, footer, contentStyle, ref }: FormCardProps) {
  const cardRef = useRef<ViewInstance>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollY = useRef(0);
  const viewportHeight = useRef(0);
  const footerOpacity = useRef(new Animated.Value(1)).current;
  // how tall the card may be while the keyboard is up, so its bottom edge stops just above
  // the keyboard. null while the keyboard is down
  const [maxHeight, setMaxHeight] = useState<number | null>(null);
  // where the top of the keyboard is on screen (0 while it's down)
  const keyboardTop = useRef(0);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    // the bar fades out, the card changes size while it's hidden, then the bar fades back in
    const resizeCard = (getMaxHeight: (done: (height: number | null) => void) => void) => {
      Animated.timing(footerOpacity, { toValue: 0, duration: FADE_OUT, useNativeDriver: true }).start(() => {
        getMaxHeight(height => {
          setMaxHeight(height);
          Animated.timing(footerOpacity, { toValue: 1, duration: FADE_IN, useNativeDriver: true }).start();
        });
      });
    };

    const showSub = Keyboard.addListener(showEvent, event => {
      const top = event.endCoordinates.screenY;
      // ios repeats the show event when you tap from one field to another. the keyboard
      // hasn't moved, so neither does the card
      if (top === keyboardTop.current) return;
      keyboardTop.current = top;

      // measured from the card's own top edge, so it works the same for a short card
      // and one that fills the screen
      resizeCard(done => {
        cardRef.current?.measureInWindow((_x, cardTop) => done(Math.max(0, top - KEYBOARD_GAP - cardTop)));
      });
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      keyboardTop.current = 0;
      resizeCard(done => done(null));
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [footerOpacity]);

  const scrollToFocusedInput = () => {
    const input = TextInput.State.currentlyFocusedInput();
    // getInnerViewRef exists at runtime but is missing from the ScrollView types
    const inner = (scrollRef.current as unknown as { getInnerViewRef?: () => ViewInstance | null })?.getInnerViewRef?.();
    if (!input || !inner) return;

    input.measureLayout(inner, (_x, y, _width, height) => {
      const pad = 24;
      const visibleTop = scrollY.current;
      const visibleBottom = visibleTop + viewportHeight.current;
      if (y + height + pad > visibleBottom) {
        scrollRef.current?.scrollTo({ y: y + height + pad - viewportHeight.current, animated: true });
      } else if (y - pad < visibleTop) {
        scrollRef.current?.scrollTo({ y: Math.max(0, y - pad), animated: true });
      }
    }, () => {});
  };

  useImperativeHandle(ref, () => ({ scrollToFocusedInput }));

  return (
    <View ref={cardRef} style={[styles.card, maxHeight !== null && { maxHeight }]}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={contentStyle ?? styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        onScroll={event => { scrollY.current = event.nativeEvent.contentOffset.y; }}
        onLayout={event => {
          viewportHeight.current = event.nativeEvent.layout.height;
          // the card just changed size for the keyboard, so keep the field being typed in visible
          scrollToFocusedInput();
        }}
      >
        {children}
      </ScrollView>

      <Animated.View style={[styles.footer, { opacity: footerOpacity }]}>
        {footer}
      </Animated.View>
    </View>
  );
}

/* ============================================================================
   BUTTON
============================================================================ */

// one of the buttons in the bar along the bottom of the card. they share the width evenly
export function FormButton({ label, color, onPress, disabled }: {
  label: string;
  color: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={styles.button}>
      <ShadowBox contentBackgroundColor={color} shadowBorderRadius={15}>
        <View style={styles.buttonInner}>
          <Text style={[fontStyles.body, styles.buttonText]}>{label}</Text>
        </View>
      </ShadowBox>
    </Pressable>
  );
}

/* ============================================================================
   STYLES
============================================================================ */

const styles = StyleSheet.create({
  // grows with what's inside, but stops at the bottom of the screen. after that the
  // fields scroll and the button bar stays in reach
  card: {
    flexShrink: 1,
    marginBottom: CARD_MARGIN_BOTTOM,
    overflow: 'hidden',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderRadius: 20,
  },
  content: {
    gap: 20,
    padding: 30,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: 10,
    backgroundColor: '#fff',
    borderTopWidth: 1,
  },
  button: {
    flex: 1,
  },
  buttonInner: {
    paddingVertical: 6,
  },
  buttonText: {
    textAlign: 'center',
  },
});
