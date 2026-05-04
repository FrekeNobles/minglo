const BASE_URL = 'https://whisperbox.koyeb.app'

//HTTP Helper

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
  token?: string
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  })

  const data = await res.json()

  if (!res.ok) {
    throw new Error(data?.detail || data?.message || 'Something went wrong')
  }

  return data as T
}

// Auth 

export interface RegisterPayload {
  username: string
  password: string
  public_key: string
}

export interface LoginPayload {
  username: string
  password: string
}

export interface AuthResponse {
  id: string
  username: string
  token: string
  public_key: string
}

export const authApi = {
  register: (payload: RegisterPayload) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: LoginPayload) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updatePublicKey: (publicKey: string, token: string) =>
    request<void>('/auth/keys', {
      method: 'PUT',
      body: JSON.stringify({ public_key: publicKey }),
    }, token),
}

// Users 

export interface UserResponse {
  id: string
  username: string
  public_key: string
}

export const usersApi = {
  search: (username: string, token: string) =>
    request<UserResponse[]>(`/users/search?username=${encodeURIComponent(username)}`, {}, token),

  getById: (userId: string, token: string) =>
    request<UserResponse>(`/users/${userId}`, {}, token),
}

//  Conversations 

export interface ConversationResponse {
  id: string
  participants: UserResponse[]
  last_message?: MessageResponse
  last_activity: string
  unread_count: number
}

export const conversationsApi = {
  getAll: (token: string) =>
    request<ConversationResponse[]>('/conversations', {}, token),

  create: (recipientId: string, token: string) =>
    request<ConversationResponse>('/conversations', {
      method: 'POST',
      body: JSON.stringify({ recipient_id: recipientId }),
    }, token),
}

// Messages 

export interface MessageResponse {
  id: string
  conversation_id: string
  sender_id: string
  recipient_id: string
  ciphertext: string
  encrypted_key: string
  iv: string
  timestamp: string
}

export interface SendMessagePayload {
  conversation_id: string
  recipient_id: string
  ciphertext: string
  encrypted_key: string
  iv: string
}

export const messagesApi = {
  getByConversation: (conversationId: string, token: string) =>
    request<MessageResponse[]>(`/messages/${conversationId}`, {}, token),

  send: (payload: SendMessagePayload, token: string) =>
    request<MessageResponse>('/messages', {
      method: 'POST',
      body: JSON.stringify(payload),
    }, token),
}