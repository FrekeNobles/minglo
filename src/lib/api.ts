const BASE_URL = 'https://whisperbox.koyeb.app'

// ─── HTTP Helper ───────────────────────────────────────────────────────────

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
    headers.Authorization = `Bearer ${token}`
  }

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  })

  const data = await res.json()

  if (!res.ok) {
    if (Array.isArray(data?.detail)) {
      const messages = data.detail
        .map((e: { msg: string }) => e.msg)
        .join(', ')
      throw new Error(messages)
    }
    throw new Error(data?.detail || data?.message || 'Something went wrong')
  }

  return data as T
}

// ─── Auth ──────────────────────────────────────────────────────────────────

export interface RegisterPayload {
  username: string
  display_name: string
  password: string
  public_key: string
  wrapped_private_key: string
  pbkdf2_salt: string
  // wrap_iv: string          // IV used when wrapping the private key
}

export interface LoginPayload {
  username: string
  password: string
}

// Shape of the user object nested inside auth responses
export interface AuthUserData {
  id: string
  username: string
  display_name: string
  public_key: string
  wrapped_private_key: string
  pbkdf2_salt: string
  // wrap_iv: string
  created_at: string
}

// Top-level shape of login & register responses
export interface AuthResponse {
  access_token: string
  refresh_token: string
  token_type: string
  expires_in: number
  user: AuthUserData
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
    request<void>(
      '/auth/keys',
      {
        method: 'PUT',
        body: JSON.stringify({ public_key: publicKey }),
      },
      token
    ),
}

// ─── Users ─────────────────────────────────────────────────────────────────

export interface UserResponse {
  id: string
  username: string
  display_name: string
  public_key: string
}

export const usersApi = {
  search: async (username: string, token: string) => {
    console.log('SEARCHING:', `/users/search?username=${encodeURIComponent(username)}`)
    const result = await request<UserResponse[]>(
     `/users/search?q=${encodeURIComponent(username)}`,
      {},
      token
    )
    console.log('SEARCH RESULT:', result)
    return result
  },
}

// export const usersApi = {
//   search: (username: string, token: string) =>
//     request<UserResponse[]>(
//       `/users/search?username=${encodeURIComponent(username)}`,
//       {},
//       token
//     ),

//   getById: (userId: string, token: string) =>
//     request<UserResponse>(`/users/${userId}`, {}, token),
// }

// ─── Conversations ─────────────────────────────────────────────────────────

export interface ConversationResponse {
  user_id: string
  display_name: string
  username: string
  last_message_at: string | null
}

export const conversationsApi = {
  getAll: (token: string) =>
    request<ConversationResponse[]>('/conversations', {}, token),

  create: (recipientId: string, token: string) =>
    request<ConversationResponse>(
      '/conversations',
      {
        method: 'POST',
        body: JSON.stringify({ recipient_id: recipientId }),
      },
      token
    ),
}

// ─── Messages ──────────────────────────────────────────────────────────────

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
    request<MessageResponse>(
      '/messages',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token
    ),
}