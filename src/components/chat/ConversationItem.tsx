import clsx from 'clsx'
import {type Conversation,type AuthUser } from '../../types'
import Avatar from '../ui/Avatar'
import EncryptedBadge from '../ui/EncryptedBadge'

interface Props {
  conversation: Conversation
  authUser: AuthUser
  isActive: boolean
  onClick: () => void
}

function timeAgo(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diff = Math.floor((now.getTime() - date.getTime()) / 1000)

  if (diff < 60) return 'now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

export default function ConversationItem({
  conversation,
  authUser,
  isActive,
  onClick,
}: Props) {
  const other = conversation.participants.find(p => p.id !== authUser.id)
  if (!other) return null

  const preview = conversation.lastMessage?.decryptedContent

  return (
    <button
      onClick={onClick}
      className={clsx(
        'w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-150 text-left group',
        isActive
          ? 'bg-accent-muted border border-accent/20'
          : 'hover:bg-surface/60 border border-transparent'
      )}
    >
      <Avatar username={other.username} size="md" online={true} />

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-0.5">
          <span className={clsx(
            'text-sm font-semibold truncate',
            isActive ? 'text-text-primary' : 'text-text-primary'
          )}>
            {other.username}
          </span>
          <span className="text-[10px] text-text-muted shrink-0 ml-2">
            {conversation.lastActivity
              ? timeAgo(conversation.lastActivity)
              : ''}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <p className={clsx(
            'text-xs truncate flex-1',
            preview ? 'text-text-secondary' : 'text-text-muted italic'
          )}>
            {preview ?? '🔒 Encrypted message'}
          </p>

          <div className="flex items-center gap-1.5 shrink-0">
            <EncryptedBadge />
            {conversation.unreadCount > 0 && (
              <span className="bg-accent text-white text-[10px] font-bold 
                               rounded-full min-w-4.5 h-4.5 flex items-center 
                               justify-center px-1">
                {conversation.unreadCount}
              </span>
            )}
          </div>
        </div>
      </div>
    </button>
  )
}