// @/components/auth/PasswordRequirements.tsx
// the live checklist under a new password: each rule turns green once it's met.
// pass their email if you have it: then a password made from their email name 
// keeps "Not a common password" grey
import React from 'react';
import { Text, View } from 'react-native';

import { COLORS, PAGE } from '@/colors';
import { fontStyles } from '@/styles';
import { getPasswordRequirements } from '@/utils/passwordPolicy';

export default function PasswordRequirements({ password, email }: { password: string; email?: string }) {
    return (
        <View style={{ gap: 4, marginTop: 10, marginBottom: 15 }}>
            {getPasswordRequirements(password, email).map(({ label, isMet }) => (
                <Text
                    key={label}
                    style={[fontStyles.bodyLightSmall, { color: isMet ? PAGE.auth.primary[1] : COLORS.Placeholder }]}
                >
                    {label}
                </Text>
            ))}
        </View>
    );
}
