import { useState, useEffect, useCallback } from 'react'
import {type AuthUser } from '../types'
import { useCrypto } from '../context/CryptoContext'
import { useConversations } from '../hooks/useConversations'
import { useMessages } from '../hooks/useMessages'
import Sidebar from '../components/layout/Sidebar'
import ChatArea from '../components/layout/ChatArea'
import NewChatModal from '../components/chat/NewChatModal'
import { ShieldCheck } from 'lucide-react'
import { type UserResponse } from '../lib/api'

interface Props {
  authUser: AuthUser
  onLogout: () => void
}

export default function ChatPage({ authUser, onLogout }: Props) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const [showNewChat, setShowNewChat] = useState(false)
  const [encrypting, setEncrypting] = useState(false)

  const { encrypt, decrypt, ready } = useCrypto()
  const {
    conversations,
    fetchConversations,
    createConversation,
  } = useConversations(authUser)

  const { messages, fetchMessages, sendMessage, clearMessages } =
    useMessages(authUser)

  // Load conversations on mount
  useEffect(() => {
    if (ready) fetchConversations()
  }, [ready, fetchConversations])

  // Load messages when active conversation changes
  useEffect(() => {
    if (!activeId) return
    clearMessages()
    fetchMessages(activeId, decrypt)
  }, [activeId]) // eslint-disable-line

  const handleSelectConversation = useCallback((id: string) => {
    setActiveId(id)
  }, [])

  const handleNewChat = useCallback(
    async (user: UserResponse) => {
      console.log('SELECTED USER:', user)
      setShowNewChat(false)
      try {
        const conv = await createConversation(user.id)
        console.log('CREATED CONV:', conv)
        setActiveId(conv.id)
      } catch {
        console.error('Failed to create conversation')
      }
    },
    [createConversation]
  )

  const handleSend = useCallback(
    async (text: string) => {
      if (!activeId) return

      const activeConv = conversations.find(c => c.id === activeId)
      if (!activeConv) return

      const recipient = activeConv.participants.find(p => p.id !== authUser.id)
      if (!recipient) return

      setEncrypting(true)
      try {
        // Encrypt the message with recipient's public key
        const payload = await encrypt(text, recipient.publicKey)

        // Optimistic message — shown immediately in UI
        const optimistic = {
          id: `optimistic-${Date.now()}`,
          conversationId: activeId,
          senderId: authUser.id,
          recipientId: recipient.id,
          ciphertext: payload.ciphertext,
          encrypted_key: payload.encrypted_key,
          iv: payload.iv,
          timestamp: new Date().toISOString(),
          status: 'sending' as const,
          decryptedContent: text, // we know plaintext — show immediately
        }

        await sendMessage(
          {
            conversation_id: activeId,
            recipient_id: recipient.id,
            ciphertext: payload.ciphertext,
            encrypted_key: payload.encrypted_key,
            iv: payload.iv,
          },
          optimistic
        )

        // Refresh conversation list to update last message
        fetchConversations()
      } catch (err) {
        console.error('Send failed:', err)
      } finally {
        setEncrypting(false)
      }
    },
    [activeId, conversations, authUser, encrypt, sendMessage, fetchConversations]
  )

  const activeConversation = conversations.find(c => c.id === activeId) ?? null
  const recipient = activeConversation?.participants.find(
    p => p.id !== authUser.id
  ) ?? null

  return (
    <div className="flex h-full bg-bg-primary">
      <Sidebar
        authUser={authUser}
        conversations={conversations}
        activeId={activeId}
        onSelect={handleSelectConversation}
        onNewChat={() => setShowNewChat(true)}
        onLogout={onLogout}
      />

      {activeConversation && recipient ? (
        <ChatArea
          conversation={activeConversation}
          messages={messages}
          authUser={authUser}
          recipient={recipient}
          onSend={handleSend}
          encrypting={encrypting}
        />
      ) : (
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-bg-secondary border border-border 
                            flex items-center justify-center mx-auto">
              <ShieldCheck size={28} className="text-accent" />
            </div>
            <p className="text-text-secondary text-sm font-semibold">
              Select a conversation to start messaging
            </p>
            <p className="text-text-muted text-xs font-mono">
              End-to-end encrypted · Only you can read your messages
            </p>
          </div>
        </main>
      )}

      {showNewChat && (
        <NewChatModal
          token={authUser.token}
          onSelect={handleNewChat}
          onClose={() => setShowNewChat(false)}
        />
      )}
    </div>
  )
}