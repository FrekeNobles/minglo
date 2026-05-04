import { useEffect, useRef } from 'react'
import { type Message, type User, type AuthUser,type  Conversation } from '../../types'
import ChatHeader from '../chat/ChatHeader'
import MessageBubble from '../chat/MessageBubble'
import MessageInput from '../chat/MessageInput'
import { ShieldCheck } from 'lucide-react'

interface Props {
  conversation: Conversation
  messages: Message[]
  authUser: AuthUser
  recipient: User
  onSend: (text: string) => void
  encrypting?: boolean
}

export default function ChatArea({
//   conversation,
  messages,
  authUser,
  recipient,
  onSend,
  encrypting,
}: Props) {
  const bottomRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">

      {/* Header */}
      <ChatHeader recipient={recipient} authUser={authUser} />

      {/* Messages */}
      <div className="flex-1 overflow-y-auto py-4 bg-bg-primary">

        {/* E2EE notice banner — shown once at top */}
        <div className="flex justify-center mb-6 px-4">
          <div className="flex items-center gap-2 px-4 py-2 bg-bg-secondary 
                          border border-border rounded-full">
            <ShieldCheck size={13} className="text-emerald-400" />
            <p className="text-[11px] font-mono text-text-muted text-center">
              Messages are end-to-end encrypted. Only you and{' '}
              <span className="text-text-secondary font-semibold">
                {recipient.username}
              </span>{' '}
              can read them.
            </p>
          </div>
        </div>

        {/* Empty state */}
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-40 gap-2">
            <p className="text-text-muted text-sm">No messages yet</p>
            <p className="text-text-muted text-xs font-mono">
              Send a message to start the conversation
            </p>
          </div>
        )}

        {/* Message list */}
        {messages.map((msg, i) => {
          const isSelf = msg.senderId === authUser.id

          // Date separator
          const showDate =
            i === 0 ||
            new Date(msg.timestamp).toDateString() !==
              new Date(messages[i - 1].timestamp).toDateString()

          return (
            <div key={msg.id}>
              {showDate && (
                <div className="flex justify-center my-4">
                  <span className="text-[10px] font-mono text-text-muted bg-bg-secondary 
                                   border border-border px-3 py-1 rounded-full">
                    {new Date(msg.timestamp).toLocaleDateString([], {
                      weekday: 'long',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>
              )}
              <MessageBubble message={msg} isSelf={isSelf} />
            </div>
          )
        })}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <MessageInput
        onSend={onSend}
        disabled={encrypting}
        encrypting={encrypting}
      />
    </div>
  )
}