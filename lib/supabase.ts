// @/lib/supabase.ts
// the one supabase client the whole app shares
import { createClient } from '@supabase/supabase-js'
import 'react-native-url-polyfill/auto'

import { sessionStorage } from '@/lib/crypto/sessionStorage'

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!

// expo's static web export runs this file outside a browser, where there's nothing to store a session in
const isExporting = typeof window === 'undefined'

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        // the session is encrypted before it's saved. see lib/crypto/sessionStorage.ts
        storage: isExporting ? undefined : sessionStorage,
        autoRefreshToken: true,
        persistSession: true,
        // react native has no url bar, so reset links are read by AuthContext instead
        detectSessionInUrl: false,
    },
})
