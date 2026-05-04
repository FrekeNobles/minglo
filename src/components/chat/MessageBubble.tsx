import clsx from 'clsx'
import { ShieldCheck, AlertTriangle } from 'lucide-react'
import { type Message } from '../../types'
import StatusDot from '../ui/StatusDot'

interface Props {
  message: Message
  isSelf: boolean
}

function formatTime(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function MessageBubble({ message, isSelf }: Props) {
  const failed = message.status === 'failed'
  const decrypted = message.decryptedContent

  return (
    <div className={clsx(
      'flex w-full mb-1.5 px-4',
      isSelf ? 'justify-end' : 'justify-start'
    )}>
      <div className={clsx(
        'max-w-[65%] min-w-20 group',
        isSelf ? 'items-end' : 'items-start',
        'flex flex-col'
      )}>

        {/* Bubble */}
        <div className={clsx(
          'relative px-4 py-2.5 text-sm leading-relaxed wrap-sbreak-word',
          isSelf
            ? 'bg-accent text-white msg-bubble-sent'
            : 'bg-surface text-text-primary msg-bubble-received',
          failed && 'opacity-60 border border-red-500/40',
        )}>

          {/* Decryption failed state */}
          {!decrypted && !failed && (
            <div className="flex items-center gap-2 text-text-muted italic text-xs">
              <span className="animate-pulse">Decrypting...</span>
            </div>
          )}

          {failed && (
            <div className="flex items-center gap-1.5 text-red-400 text-xs">
              <AlertTriangle size={12} />
              <span>Failed to decrypt message</span>
            </div>
          )}

          {decrypted && (
            <p>{decrypted}</p>
          )}
        </div>

        {/* Meta row */}
        <div className={clsx(
          'flex items-center gap-1.5 mt-1 px-1',
          isSelf ? 'flex-row-reverse' : 'flex-row'
        )}>
          {/* Encrypted indicator — subtle */}
          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
            <ShieldCheck size={9} className={isSelf ? 'text-accent/60' : 'text-emerald-500/60'} />
          </div>

          <span className="text-[10px] font-mono text-text-muted">
            {formatTime(message.timestamp)}
          </span>

          {isSelf && (
            <StatusDot status={message.status} />
          )}
        </div>
      </div>
    </div>
  )
}