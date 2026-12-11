// @/app/auth/ResetPassword.tsx
// step 2 of resetting a password: enter the emailed code, then a new password.
// also opens from a reset link (no code needed then, the link already signed them in)
// and from "change password" in settings
import { useRouter } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Alert, Keyboard, Pressable, Text } from 'react-native'
import type { TextInputInstance } from 'react-native'

import { COLORS, OPACITY, PAGE } from '@/colors'
import AuthButton from '@/components/auth/AuthButton'
import AuthField from '@/components/auth/AuthField'
import AuthScreen from '@/components/auth/AuthScreen'
import PasswordRequirements from '@/components/auth/PasswordRequirements'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { fontStyles } from '@/styles'
import { passwordPolicyError } from '@/utils/passwordPolicy'

// how long before another code can be sent, so a few taps can't hit supabase's email limit
const RESEND_COOLDOWN_SECONDS = 60
// supabase codes are 6 to 10 digits, depending on the project's settings
const CODE_PATTERN = /^\d{6,10}$/

export default function ResetPassword() {
  const router = useRouter()
  const { user, recoveryEmail, startCodeRecovery, verifyRecoveryCode, finishPasswordRecovery, cancelPasswordRecovery } = useAuth()

  // code flow: a code was emailed and has to be checked here.
  // link flow (no recoveryEmail): the link already signed them in, so there's no code
  const isCodeFlow = !!recoveryEmail

  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)

  // a code only works once. after it's been accepted, a retry (say, the new password was
  // turned down) has to skip straight to changing the password
  const [codeVerified, setCodeVerified] = useState(false)

  // the code was just sent from the previous screen, so resending starts locked
  const [resendIn, setResendIn] = useState(RESEND_COOLDOWN_SECONDS)
  useEffect(() => {
    if (resendIn <= 0) return
    const timer = setTimeout(() => setResendIn(seconds => seconds - 1), 1000)
    return () => clearTimeout(timer)
  }, [resendIn])

  const passwordRef = useRef<TextInputInstance>(null)
  const confirmRef = useRef<TextInputInstance>(null)

  const needsCode = isCodeFlow && !codeVerified

  // used to turn down a new password made from their own email name
  const email = recoveryEmail ?? user?.email ?? undefined

  // the error to show, or null if everything's filled in properly
  const validate = (): string | null => {
    if (needsCode && !CODE_PATTERN.test(code.trim())) return 'Please enter the code from your email.'
    if (!password) return 'Please enter a new password.'
    const policyError = passwordPolicyError(password, email)
    if (policyError) return policyError
    if (password !== confirmPassword) return 'Passwords do not match.'
    return null
  }

  const handleUpdatePassword = async () => {
    if (loading) return
    const problem = validate()
    if (problem) {
      Alert.alert('Error', problem)
      return
    }

    Keyboard.dismiss()
    setLoading(true)
    try {
      if (needsCode) {
        try {
          await verifyRecoveryCode(code.trim())
          setCodeVerified(true)
        } catch {
          Alert.alert('Error', "That code didn't work. Check it and try again, or send a new one. Codes expire after a while.")
          return
        }
      }

      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error

      await finishPasswordRecovery()
      Alert.alert('Password updated', 'Your password has been changed, and any other devices have been signed out.', [
        { text: 'OK', onPress: () => router.replace('/') },
      ])
    } catch (error: any) {
      Alert.alert('Error', error?.message ?? 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    if (!recoveryEmail || resendIn > 0) return
    setResendIn(RESEND_COOLDOWN_SECONDS)
    try {
      await startCodeRecovery(recoveryEmail)
      setCode('')
      Alert.alert('Code sent', `A new code is on its way to ${recoveryEmail}.`)
    } catch (error: any) {
      Alert.alert('Error', error?.message ?? 'Could not send a new code. Please try again.')
    }
  }

  const handleCancel = async () => {
    await cancelPasswordRecovery()
    router.replace('/')
  }

  return (
    <AuthScreen
      title="New Password"
      subtitle={needsCode
        ? `Enter the code we emailed to ${recoveryEmail}, then choose a new password`
        : 'Choose a new password for your account'}
      footerPrompt="Changed your mind?"
      footerLinkLabel="Cancel"
      onFooterLinkPress={handleCancel}
    >
      {needsCode && (
        <>
          <AuthField
            label="CODE"
            placeholder="12345678"
            value={code}
            // digits only, so a pasted code with spaces still works
            onChangeText={text => setCode(text.replace(/\D/g, ''))}
            keyboardType="number-pad"
            // lets ios offer the code straight from the email
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            maxLength={10}
            style={{ textAlign: 'center', letterSpacing: 6 }}
            tight
          />
          <Pressable
            onPress={handleResend}
            disabled={resendIn > 0}
            style={({ pressed }) => ({ alignSelf: 'flex-end', marginTop: 8, marginBottom: 15, opacity: pressed ? OPACITY.Pressed : 1 })}
          >
            <Text style={[fontStyles.caption, { color: resendIn > 0 ? COLORS.Placeholder : PAGE.auth.primary[1] }]}>
              {resendIn > 0 ? `Send a new code in ${resendIn}s` : 'Send a new code'}
            </Text>
          </Pressable>
        </>
      )}

      <AuthField
        ref={passwordRef}
        label="NEW PASSWORD"
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        onSubmitEditing={() => confirmRef.current?.focus()}
        submitBehavior="submit"
        tight
      />
      <PasswordRequirements password={password} email={email} />

      <AuthField
        ref={confirmRef}
        label="CONFIRM PASSWORD"
        placeholder="Re-enter your password"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="done"
        onSubmitEditing={handleUpdatePassword}
      />

      <AuthButton label="Update Password" loadingLabel="Updating..." loading={loading} onPress={handleUpdatePassword} />
    </AuthScreen>
  )
}
