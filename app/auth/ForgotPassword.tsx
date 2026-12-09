// @/app/auth/ForgotPassword.tsx
import { BUTTON_COLORS, COLORS, PAGE } from '@/colors'
import { useAuth } from '@/contexts/AuthContext'
import { isValidEmail } from '@/utils/emailValidation'
import { fontStyles, uiStyles } from '@/styles'
import { AppLinearGradient } from '@/ui/AppLinearGradient'
import ShadowBox from '@/ui/ShadowBox'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View
} from 'react-native'

export default function ForgotPassword() {
  const router = useRouter()
  const { startCodeRecovery } = useAuth()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)

  const handleReset = async () => {
    const normalizedEmail = email.trim()
    if (!normalizedEmail) {
      Alert.alert('Error', 'Please enter your email address')
      return
    }
    if (!isValidEmail(normalizedEmail)) {
      Alert.alert('Error', 'Please enter a valid email address')
      return
    }

    setLoading(true)
    try {
      // sends the code and flips into recovery mode — the root layout
      // routes to the ResetPassword screen, which collects the code + new password
      await startCodeRecovery(normalizedEmail)
    } catch (error: any) {
      Alert.alert('Error', error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppLinearGradient variant="auth.background">
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? -150 : 0}
      >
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
              borderColor: '#000',
              borderRadius: 20,
              padding: 30,
            }}>
              <View style={{ marginBottom: 25, alignItems: 'center' }}>
                <Text style={[fontStyles.h1, { marginBottom: 8 }]}>
                  Reset Password
                </Text>
                <Text style={[fontStyles.body, {
                  color: 'rgba(0,0,0,0.6)',
                }]}>
                  Enter your email and we'll send you a code
                </Text>
              </View>

              <View style={{ gap: 10 }}>
                <Text style={fontStyles.label}>EMAIL</Text>
                <TextInput
                  style={[uiStyles.inputField, {
                    borderColor: PAGE.auth.primary[1],
                    marginBottom: 15,
                  }]}
                  placeholder="you@example.com"
                  placeholderTextColor={COLORS.Placeholder}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  returnKeyType="done"
                  onSubmitEditing={handleReset}
                />
              </View>

              <ShadowBox
                contentBackgroundColor={loading ? BUTTON_COLORS.Disabled : PAGE.auth.primary[0]}
                style={{ width: '100%', marginTop: 8, marginBottom: 20 }}
              >
                <Pressable
                  onPress={handleReset}
                  disabled={loading}
                  style={({ pressed }) => [
                    { alignItems: 'center', paddingVertical: 8 },
                    pressed && !loading && { opacity: 0.8 },
                  ]}
                >
                  <Text style={fontStyles.body}>
                    {loading ? 'Sending...' : 'Send Code'}
                  </Text>
                </Pressable>
              </ShadowBox>

              <View style={{
                paddingTop: 20,
                borderTopWidth: 1,
                borderTopColor: 'rgba(0,0,0,0.1)',
              }}>
                <Text style={[fontStyles.bodyLight, {
                  color: 'rgba(0,0,0,0.6)',
                  textAlign: 'center',
                }]}>
                  Remembered your password?
                </Text>
                <Pressable
                  onPress={() => router.back()}
                  style={({ pressed }) => ({
                    paddingVertical: 8,
                    opacity: pressed ? 0.6 : 1,
                  })}
                >
                  <Text style={[fontStyles.body, {
                    color: PAGE.auth.primary[1],
                    textAlign: 'center',
                  }]}>
                    Sign In
                  </Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </AppLinearGradient>
  )
}
