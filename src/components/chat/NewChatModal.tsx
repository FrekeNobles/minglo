import { useState, useRef, useEffect } from 'react'
import { Search, X, Loader2, ShieldCheck } from 'lucide-react'
import { usersApi, type UserResponse } from '../../lib/api'
import Avatar from '../ui/Avatar'

interface Props {
  token: string
  onSelect: (user: UserResponse) => void
  onClose: () => void
}

export default function NewChatModal({ token, onSelect, onClose }: Props) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!query.trim()) {
      setResults([])
      return
    }
    const timeout = setTimeout(async () => {
      setLoading(true)
      setError(null)
      try {
        const data = await usersApi.search(query.trim(), token)
        setResults(data)
        if (data.length === 0) setError('No users found')
      } catch {
        setError('Search failed. Try again.')
      } finally {
        setLoading(false)
      }
    }, 400)

    return () => clearTimeout(timeout)
  }, [query, token])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
         onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      <div
        className="relative w-full max-w-md bg-bg-secondary border border-border 
                   rounded-2xl shadow-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 
                        border-b border-border">
          <h2 className="text-sm font-semibold text-text-primary">
            New Conversation
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-surface text-text-muted 
                       hover:text-text-primary transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Search */}
        <div className="px-4 py-3 border-b border-border">
          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search by username..."
              className="w-full bg-bg-input border border-border rounded-xl 
                         pl-8 pr-4 py-2.5 text-sm text-text-primary 
                         placeholder:text-text-muted outline-none 
                         focus:border-accent/50 transition-colors font-mono"
            />
          </div>
        </div>

        {/* Results */}
        <div className="max-h-72 overflow-y-auto">
          {loading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 size={18} className="animate-spin text-text-muted" />
            </div>
          )}

          {!loading && error && (
            <p className="text-center text-sm text-text-muted py-8">{error}</p>
          )}

          {!loading && !error && results.length === 0 && query.trim() && (
            <p className="text-center text-sm text-text-muted py-8">
              No users found
            </p>
          )}

          {!loading && results.map(user => (
            <button
              key={user.id}
              onClick={() => onSelect(user)}
              className="w-full flex items-center gap-3 px-4 py-3 
                         hover:bg-surface transition-colors text-left"
            >
              <Avatar username={user.username} size="md" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-text-primary">
                  {user.username}
                </p>
                {user.display_name !== user.username && (
                  <p className="text-xs text-text-muted">{user.display_name}</p>
                )}
              </div>
              <div className="flex items-center gap-1">
                <ShieldCheck size={12} className="text-emerald-400" />
                <span className="text-[10px] font-mono text-emerald-400">E2EE</span>
              </div>
            </button>
          ))}

          {!query.trim() && (
            <div className="flex flex-col items-center justify-center py-10 gap-2">
              <Search size={20} className="text-text-muted" />
              <p className="text-sm text-text-muted">
                Search for a user to message
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-border">
          <p className="text-[10px] font-mono text-text-muted text-center">
            🔒 Messages are end-to-end encrypted
          </p>
        </div>
      </div>
    </div>
  )
}