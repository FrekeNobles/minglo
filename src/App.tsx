import { useAuth } from './context/AuthContext'
import AuthPage from './pages/AuthPage'
import ChatPage from './pages/ChatPage'

export default function App() {
  const { authUser, logout } = useAuth()

  if (!authUser) {
    return <AuthPage onLogin={() => {}} />
  }

  return <ChatPage authUser={authUser} onLogout={logout} />
}