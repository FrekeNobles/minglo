import { type AuthUser } from '../types'

interface Props {
  onLogin: (user: AuthUser) => void
}

export default function AuthPage({ onLogin }: Props) {
  return (
    <div className="flex items-center justify-center h-full bg-bg-primary">
      <p className="text-text-secondary">Auth coming soon...</p>
    </div>
  )
}