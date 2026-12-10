// @/app/auth/ForgotPassword.tsx
// step 1 of resetting a password: ask for the email and send a code to it.
// step 2 (entering the code and a new password) is ResetPassword.tsx
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Alert, Keyboard } from 'react-native'

import AuthButton from '@/components/auth/AuthButton'
import AuthField from '@/components/auth/AuthField'
import AuthScreen from '@/components/auth/AuthScreen'
import { useAuth } from '@/contexts/AuthContext'
import { isValidEmail } from '@/utils/emailValidation'

export default function ForgotPassword() {
  const router = useRouter()
  const { startCodeRecovery } = useAuth()

  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSendCode = async () => {
    if (loading) return
    const normalizedEmail = email.trim()
    if (!normalizedEmail) {
      Alert.alert('Error', 'Please enter your email address.')
      return
    }
    if (!isValidEmail(normalizedEmail)) {
      Alert.alert('Error', 'Please enter a valid email address.')
      return
    }

    Keyboard.dismiss()
    setLoading(true)
    try {
      // sends the code and switches into reset mode, which the root layout
      // answers by moving to the reset screen
      await startCodeRecovery(normalizedEmail)
    } catch (error: any) {
      Alert.alert('Error', error?.message ?? 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthScreen
      title="Reset Password"
      subtitle="Enter your email and we'll send you a code"
      footerPrompt="Remembered your password?"
      footerLinkLabel="Sign In"
      onFooterLinkPress={() => router.back()}
    >
      <AuthField
        label="EMAIL"
        placeholder="you@example.com"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        autoComplete="email"
        textContentType="username"
        returnKeyType="send"
        onSubmitEditing={handleSendCode}
      />

      <AuthButton label="Send Code" loadingLabel="Sending..." loading={loading} onPress={handleSendCode} />
    </AuthScreen>
  )
}
