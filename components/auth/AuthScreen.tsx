// @/components/auth/AuthScreen.tsx
// the shared layout for every sign-in screen: the gradient, the white card with a title
// and subtitle, and the "already have an account? sign in" style link at the bottom.
// each screen only fills in its own fields and button
import React from 'react';
import {
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    Text,
    TouchableWithoutFeedback,
    View,
} from 'react-native';

import { OPACITY, PAGE, withOpacity } from '@/colors';
import { fontStyles } from '@/styles';
import { AppLinearGradient } from '@/ui/AppLinearGradient';

// the subtitle and footer prompt sit a little behind the title
const SECONDARY_TEXT = withOpacity('#000000', OPACITY.Secondary);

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
    return (
        <AppLinearGradient variant="auth.background">
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                keyboardVerticalOffset={Platform.OS === 'ios' ? -150 : 0}
            >
                {/* tapping anywhere outside a field closes the keyboard */}
                <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                    <ScrollView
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
            </KeyboardAvoidingView>
        </AppLinearGradient>
    );
}
