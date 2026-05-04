import { useState } from 'react'
import AuthPage from './pages/AuthPage'
import ChatPage from './pages/ChatPage'
import {type AuthUser, type AppView } from './types'

export default function App() {
  const [view, setView] = useState<AppView>('auth')
  const [authUser, setAuthUser] = useState<AuthUser | null>(null)

  const handleLogin = (user: AuthUser) => {
    setAuthUser(user)
    setView('chat')
  }

  const handleLogout = () => {
    setAuthUser(null)
    setView('auth')
  }

  if (view === 'auth') {
    return <AuthPage onLogin={handleLogin} />
  }

  return <ChatPage authUser={authUser!} onLogout={handleLogout} />
}