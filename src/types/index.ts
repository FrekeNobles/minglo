export interface User {
  id: string;
  username: string;
  publicKey: string; // RSA public key (stored on backend)
  createdAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  recipientId: string;
  ciphertext: string;       // Encrypted message content (what backend stores)
  encrypted_key: string     // AES key encrypted with recipient's RSA public key
  iv: string;               // Initialization vector for AES-GCM
  timestamp: string;
  status: 'sending' | 'sent' | 'delivered' | 'failed';
  // decryptedContent is NEVER stored — only lives in memory after decryption
  decryptedContent?: string;
}

export interface Conversation {
  id: string;
  participants: User[];
  lastMessage?: Message;
  lastActivity: string;
  unreadCount: number;
}

export interface AuthUser {
  id: string;
  username: string;
  token: string;
  publicKey: string;
}


export interface KeyPair {
  publicKey: CryptoKey;
  privateKey: CryptoKey;
}

// What gets stored in IndexedDB (private key never leaves client)
export interface StoredKeyPair {
  userId: string;
  publicKey: CryptoKey;
  privateKey: CryptoKey;
}

export type AppView = 'auth' | 'chat';
