// @/contexts/AuthContext.tsx
// who's signed in, and everything that signs people in, out, or resets their password.
// every screen reads the current user from here with useAuth()
import AsyncStorage from '@react-native-async-storage/async-storage'
import type { User } from '@supabase/supabase-js'
import * as Linking from 'expo-linking'
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Alert } from 'react-native'

import { COUNTDOWN_WIDGET_KEY } from '@/lib/countdown/widgetSync'
import { lockThisDevice } from '@/lib/crypto/journalVault'
import { markInstall } from '@/lib/crypto/keyStore'
import { MEAL_PLAN_WIDGET_KEY } from '@/lib/mealPlan/mealPlanWidgetSync'
import { clearAllReminders } from '@/lib/notifications'
import { supabase } from '@/lib/supabase'
import { clearWidgetData } from '@/lib/widgetStorage'
import { CURRENT_CACHE_VERSION, STORAGE_KEYS, USER_CACHE_KEYS } from '@/storage/keys'
import { setWeekStartDay } from '@/utils/dateUtils'

/* ============================================================================
   TYPES
============================================================================ */

interface AuthContextType {
  user: User | null
  // true until the saved session has been checked on launch
  loading: boolean
  // true while someone is resetting their password. the root layout keeps them on the reset screen
  isPasswordRecovery: boolean
  // the email a reset code was sent to. the reset screen shows a code field when this is set
  recoveryEmail: string | null
  startCodeRecovery: (email: string) => Promise<void>
  // the code from the email checks out: this signs them in so the password can be changed
  verifyRecoveryCode: (code: string) => Promise<void>
  // the password was changed: signs out every other device and leaves reset mode
  finishPasswordRecovery: () => Promise<void>
  // gave up on the reset: leaves reset mode, and signs out if the reset was what signed them in
  cancelPasswordRecovery: () => Promise<void>
  // resolves with whether the account still needs its email confirmed before signing in
  signUp: (email: string, password: string) => Promise<{ needsEmailConfirmation: boolean }>
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

/* ============================================================================
   HELPERS
============================================================================ */

// wipes data saved by old versions of the app, once per CURRENT_CACHE_VERSION.
// bump that number in storage/keys.ts to force another wipe
async function runCacheMigration() {
  const stored = await AsyncStorage.getItem(STORAGE_KEYS.CACHE_VERSION)
  if (stored === CURRENT_CACHE_VERSION) return

  await AsyncStorage.multiRemove([
    ...USER_CACHE_KEYS,
    STORAGE_KEYS.ONBOARDING_COMPLETE,
    // keys from before the @ naming
    'resetTime', 'habits', 'habitProgress', 'todayProgress', 'journal_entries',
  ])
  await AsyncStorage.setItem(STORAGE_KEYS.CACHE_VERSION, CURRENT_CACHE_VERSION)
}

// reset links put their tokens after # and errors after ?. this reads both
function paramsFromUrl(url: string): Record<string, string> {
  const out: Record<string, string> = {}
  const hashIndex = url.indexOf('#')
  const queryIndex = url.indexOf('?')
  const collect = (segment?: string) => {
    if (!segment) return
    for (const pair of segment.split('&')) {
      if (!pair) continue
      const [k, v] = pair.split('=')
      // '+' means a space in the query part (supabase writes error messages that way)
      if (k) out[decodeURIComponent(k)] = decodeURIComponent((v ?? '').replace(/\+/g, ' '))
    }
  }
  if (queryIndex >= 0) collect(url.slice(queryIndex + 1, hashIndex >= 0 ? hashIndex : undefined))
  if (hashIndex >= 0) collect(url.slice(hashIndex + 1))
  return out
}

// the screen a link opens, like "reset-password" in habitpath://reset-password#...
function routeOfUrl(url: string): string {
  const afterScheme = url.includes('://') ? url.split('://')[1] : url
  return afterScheme.split(/[?#]/)[0].replace(/^\/+|\/+$/g, '')
}

// which account a sign-in token belongs to, read from the token itself (no network)
function accountIdOfToken(accessToken: string): string | null {
  try {
    const payload = accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, '='))).sub ?? null
  } catch {
    return null
  }
}

