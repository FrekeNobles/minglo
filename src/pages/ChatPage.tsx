import { useState } from 'react'
import {type  AuthUser,type Conversation,type Message } from '../types'
// import { type User } from '../types'
import Sidebar from '../components/layout/Sidebar'
import ChatArea from '../components/layout/ChatArea'
import { ShieldCheck } from 'lucide-react'

interface Props {
  authUser: AuthUser
  onLogout: () => void
}

export default function ChatPage({ authUser, onLogout }: Props) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const [conversations] = useState<Conversation[]>([])
  const [messages] = useState<Message[]>([])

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
        onSelect={setActiveId}
        onNewChat={() => console.log('new chat')}
        onLogout={onLogout}
      />

      {/* Main area */}
      {activeConversation && recipient ? (
        <ChatArea
          conversation={activeConversation}
          messages={messages}
          authUser={authUser}
          recipient={recipient}
          onSend={(text) => console.log('send:', text)}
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
    </div>
  )
}