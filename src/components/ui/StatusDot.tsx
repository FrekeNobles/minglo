import clsx from 'clsx'

interface Props {
  status: 'sending' | 'sent' | 'delivered' | 'failed'
}

export default function StatusDot({ status }: Props) {
  return (
    <span className={clsx(
      'text-[10px] font-mono select-none',
      status === 'sent' && 'text-text-muted',
      status === 'sending' && 'text-text-muted animate-pulse',
      status === 'delivered' && 'text-accent',
      status === 'failed' && 'text-red-400',
    )}>
      {status === 'sending' && '○'}
      {status === 'sent' && '✓'}
      {status === 'delivered' && '✓✓'}
      {status === 'failed' && '✗'}
    </span>
  )
}