// @/app/reset-password.tsx
// where reset links from the email land (habitpath://reset-password#...).
// AuthContext reads the link and signs them in for the reset; this just shows the same
// reset screen as the code flow
import ResetPasswordScreen from './auth/ResetPassword'

export default function ResetPasswordRoute() {
  return <ResetPasswordScreen />
}
