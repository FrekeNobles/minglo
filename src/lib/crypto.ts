const RSA_ALGORITHM = {
  name: 'RSA-OAEP',
  modulusLength: 2048,
  publicExponent: new Uint8Array([1, 0, 1]),
  hash: 'SHA-256',
}

const AES_ALGORITHM = {
  name: 'AES-GCM',
  length: 256,
}

// ─── Key Generation ────────────────────────────────────────────────────────

/**
 * Generate a new RSA-OAEP key pair for the user.
 * Public key → sent to backend.
 * Private key → stays in IndexedDB, never leaves the client.
 */
export async function generateKeyPair(): Promise<CryptoKeyPair> {
  return crypto.subtle.generateKey(
    RSA_ALGORITHM,
    true, // extractable — needed to export public key for backend
    ['encrypt', 'decrypt']
  )
}

// ─── Key Export / Import ───────────────────────────────────────────────────

/**
 * Export public key to Base64 string → safe to send to backend
 */
export async function exportPublicKey(key: CryptoKey): Promise<string> {
  const exported = await crypto.subtle.exportKey('spki', key)
  return arrayBufferToBase64(exported)
}

/**
 * Import a Base64 public key from backend → used to encrypt messages for recipient
 */
export async function importPublicKey(base64: string): Promise<CryptoKey> {
  const buffer = base64ToArrayBuffer(base64)
  return crypto.subtle.importKey(
    'spki',
    buffer,
    RSA_ALGORITHM,
    true,
    ['encrypt']
  )
}

/**
 * Export private key to JWK → stored in IndexedDB (never sent anywhere)
 */
export async function exportPrivateKey(key: CryptoKey): Promise<JsonWebKey> {
  return crypto.subtle.exportKey('jwk', key)
}

/**
 * Import private key from JWK (loaded from IndexedDB on app start)
 */
export async function importPrivateKey(jwk: JsonWebKey): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'jwk',
    jwk,
    RSA_ALGORITHM,
    true,
    ['decrypt']
  )
}

// ─── Message Encryption ────────────────────────────────────────────────────

export interface EncryptedPayload {
  ciphertext: string   // AES-GCM encrypted message (Base64)
  encryptedKey: string // AES key encrypted with recipient's RSA public key (Base64)
  iv: string           // AES-GCM IV (Base64)
}

/**
 * Encrypt a plaintext message for a recipient.
 *
 * Flow:
 * 1. Generate a one-time AES-GCM symmetric key
 * 2. Encrypt the message with AES-GCM → ciphertext
 * 3. Encrypt the AES key with recipient's RSA public key → encryptedKey
 * 4. Return { ciphertext, encryptedKey, iv } → all Base64, safe to store on backend
 */
export async function encryptMessage(
  plaintext: string,
  recipientPublicKey: CryptoKey
): Promise<EncryptedPayload> {
  // 1. Generate a one-time AES-GCM key
  const aesKey = await crypto.subtle.generateKey(AES_ALGORITHM, true, [
    'encrypt',
    'decrypt',
  ])

  // 2. Generate random IV (12 bytes recommended for AES-GCM)
  const iv = crypto.getRandomValues(new Uint8Array(12))

  // 3. Encrypt message with AES-GCM
  const encoded = new TextEncoder().encode(plaintext)
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    encoded
  )

  // 4. Export raw AES key then encrypt it with recipient's RSA public key
  const rawAesKey = await crypto.subtle.exportKey('raw', aesKey)
  const encryptedKey = await crypto.subtle.encrypt(
    { name: 'RSA-OAEP' },
    recipientPublicKey,
    rawAesKey
  )

  return {
    ciphertext: arrayBufferToBase64(ciphertext),
    encryptedKey: arrayBufferToBase64(encryptedKey),
    iv: arrayBufferToBase64(iv.buffer), 
  }
}

// ─── Message Decryption ────────────────────────────────────────────────────

/**
 * Decrypt a message using our own private key.
 *
 * Flow:
 * 1. Decrypt the encryptedKey with our RSA private key → raw AES key
 * 2. Import the raw AES key
 * 3. Decrypt ciphertext with AES-GCM → plaintext
 */
export async function decryptMessage(
  payload: EncryptedPayload,
  privateKey: CryptoKey
): Promise<string> {
  // 1. Decrypt the AES key using our RSA private key
  const rawAesKey = await crypto.subtle.decrypt(
    { name: 'RSA-OAEP' },
    privateKey,
    base64ToArrayBuffer(payload.encryptedKey)
  )

  // 2. Import the raw AES key
  const aesKey = await crypto.subtle.importKey(
    'raw',
    rawAesKey,
    AES_ALGORITHM,
    false,
    ['decrypt']
  )

  // 3. Decrypt ciphertext
  const iv = base64ToArrayBuffer(payload.iv)
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    base64ToArrayBuffer(payload.ciphertext)
  )

  return new TextDecoder().decode(plaintext)
}

// ─── Helpers ───────────────────────────────────────────────────────────────

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  bytes.forEach(b => (binary += String.fromCharCode(b)))
  return btoa(binary)
}

export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes.buffer
}