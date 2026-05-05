import { useState, useCallback } from 'react'
import { conversationsApi, type ConversationResponse } from '../lib/api'
import { type Conversation, type AuthUser } from '../types'

function mapConversation(c: ConversationResponse): Conversation {
  return {
    id: c.id,
    participants: c.participants.map(p => ({
      id: p.id,
      username: p.username,
      publicKey: p.public_key,
      createdAt: '',
    })),
    lastMessage: c.last_message
      ? {
          id: c.last_message.id,
          conversationId: c.last_message.conversation_id,
          senderId: c.last_message.sender_id,
          recipientId: c.last_message.recipient_id,
          ciphertext: c.last_message.ciphertext,
          encrypted_key: c.last_message.encrypted_key,
          iv: c.last_message.iv,
          timestamp: c.last_message.timestamp,
          status: 'delivered',
        }
      : undefined,
    lastActivity: c.last_activity,
    unreadCount: c.unread_count,
  }
}

export function useConversations(authUser: AuthUser) {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchConversations = useCallback(async () => {
    setLoading(true)
    try {
      const data = await conversationsApi.getAll(authUser.token)
      setConversations(data.map(mapConversation))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load conversations')
    } finally {
      setLoading(false)
    }
  }, [authUser.token])

  const createConversation = useCallback(
    async (recipientId: string): Promise<Conversation> => {
      const data = await conversationsApi.create(recipientId, authUser.token)
      const conv = mapConversation(data)
      setConversations(prev => {
        const exists = prev.find(c => c.id === conv.id)
        if (exists) return prev
        return [conv, ...prev]
      })
      return conv
    },
    [authUser.token]
  )

  return { conversations, loading, error, fetchConversations, createConversation }
}