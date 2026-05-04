import { ShieldCheck, MoreVertical, Phone, Video } from 'lucide-react'
import { type User,type AuthUser } from '../../types'
import Avatar from '../ui/Avatar'
import EncryptedBadge from '../ui/EncryptedBadge'

interface Props {
  recipient: User
  authUser: AuthUser
}

export default function ChatHeader({ recipient }: Props) {
  return (
    <header className="flex items-center justify-between px-5 py-3 
                        bg-bg-secondary border-b border-border shrink-0">
      {/* Left — user info */}
      <div className="flex items-center gap-3">
        <Avatar username={recipient.username} size="md" online={true} />
        <div>
          <p className="text-sm font-semibold text-text-primary">
            {recipient.username}
          </p>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-status-online" />
            <span className="text-[11px] text-text-muted">Online</span>
            <span className="text-text-muted mx-1">·</span>
            <EncryptedBadge />
          </div>
        </div>
      </div>

      {/* Right — actions */}
      <div className="flex items-center gap-1">
        {/* Encryption info pill */}
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 
                        bg-emerald-500/10 border border-emerald-500/20 rounded-full mr-2">
          <ShieldCheck size={12} className="text-emerald-400" />
          <span className="text-[11px] font-mono text-emerald-400">
            End-to-end encrypted
          </span>
        </div>

        <button
          className="p-2 rounded-lg hover:bg-surface text-text-muted 
                     hover:text-text-primary transition-colors"
          title="Voice call (coming soon)"
        >
          <Phone size={16} />
        </button>
        <button
          className="p-2 rounded-lg hover:bg-surface text-text-muted 
                     hover:text-text-primary transition-colors"
          title="Video call (coming soon)"
        >
          <Video size={16} />
        </button>
        <button
          className="p-2 rounded-lg hover:bg-surface text-text-muted 
                     hover:text-text-primary transition-colors"
          title="More options"
        >
          <MoreVertical size={16} />
        </button>
      </div>
    </header>
  )
}