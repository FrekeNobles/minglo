import { type Conversation,type AuthUser } from '../../types'
import ConversationItem from './ConversationItem'
import { MessageSquarePlus } from 'lucide-react'

interface Props {
  conversations: Conversation[]
  authUser: AuthUser
  activeId: string | null
  onSelect: (id: string) => void
  onNewChat: () => void
}

export default function ConversationList({
  conversations,
  authUser,
  activeId,
  onSelect,
  onNewChat,
}: Props) {
  if (conversations.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-6 gap-4">
        <div className="w-14 h-14 rounded-2xl bg-surface flex items-center justify-center">
          <MessageSquarePlus size={24} className="text-text-muted" />
        </div>
        <div className="text-center">
          <p className="text-sm font-semibold text-text-primary mb-1">No conversations yet</p>
          <p className="text-xs text-text-muted leading-relaxed">
            Start a secure chat with anyone on Minglo
          </p>
        </div>
        <button
          onClick={onNewChat}
          className="px-4 py-2 bg-accent hover:bg-accent-hover text-white text-sm 
                     font-semibold rounded-xl transition-colors"
        >
          New Message
        </button>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto px-2 py-1 space-y-0.5">
      {conversations.map(conv => (
        <ConversationItem
          key={conv.id}
          conversation={conv}
          authUser={authUser}
          isActive={conv.id === activeId}
          onClick={() => onSelect(conv.id)}
        />
      ))}
    </div>
  )
}