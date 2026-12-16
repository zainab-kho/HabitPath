// @/app/auth/LoginScreen.tsx
// sign in and create account, on one screen. the link at the bottom switches between them
import { useRouter } from 'expo-router'
import { useRef, useState } from 'react'
import { Alert, Keyboard, Pressable, Text } from 'react-native'
import type { TextInputInstance } from 'react-native'

import { OPACITY, PAGE } from '@/colors'
import AuthButton from '@/components/auth/AuthButton'
import AuthField from '@/components/auth/AuthField'
import AuthScreen from '@/components/auth/AuthScreen'
import PasswordRequirements from '@/components/auth/PasswordRequirements'
import { useAuth } from '@/contexts/AuthContext'
import { fontStyles } from '@/styles'
import { isValidEmail } from '@/utils/emailValidation'
import { passwordPolicyError } from '@/utils/passwordPolicy'

export default function LoginScreen() {
  const router = useRouter()
  const { signIn, signUp } = useAuth()

  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)

  // pressing "next" on the keyboard moves to the next box
  const passwordRef = useRef<TextInputInstance>(null)
  const confirmRef = useRef<TextInputInstance>(null)

  // the error to show, or null if everything's filled in properly
  const validate = (normalizedEmail: string): string | null => {
    if (!normalizedEmail || !password) return 'Please fill in all fields.'
    if (!isValidEmail(normalizedEmail)) return 'Please enter a valid email address.'
    if (isSignUp) {
      const policyError = passwordPolicyError(password, normalizedEmail)
      if (policyError) return policyError
      if (password !== confirmPassword) return 'Passwords do not match.'
    }
    return null
  }

  // create account stays grey until every field is filled in and passes the checks
  const canCreateAccount = validate(email.trim()) === null

  const handleSubmit = async () => {
    if (loading) return
    const normalizedEmail = email.trim()
    const problem = validate(normalizedEmail)
    if (problem) {
      Alert.alert('Error', problem)
      return
    }

    Keyboard.dismiss()
    setLoading(true)
    try {
      if (isSignUp) {
        const { needsEmailConfirmation } = await signUp(normalizedEmail, password)
        // without email confirmation they're signed in now, and the app moves on by itself
        if (needsEmailConfirmation) {
          Alert.alert(
            'Check your email',
            `We sent a confirmation link to ${normalizedEmail}. Tap it, then come back and sign in.`,
            [{ text: 'OK', onPress: () => switchMode(false) }]
          )
        }
      } else {
        // once signed in, the root layout moves them to the habits page
        await signIn(normalizedEmail, password)
      }
    } catch (error: any) {
      Alert.alert('Error', error?.message ?? 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // passwords are cleared when switching, so one never ends up in the wrong form
  const switchMode = (toSignUp: boolean) => {
    setIsSignUp(toSignUp)
    setPassword('')
    setConfirmPassword('')
  }

  return (
    <AuthScreen
      title={isSignUp ? 'Create Account' : 'Welcome Back'}
      subtitle={isSignUp ? 'Start your habit tracking journey' : 'Continue building great habits'}
      footerPrompt={isSignUp ? 'Already have an account?' : "Don't have an account?"}
      footerLinkLabel={isSignUp ? 'Sign In' : 'Sign Up'}
      onFooterLinkPress={() => switchMode(!isSignUp)}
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
        textContentType={isSignUp ? 'emailAddress' : 'username'}
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        submitBehavior="submit"
      />

      <AuthField
        ref={passwordRef}
        label="PASSWORD"
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        // lets ios fill in a saved password, or suggest a strong one when signing up
        autoComplete={isSignUp ? 'new-password' : 'current-password'}
        textContentType={isSignUp ? 'newPassword' : 'password'}
        returnKeyType={isSignUp ? 'next' : 'done'}
        onSubmitEditing={isSignUp ? () => confirmRef.current?.focus() : handleSubmit}
        submitBehavior={isSignUp ? 'submit' : 'blurAndSubmit'}
        tight
      />

      {isSignUp ? (
        <>
          <PasswordRequirements password={password} email={email.trim()} />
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
            onSubmitEditing={handleSubmit}
          />
        </>
      ) : (
        <Pressable
          onPress={() => router.push('/auth/ForgotPassword')}
          style={({ pressed }) => ({ alignSelf: 'flex-end', marginTop: 8, marginBottom: 10, opacity: pressed ? OPACITY.Pressed : 1 })}
        >
          <Text style={[fontStyles.caption, { color: PAGE.auth.primary[1] }]}>Forgot Password?</Text>
        </Pressable>
      )}

      <AuthButton
        label={isSignUp ? 'Create Account' : 'Sign In'}
        loadingLabel={isSignUp ? 'Creating account...' : 'Signing in...'}
        loading={loading}
        disabled={isSignUp && !canCreateAccount}
        onPress={handleSubmit}
        color={isSignUp ? PAGE.auth.primary[1] : PAGE.auth.primary[0]}
      />
    </AuthScreen>
  )
}
