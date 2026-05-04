import { useState } from 'react'
import { Search, ShieldCheck, LogOut, X, Edit2 } from 'lucide-react'
import {type AuthUser,type Conversation } from '../../types'
import Avatar from '../ui/Avatar'
import ConversationList from '../chat/ConversationList'
import clsx from 'clsx'

interface Props {
  authUser: AuthUser
  conversations: Conversation[]
  activeId: string | null
  onSelect: (id: string) => void
  onNewChat: () => void
  onLogout: () => void
}

export default function Sidebar({
  authUser,
  conversations,
  activeId,
  onSelect,
  onNewChat,
  onLogout,
}: Props) {
  const [search, setSearch] = useState('')
  const [showProfile, setShowProfile] = useState(false)

  const filtered = conversations.filter(conv => {
    if (!search.trim()) return true
    const other = conv.participants.find(p => p.id !== authUser.id)
    return other?.username.toLowerCase().includes(search.toLowerCase())
  })

  return (
    <aside className="w-[320px] shrink-0 flex flex-col bg-bg-secondary border-r border-border h-full">

      {/* Header */}
      <div className="px-4 pt-5 pb-3 shrink-0">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ShieldCheck size={20} className="text-accent" />
            <span className="text-lg font-bold text-text-primary tracking-tight">
              Minglo
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={onNewChat}
              className="p-2 rounded-lg hover:bg-surface text-text-muted 
                         hover:text-text-primary transition-colors"
              title="New conversation"
            >
              <Edit2 size={16} />
            </button>
            <button
              onClick={() => setShowProfile(p => !p)}
              className="p-1 rounded-lg hover:bg-surface transition-colors"
              title="Profile"
            >
              <Avatar username={authUser.username} size="sm" />
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
          />
          <input
            type="text"
            placeholder="Search conversations..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-bg-input border border-border rounded-xl pl-8 pr-3 
                       py-2 text-sm text-text-primary placeholder:text-text-muted 
                       outline-none focus:border-accent/50 transition-colors font-mono"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Section label */}
      <div className="px-4 mb-2 shrink-0">
        <span className="text-[10px] font-mono text-text-muted tracking-widest uppercase">
          Messages
        </span>
      </div>

      {/* Conversation list */}
      <ConversationList
        conversations={filtered}
        authUser={authUser}
        activeId={activeId}
        onSelect={onSelect}
        onNewChat={onNewChat}
      />

      {/* Profile drawer */}
      <div className={clsx(
        'shrink-0 border-t border-border transition-all duration-200 overflow-hidden',
        showProfile ? 'max-h-48' : 'max-h-0 border-transparent'
      )}>
        <div className="px-4 py-3 space-y-1">
          <div className="flex items-center gap-3 py-2">
            <Avatar username={authUser.username} size="md" />
            <div>
              <p className="text-sm font-semibold text-text-primary">
                {authUser.username}
              </p>
              <p className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                <ShieldCheck size={9} />
                Keys generated & stored locally
              </p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg 
                       hover:bg-surface text-text-secondary hover:text-red-400 
                       transition-colors text-sm"
          >
            <LogOut size={14} />
            Sign out
          </button>
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-3 shrink-0 border-t border-border">
        <p className="text-[10px] font-mono text-text-muted text-center">
          🔒 All messages are end-to-end encrypted
        </p>
      </div>
    </aside>
  )
}