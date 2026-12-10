// @/components/auth/AuthField.tsx
// a labelled text box for the sign-in screens. takes every normal TextInput prop
// (value, autoComplete, secureTextEntry...), so each screen sets what it needs
import React, { forwardRef } from 'react';
import { Text, TextInput, TextInputProps, View } from 'react-native';
import type { TextInputInstance } from 'react-native';

import { COLORS, PAGE } from '@/colors';
import { fontStyles, uiStyles } from '@/styles';

interface AuthFieldProps extends TextInputProps {
    label: string;
    // drops the gap under the box, for when something sits right below it (like the password checklist)
    tight?: boolean;
}

const AuthField = forwardRef<TextInputInstance, AuthFieldProps>(
    ({ label, tight = false, style, ...inputProps }, ref) => (
        <View style={{ gap: 10, marginBottom: tight ? 0 : 15 }}>
            <Text style={fontStyles.label}>{label}</Text>
            <TextInput
                ref={ref}
                style={[uiStyles.inputField, { borderColor: PAGE.auth.primary[1] }, style]}
                placeholderTextColor={COLORS.Placeholder}
                {...inputProps}
            />
        </View>
    )
);

AuthField.displayName = 'AuthField';
export default AuthField;
