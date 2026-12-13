// @/components/auth/AuthScreen.tsx
// the shared layout for every sign-in screen: the gradient, the white card with a title
// and subtitle, and the "already have an account? sign in" style link at the bottom.
// each screen only fills in its own fields and button
import React, { useEffect, useRef, useState } from 'react';
import {
    Keyboard,
    Platform,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    TouchableWithoutFeedback,
    View,
} from 'react-native';
import type { ScrollViewInstance, ViewInstance } from 'react-native';

import { OPACITY, PAGE, withOpacity } from '@/colors';
import { fontStyles } from '@/styles';
import { AppLinearGradient } from '@/ui/AppLinearGradient';

// the subtitle and footer prompt sit a little behind the title
const SECONDARY_TEXT = withOpacity('#000000', OPACITY.Secondary);
// room kept between the field being typed in and the top of the keyboard
const FIELD_GAP = 24;

interface AuthScreenProps {
    title: string;
    subtitle: string;
    // the line above the bottom link, like "Don't have an account?"
    footerPrompt: string;
    footerLinkLabel: string;
    onFooterLinkPress: () => void;
    children: React.ReactNode;
}

export default function AuthScreen({
    title,
    subtitle,
    footerPrompt,
    footerLinkLabel,
    onFooterLinkPress,
    children,
}: AuthScreenProps) {
    const scrollRef = useRef<ScrollViewInstance>(null);
    const viewportHeight = useRef(0);
    const scrollY = useRef(0);
    // the space the keyboard takes at the bottom. the page shrinks above it in one step,
    // so it never slides or bounces into place
    const [keyboardHeight, setKeyboardHeight] = useState(0);
    const keyboardHeightRef = useRef(0);

    // keeps the field being typed in clear of the keyboard
    const scrollToFocusedInput = () => {
        const input = TextInput.State.currentlyFocusedInput();
        // getInnerViewRef exists at runtime but is missing from the ScrollView types
        const inner = (scrollRef.current as unknown as { getInnerViewRef?: () => ViewInstance | null })?.getInnerViewRef?.();
        if (!input || !inner) return;
        input.measureLayout(inner, (_x, y, _width, height) => {
            const visibleBottom = scrollY.current + viewportHeight.current;
            if (y + height + FIELD_GAP > visibleBottom) {
                scrollRef.current?.scrollTo({ y: y + height + FIELD_GAP - viewportHeight.current, animated: false });
            } else if (y - FIELD_GAP < scrollY.current) {
                scrollRef.current?.scrollTo({ y: Math.max(0, y - FIELD_GAP), animated: false });
            }
        }, () => {});
    };

    useEffect(() => {
        if (Platform.OS !== 'ios') return;

        const resize = (height: number) => {
            // ios repeats the show event when you tap from one field to another. if the
            // keyboard is the same size, nothing moves; just keep the new field in view
            if (height === keyboardHeightRef.current) {
                scrollToFocusedInput();
                return;
            }
            keyboardHeightRef.current = height;
            setKeyboardHeight(height);
        };

        const showSub = Keyboard.addListener('keyboardWillShow', event => resize(event.endCoordinates.height));
        const hideSub = Keyboard.addListener('keyboardWillHide', () => resize(0));
        return () => {
            showSub.remove();
            hideSub.remove();
        };
    }, []);

    return (
        <AppLinearGradient variant="auth.background">
            <View style={{ flex: 1, paddingBottom: keyboardHeight }}>
                {/* tapping anywhere outside a field closes the keyboard */}
                <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                    <ScrollView
                        ref={scrollRef}
                        scrollEventThrottle={16}
                        onScroll={event => { scrollY.current = event.nativeEvent.contentOffset.y; }}
                        onLayout={event => {
                            viewportHeight.current = event.nativeEvent.layout.height;
                            // the page just changed size for the keyboard
                            scrollToFocusedInput();
                        }}
                        // no rubber-band bounce at the top and bottom
                        bounces={false}
                        contentContainerStyle={{
                            flexGrow: 1,
                            justifyContent: 'center',
                            paddingHorizontal: 20,
                            paddingVertical: 40,
                        }}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                    >
                        <View style={{
                            backgroundColor: '#fff',
                            borderWidth: 1,
                            borderRadius: 20,
                            padding: 30,
                        }}>
                            <View style={{ marginBottom: 25, alignItems: 'center', gap: 8 }}>
                                <Text style={fontStyles.h1}>{title}</Text>
                                <Text style={[fontStyles.body, { color: SECONDARY_TEXT, textAlign: 'center' }]}>
                                    {subtitle}
                                </Text>
                            </View>

                            {children}

                            <View style={{
                                paddingTop: 20,
                                borderTopWidth: 1,
                                borderTopColor: 'rgba(0,0,0,0.1)',
                            }}>
                                <Text style={[fontStyles.bodyLight, { color: SECONDARY_TEXT, textAlign: 'center' }]}>
                                    {footerPrompt}
                                </Text>
                                <Pressable
                                    onPress={onFooterLinkPress}
                                    style={({ pressed }) => ({ paddingVertical: 8, opacity: pressed ? OPACITY.Pressed : 1 })}
                                >
                                    <Text style={[fontStyles.body, { color: PAGE.auth.primary[1], textAlign: 'center' }]}>
                                        {footerLinkLabel}
                                    </Text>
                                </Pressable>
                            </View>
                        </View>
                    </ScrollView>
                </TouchableWithoutFeedback>
            </View>
        </AppLinearGradient>
    );
}
