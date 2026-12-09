import { getPasswordRequirements } from '@/utils/passwordPolicy'
import { fontStyles } from '@/styles'
import { Text, View } from 'react-native'
import { COLORS, PAGE } from '@/colors'

interface PasswordRequirementsProps {
  password: string
}

export default function PasswordRequirements({ password }: PasswordRequirementsProps) {
  const requirements = getPasswordRequirements(password)

  return (
    <View style={{ gap: 4, marginTop: 10, marginBottom: 15 }}>
      {requirements.map(({ label, isMet }) => (
        <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={[fontStyles.bodyLightSmall, {
            color: isMet ? PAGE.auth.primary[1] : COLORS.Placeholder,
          }]}>
            {label}
          </Text>
        </View>
      ))}
    </View>
  )
}
