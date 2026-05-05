import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from 'react'
import { authApi } from '../lib/api'
import { type AuthUser } from '../types'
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

  // ─── Login ────────────────────────────────────────────────────────────────
  const login = useCallback(
    async (username: string, password: string) => {
      setIsLoading(true)
      setError(null)

      try {
        const response = await authApi.login({ username, password })
        console.log('FULL LOGIN RESPONSE:', JSON.stringify(response, null, 2))
        const { user } = response

        const { loadKeyPair, saveKeyPair } = await import('../lib/keyStore')
        const { importPublicKey, unwrapPrivateKey } = await import('../lib/crypto')

        // Check if keys already exist on this device
        let existing = await loadKeyPair(user.id)

        if (!existing) {
          // New device — unwrap private key from backend using password
          const privateKey = await unwrapPrivateKey(
            user.wrapped_private_key,
            password,
            user.pbkdf2_salt,
            // user.wrap_iv,
          )
          const publicKey = await importPublicKey(user.public_key)
          await saveKeyPair(user.id, publicKey, privateKey)
          existing = { publicKey, privateKey }
        }

        // Load keys into context
        const publicKeyB64 = await initKeys(user.id)

        const authUser: AuthUser = {
          id: user.id,
          username: user.username,
          token: response.access_token,
          publicKey: publicKeyB64,
        }

        setAuthUser(authUser)
      } catch (err: unknown) {
        console.error('LOGIN ERROR:', err)
        setError(err instanceof Error ? err.message : 'Login failed')
        throw err
      } finally {
        setIsLoading(false)
      }
    },
    [initKeys]
  )

  // ─── Register ─────────────────────────────────────────────────────────────
  const register = useCallback(
    async (username: string, password: string) => {
      setIsLoading(true)
      setError(null)

      try {
        const { generateKeyPair, exportPublicKey, wrapPrivateKey } =
          await import('../lib/crypto')
        const { saveKeyPair } = await import('../lib/keyStore')

        // 1. Generate RSA key pair in browser
        const keyPair = await generateKeyPair()
        const publicKeyB64 = await exportPublicKey(keyPair.publicKey)

        // 2. Wrap private key with password — { wrappedKey, salt, wrapIv }
        const { wrappedKey, salt } = await wrapPrivateKey(
          keyPair.privateKey,
          password
        )

        // 3. Register — send public key + wrapped private key + salt + iv
        const response = await authApi.register({
          username,
          display_name: username,
          password,
          public_key: publicKeyB64,
          wrapped_private_key: wrappedKey,
          pbkdf2_salt: salt,
          // wrap_iv: wrapIv,          // ← was missing before
        })

        // 4. Save raw keys to IndexedDB under the new user id
        await saveKeyPair(response.user.id, keyPair.publicKey, keyPair.privateKey)

        // 5. Load keys into crypto context
        const publicKeyFromStore = await initKeys(response.user.id)

        const authUser: AuthUser = {
          id: response.user.id,
          username: response.user.username,
          token: response.access_token,
          publicKey: publicKeyFromStore,
        }

        setAuthUser(authUser)
      } catch (err: unknown) {
        console.error('REGISTER ERROR:', err)
        setError(err instanceof Error ? err.message : 'Registration failed')
        throw err
      } finally {
        setIsLoading(false)
      }
    },
    [initKeys]                      // ← was missing before
  )

  // ─── Logout ───────────────────────────────────────────────────────────────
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