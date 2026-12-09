// @/app/auth/ResetPassword.tsx
import { BUTTON_COLORS, COLORS, PAGE } from '@/colors'
import { useAuth } from '@/contexts/AuthContext'
import { passwordPolicyError } from '@/utils/passwordPolicy'
import { supabase } from '@/lib/supabase'
import { fontStyles, uiStyles } from '@/styles'
import { AppLinearGradient } from '@/ui/AppLinearGradient'
import PasswordRequirements from '@/components/auth/PasswordRequirements'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import ShadowBox from '@/ui/ShadowBox'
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

export default function ResetPassword() {
  const router = useRouter()
  const { recoveryEmail, clearPasswordRecovery } = useAuth()
  // code flow: we emailed a code; verify it here before setting the password.
  // deep-link flow (no recoveryEmail): the recovery session already exists.
  const isCodeFlow = !!recoveryEmail
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const isCodeValid = !isCodeFlow || /^\d{6,10}$/.test(code.trim())
  const isPasswordValid = password.length > 0 && !passwordPolicyError(password)
  const canUpdatePassword =
    !loading && isCodeValid && isPasswordValid && password === confirmPassword

  const handleUpdatePassword = async () => {
    if (isCodeFlow && !isCodeValid) {
      Alert.alert('Error', 'Please enter the code from your email')
      return
    }
    if (!password) {
      Alert.alert('Error', 'Please enter a new password')
      return
    }
    const policyError = passwordPolicyError(password)
    if (policyError) {
      Alert.alert('Error', policyError)
      return
    }
    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match')
      return
    }

    setLoading(true)
    try {
      if (isCodeFlow) {
        const { error: otpError } = await supabase.auth.verifyOtp({
          email: recoveryEmail!,
          token: code.trim(),
          type: 'recovery',
        })
        if (otpError) {
          Alert.alert('Error', 'That code didn’t work. Check it and try again — codes expire after a while.')
          return
        }
      }
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
      clearPasswordRecovery()
      Alert.alert('Success', 'Your password has been updated.', [
        { text: 'OK', onPress: () => router.replace('/') },
      ])
    } catch (error: any) {
      Alert.alert('Error', error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    clearPasswordRecovery()
    router.replace('/')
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
                  New Password
                </Text>
                <Text style={[fontStyles.body, {
                  color: 'rgba(0,0,0,0.6)',
                }]}>
                  {isCodeFlow
                    ? `Enter the code we emailed to ${recoveryEmail}, then choose a new password`
                    : 'Choose a new password for your account'}
                </Text>
              </View>

              {isCodeFlow && (
                <View style={{ gap: 10 }}>
                  <Text style={fontStyles.label}>CODE</Text>
                  <TextInput
                    style={[uiStyles.inputField, {
                      borderColor: PAGE.auth.primary[1],
                      marginBottom: 15,
                      textAlign: 'center',
                      letterSpacing: 6,
                    }]}
                    placeholder="00000000"
                    placeholderTextColor={COLORS.Placeholder}
                    value={code}
                    onChangeText={setCode}
                    keyboardType="number-pad"
                    maxLength={10}
                    returnKeyType="next"
                  />
                </View>
              )}

              <View style={{ gap: 10 }}>
                <Text style={fontStyles.label}>NEW PASSWORD</Text>
                <TextInput
                  style={[uiStyles.inputField, {
                    borderColor: PAGE.auth.primary[1],
                    marginBottom: 0,
                  }]}
                  placeholder="8+ characters, a letter & a number"
                  placeholderTextColor={COLORS.Placeholder}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  returnKeyType="next"
                />
              </View>
              <PasswordRequirements password={password} />

              <View style={{ gap: 10 }}>
                <Text style={fontStyles.label}>CONFIRM PASSWORD</Text>
                <TextInput
                  style={[uiStyles.inputField, {
                    borderColor: PAGE.auth.primary[1],
                    marginBottom: 15,
                  }]}
                  placeholder="Re-enter your password"
                  placeholderTextColor={COLORS.Placeholder}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry
                  returnKeyType="done"
                  onSubmitEditing={handleUpdatePassword}
                />
              </View>

              <ShadowBox
                contentBackgroundColor={canUpdatePassword ? PAGE.auth.primary[0] : BUTTON_COLORS.Disabled}
                style={{ width: '100%', marginTop: 8, marginBottom: 20 }}
              >
                <Pressable
                  onPress={handleUpdatePassword}
                  disabled={!canUpdatePassword}
                  style={({ pressed }) => [
                    { alignItems: 'center', paddingVertical: 8 },
                    pressed && canUpdatePassword && { opacity: 0.8 },
                  ]}
                >
                  <Text style={fontStyles.body}>
                    {loading ? 'Updating...' : 'Update Password'}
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
                  onPress={handleCancel}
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
