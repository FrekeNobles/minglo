import {
  createContext,
  useContext,
  useState,
  useCallback,
 type  ReactNode,
} from 'react'
import {
  generateKeyPair,
  exportPublicKey,
  encryptMessage,
  decryptMessage,
  importPublicKey,
  type EncryptedPayload,
} from '../lib/crypto'
import {
  saveKeyPair,
  loadKeyPair,
  deleteKeyPair,
} from '../lib/keyStore'

interface CryptoContextValue {
  privateKey: CryptoKey | null
  publicKeyB64: string | null
  // Called after login — loads or generates keys
  initKeys: (userId: string) => Promise<string>
  // Encrypt a message for a recipient (pass their public key as Base64)
  encrypt: (plaintext: string, recipientPublicKeyB64: string) => Promise<EncryptedPayload>
  // Decrypt a received message using our private key
  decrypt: (payload: EncryptedPayload) => Promise<string>
  // Called on logout
  clearKeys: (userId: string) => Promise<void>
  ready: boolean
}

const CryptoContext = createContext<CryptoContextValue | null>(null)

export function CryptoProvider({ children }: { children: ReactNode }) {
  const [privateKey, setPrivateKey] = useState<CryptoKey | null>(null)
  const [publicKeyB64, setPublicKeyB64] = useState<string | null>(null)
  const [ready, setReady] = useState(false)

  /**
   * Called right after login.
   * If keys exist in IndexedDB → load them.
   * If not → generate new pair, save to IndexedDB.
   * Returns the public key as Base64 (to register/update on backend).
   */
  const initKeys = useCallback(async (userId: string): Promise<string> => {
    setReady(false)

    // Try loading existing keys first
    const existing = await loadKeyPair(userId)

    if (existing) {
      const pubB64 = await exportPublicKey(existing.publicKey)
      setPrivateKey(existing.privateKey)
      setPublicKeyB64(pubB64)
      setReady(true)
      return pubB64
    }

    // Generate fresh key pair for new user / new device
    const keyPair = await generateKeyPair()
    const pubB64 = await exportPublicKey(keyPair.publicKey)

    await saveKeyPair(userId, keyPair.publicKey, keyPair.privateKey)

    setPrivateKey(keyPair.privateKey)
    setPublicKeyB64(pubB64)
    setReady(true)

    return pubB64
  }, [])

  const encrypt = useCallback(
    async (plaintext: string, recipientPublicKeyB64: string): Promise<EncryptedPayload> => {
      const recipientKey = await importPublicKey(recipientPublicKeyB64)
      return encryptMessage(plaintext, recipientKey)
    },
    []
  )

  const decrypt = useCallback(
    async (payload: EncryptedPayload): Promise<string> => {
      if (!privateKey) throw new Error('Private key not loaded')
      return decryptMessage(payload, privateKey)
    },
    [privateKey]
  )

  const clearKeys = useCallback(async (userId: string) => {
    await deleteKeyPair(userId)
    setPrivateKey(null)
    setPublicKeyB64(null)
    setReady(false)
  }, [])

  return (
    <CryptoContext.Provider
      value={{ privateKey, publicKeyB64, initKeys, encrypt, decrypt, clearKeys, ready }}
    >
      {children}
    </CryptoContext.Provider>
  )
}

export function useCrypto(): CryptoContextValue {
  const ctx = useContext(CryptoContext)
  if (!ctx) throw new Error('useCrypto must be used inside CryptoProvider')
  return ctx
}