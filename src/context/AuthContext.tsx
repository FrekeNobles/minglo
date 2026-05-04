import {
  createContext,
  useContext,
  useState,
  useCallback,
 type  ReactNode,
} from 'react'
import { authApi, type AuthResponse } from '../lib/api'
import {type  AuthUser } from '../types'
import { useCrypto } from './CryptoContext'

interface AuthContextValue {
  authUser: AuthUser | null
  login: (username: string, password: string) => Promise<void>
  register: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
  isLoading: boolean
  error: string | null
  clearError: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authUser, setAuthUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { initKeys, clearKeys } = useCrypto()

  const handleAuthResponse = useCallback(
    async (response: AuthResponse) => {
      // 1. Init or load keys for this user
      //    Returns the public key as Base64
      const publicKeyB64 = await initKeys(response.id)

      // 2. If the server returned a different public key (new device),
      //    update it on the backend
      if (response.public_key !== publicKeyB64) {
        await authApi.updatePublicKey(publicKeyB64, response.token)
      }

      // 3. Store auth user in state (token lives in memory only — not localStorage)
      const user: AuthUser = {
        id: response.id,
        username: response.username,
        token: response.token,
        publicKey: publicKeyB64,
      }

      setAuthUser(user)
    },
    [initKeys]
  )

  const login = useCallback(
    async (username: string, password: string) => {
      setIsLoading(true)
      setError(null)
      try {
        const response = await authApi.login({ username, password })
        await handleAuthResponse(response)
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Login failed')
        throw err
      } finally {
        setIsLoading(false)
      }
    },
    [handleAuthResponse]
  )

  const register = useCallback(
    async (username: string, password: string) => {
      setIsLoading(true)
      setError(null)
      try {
        // Generate keys first so we can register with public key
        const { generateKeyPair, exportPublicKey } = await import('../lib/crypto')
        const { saveKeyPair } = await import('../lib/keyStore')

        const keyPair = await generateKeyPair()
        const publicKeyB64 = await exportPublicKey(keyPair.publicKey)

        // Register with public key included
        const response = await authApi.register({
          username,
          password,
          public_key: publicKeyB64,
        })

        // Save keys to IndexedDB under the new user id
        await saveKeyPair(response.id, keyPair.publicKey, keyPair.privateKey)

        // Now init from IndexedDB (loads what we just saved)
        await initKeys(response.id)

        const user: AuthUser = {
          id: response.id,
          username: response.username,
          token: response.token,
          publicKey: publicKeyB64,
        }

        setAuthUser(user)
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Registration failed')
        throw err
      } finally {
        setIsLoading(false)
      }
    },
    [initKeys]
  )

  const logout = useCallback(async () => {
    if (authUser) {
      await clearKeys(authUser.id)
    }
    setAuthUser(null)
  }, [authUser, clearKeys])

  const clearError = useCallback(() => setError(null), [])

  return (
    <AuthContext.Provider
      value={{ authUser, login, register, logout, isLoading, error, clearError }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}