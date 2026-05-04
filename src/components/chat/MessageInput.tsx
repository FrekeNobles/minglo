import { useState, useRef,type  KeyboardEvent } from 'react'
import { Send, ShieldCheck, Smile, Paperclip } from 'lucide-react'
import clsx from 'clsx'

interface Props {
  onSend: (text: string) => void
  disabled?: boolean
  encrypting?: boolean
}

export default function MessageInput({ onSend, disabled, encrypting }: Props) {
  const [text, setText] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const handleSend = () => {
    const trimmed = text.trim()
    if (!trimmed || disabled) return
    onSend(trimmed)
    setText('')
    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleInput = () => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 120) + 'px'
  }

  const canSend = text.trim().length > 0 && !disabled

  return (
    <div className="px-4 py-3 bg-bg-secondary border-t border-border shrink-0">

      {/* Encryption notice */}
      <div className="flex items-center gap-1.5 mb-2 px-1">
        <ShieldCheck size={11} className="text-emerald-400" />
        <span className="text-[10px] font-mono text-emerald-400/70">
          {encrypting
            ? 'Encrypting message...'
            : 'Messages are encrypted before sending'}
        </span>
      </div>

      {/* Input row */}
      <div className="flex items-end gap-2">

        {/* Attachment button */}
        <button
          className="p-2.5 rounded-xl hover:bg-surface text-text-muted 
                     hover:text-text-primary transition-colors shrink-0 mb-0.5"
          title="Attach file (coming soon)"
        >
          <Paperclip size={18} />
        </button>

        {/* Text area */}
        <div className="flex-1 relative bg-bg-input border border-border 
                        rounded-2xl focus-within:border-accent/50 transition-colors">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            onInput={handleInput}
            placeholder="Message..."
            disabled={disabled}
            rows={1}
            className={clsx(
              'w-full bg-transparent resize-none outline-none text-sm text-text-primary',
              'placeholder:text-text-muted px-4 py-2.5 font-sans leading-relaxed',
              'max-h-30 overflow-y-auto',
              disabled && 'opacity-50 cursor-not-allowed'
            )}
          />

          {/* Emoji button inside input */}
          <button
            className="absolute right-3 bottom-2.5 text-text-muted 
                       hover:text-text-primary transition-colors"
            title="Emoji (coming soon)"
          >
            <Smile size={16} />
          </button>
        </div>

        {/* Send button */}
        <button
          onClick={handleSend}
          disabled={!canSend}
          className={clsx(
            'p-2.5 rounded-xl shrink-0 mb-0.5 transition-all duration-150',
            canSend
              ? 'bg-accent hover:bg-accent-hover text-white shadow-lg shadow-accent/20'
              : 'bg-surface text-text-muted cursor-not-allowed'
          )}
          title="Send encrypted message"
        >
          <Send size={18} className={clsx(canSend && 'translate-x-px -translate-y-px')} />
        </button>
      </div>

      {/* Shift+Enter hint */}
      <p className="text-[10px] text-text-muted text-right mt-1 px-1 font-mono">
        Enter to send · Shift+Enter for new line
      </p>
    </div>
  )
}