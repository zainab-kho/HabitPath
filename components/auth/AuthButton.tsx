// @/components/auth/AuthButton.tsx
// the big button on the sign-in screens. it turns grey and stops responding while
// something is loading, so a second tap can't send the same request twice.
// it's also grey while `disabled`, e.g. until the form is filled in properly
import React from 'react';
import { Pressable, Text } from 'react-native';

import { BUTTON_COLORS, OPACITY, PAGE } from '@/colors';
import { fontStyles } from '@/styles';
import ShadowBox from '@/ui/ShadowBox';

interface AuthButtonProps {
    label: string;
    // shown instead of the label while loading, like "Signing in..."
    loadingLabel: string;
    loading: boolean;
    // greys it out without the loading label
    disabled?: boolean;
    onPress: () => void;
    color?: string;
}

export default function AuthButton({ label, loadingLabel, loading, disabled = false, onPress, color = PAGE.auth.primary[0] }: AuthButtonProps) {
    const inactive = loading || disabled;

    return (
        <ShadowBox
            contentBackgroundColor={inactive ? BUTTON_COLORS.Disabled : color}
            style={{ width: '100%', marginTop: 8, marginBottom: 20 }}
        >
            <Pressable
                onPress={onPress}
                disabled={inactive}
                style={({ pressed }) => [
                    { alignItems: 'center', paddingVertical: 8 },
                    pressed && !inactive && { opacity: OPACITY.Pressed },
                ]}
            >
                <Text style={fontStyles.body}>{loading ? loadingLabel : label}</Text>
            </Pressable>
        </ShadowBox>
    );
}
