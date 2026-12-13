// @/app/(tabs)/more/settings/EditPin.tsx
// asks for their account password before letting them pick a new journal pin, so someone
// holding an unlocked phone can't change it. the pin itself is just a privacy screen
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { BUTTON_COLORS, COLORS } from '@/colors';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { fontStyles, uiStyles } from '@/styles';
import { AppLinearGradient } from '@/ui/AppLinearGradient';
import PageContainer from '@/ui/PageContainer';
import PageHeader from '@/ui/PageHeader';
import ShadowBox from '@/ui/ShadowBox';

/* ============================================================================
   HELPERS
============================================================================ */

// turns a failed sign-in into something worth showing them
function errorMessageFor(error: { status?: number; code?: string }): string {
    if (error.status === 429 || error.code === 'over_request_rate_limit') {
        return 'Too many tries. Wait a bit and try again.';
    }
    if (error.code === 'invalid_credentials' || error.status === 400) return 'That password is incorrect.';
    return 'Could not check your password. Try again.';
}

/* ============================================================================
   PAGE
============================================================================ */

export default function EditPinPage() {
    const router = useRouter();
    const { user } = useAuth();

    const [password, setPassword] = useState('');
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [checking, setChecking] = useState(false);

    const canSubmit = !checking && !!password;

    // checks the password through a normal sign-in, so supabase's limit on wrong guesses
    // applies. signing in again as the same person just refreshes the session, nothing else
    // changes. if it fails, the current session is left alone
    const handleVerify = async () => {
        if (!canSubmit) return;
        if (!user?.email) {
            setErrorMsg('Session expired. Please sign in again.');
            return;
        }

        setChecking(true);
        setErrorMsg(null);
        const { error } = await supabase.auth.signInWithPassword({ email: user.email, password });
        setChecking(false);

        if (error) {
            setErrorMsg(errorMessageFor(error));
            setPassword('');
            return;
        }

        router.replace('/more/settings/ResetPin');
    };

    return (
        <AppLinearGradient variant="settings.background">
            <PageContainer showBottomNav={false}>
                <PageHeader title="Edit Pin" showBackButton />

                <View style={{ paddingHorizontal: 30, gap: 20, justifyContent: 'center', alignSelf: 'center' }}>
                    <Text style={[fontStyles.h3, { textAlign: 'center' }]}>
                        Enter your password to reset your pin
                    </Text>

                    <View style={{ gap: 20 }}>
                        <TextInput
                            style={uiStyles.inputField}
                            placeholder="Password"
                            placeholderTextColor={COLORS.Placeholder}
                            value={password}
                            onChangeText={setPassword}
                            autoCapitalize="none"
                            autoCorrect={false}
                            secureTextEntry
                            textContentType="password"
                            autoComplete="current-password"
                            returnKeyType="done"
                            onSubmitEditing={handleVerify}
                            autoFocus
                        />

                        <ShadowBox
                            contentBackgroundColor={checking ? BUTTON_COLORS.Disabled : BUTTON_COLORS.Quiet}
                            contentBorderRadius={20}
                            shadowBorderRadius={20}
                        >
                            <Pressable
                                onPress={handleVerify}
                                disabled={!canSubmit}
                                style={{ paddingVertical: 6, paddingHorizontal: 15, alignItems: 'center', opacity: canSubmit ? 1 : 0.6 }}
                            >
                                <Text style={fontStyles.body}>{checking ? 'Checking...' : 'Continue'}</Text>
                            </Pressable>
                        </ShadowBox>

                        {!!errorMsg && (
                            <Text style={[fontStyles.body, { color: BUTTON_COLORS.Delete, textAlign: 'center' }]}>
                                {errorMsg}
                            </Text>
                        )}
                    </View>
                </View>
            </PageContainer>
        </AppLinearGradient>
    );
}
