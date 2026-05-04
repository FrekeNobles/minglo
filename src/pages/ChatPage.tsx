import {type  AuthUser } from '../types'

interface Props {
  authUser: AuthUser
  onLogout: () => void
}

export default function ChatPage({ authUser, onLogout }: Props) {
  return (
    <div className="flex h-full bg-bg-primary">
      <p className="text-text-secondary m-auto">Chat shell coming soon...</p>
    </div>
  )
}