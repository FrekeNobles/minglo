import { exportPrivateKey, importPrivateKey, exportPublicKey, importPublicKey } from './crypto'

const DB_NAME = 'minglo_keys'
const DB_VERSION = 1
const STORE_NAME = 'keypairs'

//DB Init 

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'userId' })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

//Save Key Pair 

/**
 * Persist a user's key pair in IndexedDB.
 * Private key is stored as JWK (JSON) — never sent to server.
 * Public key is stored as Base64 spki — mirrors what backend has.
 */
export async function saveKeyPair(
  userId: string,
  publicKey: CryptoKey,
  privateKey: CryptoKey
): Promise<void> {
  const db = await openDB()
  const privateJwk = await exportPrivateKey(privateKey)
  const publicB64 = await exportPublicKey(publicKey)

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const request = store.put({ userId, privateJwk, publicB64 })
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

// Load Key Pair 

export interface LoadedKeyPair {
  publicKey: CryptoKey
  privateKey: CryptoKey
}

/**
 * Load a user's key pair from IndexedDB.
 * Returns null if no keys found (new device / first login).
 */
export async function loadKeyPair(userId: string): Promise<LoadedKeyPair | null> {
  const db = await openDB()

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const store = tx.objectStore(STORE_NAME)
    const request = store.get(userId)

    request.onsuccess = async () => {
      const record = request.result
      if (!record) return resolve(null)

      try {
        const privateKey = await importPrivateKey(record.privateJwk)
        const publicKey = await importPublicKey(record.publicB64)
        resolve({ publicKey, privateKey })
      } catch {
        resolve(null)
      }
    }

    request.onerror = () => reject(request.error)
  })
}

// Delete Key Pair 

/**
 * Remove keys on logout — keeps IndexedDB clean.
 * NOTE: This means the user cannot decrypt old messages on a new device.
 * That's an intentional security trade-off (no key backup = no server-side risk).
 */
export async function deleteKeyPair(userId: string): Promise<void> {
  const db = await openDB()

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const request = store.delete(userId)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

// Has Key 

/**
 * Quick check — does this user already have keys on this device?
 */
export async function hasKeyPair(userId: string): Promise<boolean> {
  const result = await loadKeyPair(userId)
  return result !== null
}