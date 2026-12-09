// @/utils/passwordPolicy.ts
// account password rules, shared by sign-up and password reset.
// (distinct from the journal encryption passphrase, which has its own stricter
// check in lib/crypto/journalCrypto.ts.)

const PASSWORD_RULES = [
  {
    label: 'At least 8 characters',
    error: 'Password must be at least 8 characters.',
    isMet: (password: string) => password.length >= 8,
  },
  {
    label: 'At least one letter',
    error: 'Password must include at least one letter.',
    isMet: (password: string) => /[a-zA-Z]/.test(password),
  },
  {
    label: 'At least one number',
    error: 'Password must include at least one number.',
    isMet: (password: string) => /[0-9]/.test(password),
  },
]

export function getPasswordRequirements(password: string) {
  return PASSWORD_RULES.map(({ label, isMet }) => ({
    label,
    isMet: isMet(password),
  }))
}

// returns an error message if the password is too weak, or null if it's fine
export function passwordPolicyError(password: string): string | null {
  return PASSWORD_RULES.find(({ isMet }) => !isMet(password))?.error ?? null
}
