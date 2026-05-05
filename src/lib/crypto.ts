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
    true,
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
  return crypto.subtle.importKey('spki', buffer, RSA_ALGORITHM, true, ['encrypt'])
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
  return crypto.subtle.importKey('jwk', jwk, RSA_ALGORITHM, true, ['decrypt'])
}

// ─── Message Encryption ────────────────────────────────────────────────────

/**
 * Matches the field names the WhisperBox API expects when sending messages.
 * ciphertext    → AES-GCM encrypted message body (Base64)
 * encrypted_key → one-time AES key encrypted with recipient RSA public key (Base64)
 * iv            → AES-GCM initialization vector (Base64)
 */
export interface EncryptedPayload {
  ciphertext: string
  encrypted_key: string
  iv: string
}

/**
 * Encrypt a plaintext message for a recipient.
 *
 * Flow:
 * 1. Generate a one-time AES-GCM symmetric key
 * 2. Encrypt the message with AES-GCM → ciphertext
 * 3. Encrypt the AES key with recipient's RSA public key → encrypted_key
 * 4. Return { ciphertext, encrypted_key, iv } — all Base64, safe to store on backend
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
    encrypted_key: arrayBufferToBase64(encryptedKey),
    iv: arrayBufferToBase64(iv.buffer),
  }
}

// ─── Message Decryption ────────────────────────────────────────────────────

/**
 * Decrypt a message using our own private key.
 *
 * Flow:
 * 1. Decrypt encrypted_key with our RSA private key → raw AES key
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
    base64ToArrayBuffer(payload.encrypted_key)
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
  // Normalize: replace URL-safe chars and strip whitespace
  const normalized = base64
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .replace(/\s/g, '')

  // Pad to multiple of 4 if needed
  const padded = normalized.padEnd(
    normalized.length + ((4 - (normalized.length % 4)) % 4),
    '='
  )

  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes.buffer
}

// ─── Password-Based Key Wrapping ───────────────────────────────────────────

/**
 * Derive an AES-GCM wrapping key from a password using PBKDF2.
 * Used to encrypt the private key before sending to backend.
 */
export async function deriveWrappingKey(
  password: string,
  salt: Uint8Array
): Promise<CryptoKey> {
  const encoded = new TextEncoder().encode(password)

  const baseKey = await crypto.subtle.importKey(
    'raw',
    encoded,
    'PBKDF2',
    false,
    ['deriveKey']
  )

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: 310_000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['wrapKey', 'unwrapKey']
  )
}

/**
 * Derive a deterministic IV from the salt.
 * This means we never need to store the IV separately —
 * it can always be re-derived from pbkdf2_salt on login.
 */
async function deriveIvFromSalt(salt: Uint8Array): Promise<Uint8Array> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    salt,
    'PBKDF2',
    false,
    ['deriveBits']
  )
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: new TextEncoder().encode('minglo-iv-derivation'),
      iterations: 1000,
      hash: 'SHA-256',
    },
    keyMaterial,
    96 // 12 bytes = 96 bits for AES-GCM IV
  )
  return new Uint8Array(bits)
}

/**
 * Wrap (encrypt) the private key with a password-derived AES-GCM key.
 * IV is derived deterministically from salt — no need to store it separately.
 * Returns { wrappedKey, salt } — both Base64, safe to send to backend.
 */
export async function wrapPrivateKey(
  privateKey: CryptoKey,
  password: string
): Promise<{ wrappedKey: string; salt: string; wrapIv: string }> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = await deriveIvFromSalt(salt)
  const wrappingKey = await deriveWrappingKey(password, salt)

  const wrappedKey = await crypto.subtle.wrapKey(
    'pkcs8',
    privateKey,
    wrappingKey,
    { name: 'AES-GCM', iv }
  )

  const saltB64 = arrayBufferToBase64(salt.buffer)

  return {
    wrappedKey: arrayBufferToBase64(wrappedKey),
    salt: saltB64,
    wrapIv: saltB64, // same value — backend ignores it but our type expects it
  }
}

/**
 * Unwrap (decrypt) the private key using the user's password.
 * IV is re-derived from salt — no wrap_iv needed from backend.
 */
export async function unwrapPrivateKey(
  wrappedKeyB64: string,
  password: string,
  saltB64: string,
  _wrapIvB64?: string  // kept for signature compatibility, not used
): Promise<CryptoKey> {
  const salt = new Uint8Array(base64ToArrayBuffer(saltB64))
  const iv = await deriveIvFromSalt(salt)
  const wrappingKey = await deriveWrappingKey(password, salt)

  return crypto.subtle.unwrapKey(
    'pkcs8',
    base64ToArrayBuffer(wrappedKeyB64),
    wrappingKey,
    { name: 'AES-GCM', iv },
    RSA_ALGORITHM,
    true,
    ['decrypt']
  )
}