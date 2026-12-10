// @/utils/passwordPolicy.ts
// account password rules, shared by sign-up and password reset.
// (distinct from the journal encryption passphrase, which has its own stricter
// check in lib/crypto/journalCrypto.ts.)
//
// these only run in the app, so someone calling supabase directly could skip them.
// that's okay here: the only account they could weaken is their own. the length
// minimum is also set in the supabase dashboard, which can't be skipped
import { COMMON_PASSWORD_WORDS, COMMON_WHOLE_PASSWORDS } from './commonPasswords'

/* ============================================================================
   COMMON PASSWORD CHECK
============================================================================ */

// letters people swap in to look clever: p@ssw0rd -> password
const LOOKALIKES: Record<string, string> = {
  '@': 'a', '4': 'a', '3': 'e', '1': 'i', '!': 'i', '0': 'o', '$': 's', '5': 's', '7': 't',
}

// rows people run their finger along, and the alphabet
const RUNS = ['abcdefghijklmnopqrstuvwxyz', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm', '01234567890']

// true for things like "password1", "P@ssw0rd!", "Summer2024", "aaaaaaa1",
// "abcdefg1" or their own email name with numbers on the end
function isCommonPassword(password: string, email?: string): boolean {
  const lower = password.toLowerCase()
  if (COMMON_WHOLE_PASSWORDS.has(lower)) return true

  // take the numbers and symbols off both ends: "!!password123" -> "password"
  const core = lower.replace(/^[^a-z]+/, '').replace(/[^a-z]+$/, '')
  if (core.length < 3) return true

  const plain = [...core].map(char => LOOKALIKES[char] ?? char).join('')
  if (COMMON_PASSWORD_WORDS.has(core) || COMMON_PASSWORD_WORDS.has(plain)) return true

  // the same letter over and over, or a straight run like "abcdefg" / "qwertyu"
  if (new Set(plain).size === 1) return true
  if (RUNS.some(run => run.includes(plain))) return true

  // anything with "password" in it, like "mypassword1"
  if (plain.includes('password')) return true

  // their own email name, or any piece of it: zainab.kho@... -> "zainabkho", "zainab", "kho"
  const local = email?.split('@')[0]?.toLowerCase() ?? ''
  const emailNames = [local.replace(/[^a-z]/g, ''), ...local.split(/[^a-z]+/)]
  if (emailNames.some(name => name.length >= 3 && (plain === name || core === name))) return true

  return false
}

/* ============================================================================
   RULES
============================================================================ */

type Rule = {
  label: string
  error: string
  isMet: (password: string, email?: string) => boolean
}

const PASSWORD_RULES: Rule[] = [
  {
    label: 'At least 8 characters',
    error: 'Password must be at least 8 characters.',
    isMet: password => password.length >= 8,
  },
  {
    label: 'At least one letter',
    error: 'Password must include at least one letter.',
    isMet: password => /[a-zA-Z]/.test(password),
  },
  {
    label: 'At least one number',
    error: 'Password must include at least one number.',
    isMet: password => /[0-9]/.test(password),
  },
  {
    label: 'Not a common password',
    error: 'That password is too easy to guess. Try something less common.',
    isMet: (password, email) => password.length > 0 && !isCommonPassword(password, email),
  },
]

/* ============================================================================
   EXPORTS
============================================================================ */

// email is optional, it just lets us turn down passwords made from their own email name
export function getPasswordRequirements(password: string, email?: string) {
  return PASSWORD_RULES.map(({ label, isMet }) => ({
    label,
    isMet: isMet(password, email),
  }))
}

// returns an error message if the password is too weak, or null if it's fine
export function passwordPolicyError(password: string, email?: string): string | null {
  return PASSWORD_RULES.find(({ isMet }) => !isMet(password, email))?.error ?? null
}