/* ============================================================================
   PROVIDER
============================================================================ */

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false)
  const [recoveryEmail, setRecoveryEmail] = useState<string | null>(null)

  // the signed-in user, readable inside callbacks without making them change every render
  const userRef = useRef<User | null>(null)
  userRef.current = user
  // whether they were already signed in before the reset started (the "change password"
  // button in settings). if not, the reset is what signed them in, so cancelling signs them out
  const recoveryStartedSignedIn = useRef(false)

  // supabase hands over a fresh user object every hour when it refreshes the session.
  // only swap it in when something actually changed, so the whole app doesn't re-render for nothing
  const applyUser = useCallback((next: User | null) => {
    setUser(prev =>
      prev?.id === next?.id && prev?.updated_at === next?.updated_at && prev?.email === next?.email ? prev : next
    )
  }, [])

  /* ─── session ────────────────────────────────────────────────────────────── */

  useEffect(() => {
    // markInstall has to look at storage before the migration writes to it
    markInstall()
      .catch(err => console.error('[auth] install check failed:', err))
      .then(runCacheMigration)
      .catch(err => console.error('[auth] cache migration failed:', err))
      .then(() => supabase.auth.getSession())
      .then(({ data: { session } }) => applyUser(session?.user ?? null))
      .finally(() => setLoading(false))

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      applyUser(session?.user ?? null)
      if (event === 'PASSWORD_RECOVERY') setIsPasswordRecovery(true)
    })
    return () => subscription.unsubscribe()
  }, [applyUser])

  // the week-start day drives every week calculation, so it loads as soon as someone signs in,
  // not only when settings is opened. keyed on the id, so hourly session refreshes don't refetch it
  const userId = user?.id
  useEffect(() => {
    if (!userId) return
    supabase
      .from('user_settings')
      .select('week_start_day')
      .eq('user_id', userId)
      .maybeSingle()
      .then(async ({ data }) => {
        if (!data?.week_start_day) return
        setWeekStartDay(data.week_start_day)
        await AsyncStorage.setItem(STORAGE_KEYS.USER_DAY_OF_WEEK_CHOICE, data.week_start_day)
      })
  }, [userId])

  /* ─── reset links ────────────────────────────────────────────────────────── */

  // reset emails can link straight into the app (habitpath://reset-password#access_token=...).
  // supabase can't read links on react native, so the tokens are read here
  useEffect(() => {
    // safari's "open in habitpath?" prompt often makes people tap the email link twice, so the
    // app can get a working link and then an "expired" error for the same reset. ignore the error then
    let recovered = false

    const handleUrl = async (url: string | null) => {
      if (!url || routeOfUrl(url) !== 'reset-password') return
      const params = paramsFromUrl(url)

      if (params.type === 'recovery' && params.access_token && params.refresh_token) {
        // a link for some other account can't swap out whoever is signed in. without this,
        // a shared link could quietly sign someone into a stranger's account. the session is read
        // straight from storage, since a link that opens the app can arrive before it has loaded
        const { data: { session: current } } = await supabase.auth.getSession()
        const signedInId = current?.user?.id
        if (signedInId && accountIdOfToken(params.access_token) !== signedInId) {
          Alert.alert('Reset link problem', 'This reset link is for a different account. Sign out first, then open it again.')
          return
        }

        const { error } = await supabase.auth.setSession({
          access_token: params.access_token,
          refresh_token: params.refresh_token,
        })
        if (error) {
          Alert.alert('Reset link problem', 'This password reset link is invalid or has expired. Please request a new one.')
          return
        }
        recovered = true
        recoveryStartedSignedIn.current = !!signedInId
        setRecoveryEmail(null)
        setIsPasswordRecovery(true)
        return
      }

      // an expired or already-used link comes back with an error instead of tokens
      if (!recovered && (params.error_description || params.error)) {
        Alert.alert('Reset link problem', 'This link is invalid or has expired. Please request a new one.')
      }
    }

    // the link can open the app from scratch, or arrive while it's already running
    Linking.getInitialURL().then(handleUrl)
    const sub = Linking.addEventListener('url', ({ url }) => handleUrl(url))
    return () => sub.remove()
  }, [])

  /* ─── password reset ─────────────────────────────────────────────────────── */

  const startCodeRecovery = useCallback(async (email: string) => {
    // supabase answers the same way whether or not the email has an account,
    // so this can't be used to find out who has signed up
    const { error } = await supabase.auth.resetPasswordForEmail(email)
    if (error) throw error
    recoveryStartedSignedIn.current = !!userRef.current
    setRecoveryEmail(email)
    setIsPasswordRecovery(true)
  }, [])

  const verifyRecoveryCode = useCallback(async (code: string) => {
    if (!recoveryEmail) throw new Error('No reset in progress.')
    const { error } = await supabase.auth.verifyOtp({ email: recoveryEmail, token: code, type: 'recovery' })
    if (error) throw error
  }, [recoveryEmail])

  const leaveRecovery = useCallback(() => {
    setIsPasswordRecovery(false)
    setRecoveryEmail(null)
    recoveryStartedSignedIn.current = false
  }, [])

  const finishPasswordRecovery = useCallback(async () => {
    // anyone else still signed in to this account (an old phone, or whoever made the reset
    // necessary) gets signed out. this device stays signed in
    const { error } = await supabase.auth.signOut({ scope: 'others' })
    if (error) console.error('[auth] could not sign out other devices:', error.message)
    leaveRecovery()
  }, [leaveRecovery])

  const cancelPasswordRecovery = useCallback(async () => {
    // a reset that signed them in shouldn't leave them signed in without a new password
    if (!recoveryStartedSignedIn.current && userRef.current) {
      await supabase.auth.signOut({ scope: 'local' })
    }
    leaveRecovery()
  }, [leaveRecovery])

  /* ─── sign up / in / out ─────────────────────────────────────────────────── */

  const signUp = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) throw error
    // with email confirmation on, there's no session until they tap the link in the email.
    // otherwise they're signed in straight away, and onAuthStateChange takes it from there
    return { needsEmailConfirmation: !data.session }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
  }, [])

  const signOut = useCallback(async () => {
    const signedOutUserId = userRef.current?.id

    // clear what this phone knows about them first, so nothing is left behind even if the
    // network call below fails: cached data, reminders, and what the widgets show
    await AsyncStorage.multiRemove(USER_CACHE_KEYS)
    await clearAllReminders().catch(err => console.error('[auth] could not clear reminders:', err))
    clearWidgetData([COUNTDOWN_WIDGET_KEY, MEAL_PLAN_WIDGET_KEY])

    // lock the encrypted journal, so signing back in asks for the passphrase again
    if (signedOutUserId) {
      await lockThisDevice(signedOutUserId).catch(err => console.error('[auth] could not lock the journal:', err))
    }

    // signs out this phone only. other devices stay signed in
    const { error } = await supabase.auth.signOut({ scope: 'local' })
    if (error) throw error
  }, [])

  const value = useMemo<AuthContextType>(() => ({
    user,
    loading,
    isPasswordRecovery,
    recoveryEmail,
    startCodeRecovery,
    verifyRecoveryCode,
    finishPasswordRecovery,
    cancelPasswordRecovery,
    signUp,
    signIn,
    signOut,
  }), [
    user, loading, isPasswordRecovery, recoveryEmail, startCodeRecovery, verifyRecoveryCode,
    finishPasswordRecovery, cancelPasswordRecovery, signUp, signIn, signOut,
  ])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}
