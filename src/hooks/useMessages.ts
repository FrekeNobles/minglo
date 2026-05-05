import { useState, useCallback } from 'react'
import { messagesApi, type SendMessagePayload } from '../lib/api'
import { type Message, type AuthUser } from '../types'
import { type EncryptedPayload } from '../lib/crypto'

function mapMessage(m: {
  id: string
  conversation_id: string
  sender_id: string
  recipient_id: string
  ciphertext: string
  encrypted_key: string
  iv: string
  timestamp: string
}): Message {
  return {
    id: m.id,
    conversationId: m.conversation_id,
    senderId: m.sender_id,
    recipientId: m.recipient_id,
    ciphertext: m.ciphertext,
    encrypted_key: m.encrypted_key,
    iv: m.iv,
    timestamp: m.timestamp,
    status: 'delivered',
  }
}

export function useMessages(authUser: AuthUser) {
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(false)

  const fetchMessages = useCallback(
    async (
      conversationId: string,
      decrypt: (payload: EncryptedPayload) => Promise<string>
    ) => {
      setLoading(true)
      try {
        const data = await messagesApi.getByConversation(
          conversationId,
          authUser.token
        )
        // Decrypt each message — failures are handled gracefully
        const decrypted = await Promise.all(
          data.map(async m => {
            const msg = mapMessage(m)
            try {
              msg.decryptedContent = await decrypt({
                ciphertext: m.ciphertext,
                encrypted_key: m.encrypted_key,
                iv: m.iv,
              })
            } catch {
              msg.status = 'failed'
            }
            return msg
          })
        )
        setMessages(decrypted)
      } finally {
        setLoading(false)
      }
    },
    [authUser.token]
  )

  const sendMessage = useCallback(
    async (
      payload: SendMessagePayload,
      optimistic: Message
    ) => {
      // Add optimistic message immediately
      setMessages(prev => [...prev, optimistic])
      try {
        const data = await messagesApi.send(payload, authUser.token)
        // Replace optimistic with real message
        setMessages(prev =>
          prev.map(m =>
            m.id === optimistic.id
              ? { ...mapMessage(data), decryptedContent: optimistic.decryptedContent, status: 'delivered' }
              : m
          )
        )
      } catch {
        // Mark optimistic message as failed
        setMessages(prev =>
          prev.map(m =>
            m.id === optimistic.id ? { ...m, status: 'failed' } : m
          )
        )
      }
    },
    [authUser.token]
  )

  const clearMessages = useCallback(() => setMessages([]), [])

  return { messages, loading, fetchMessages, sendMessage, clearMessages }
}