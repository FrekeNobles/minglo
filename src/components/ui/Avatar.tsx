import clsx from 'clsx'

interface AvatarProps {
  username: string
  size?: 'sm' | 'md' | 'lg'
  online?: boolean
}

const sizes = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
}

// Deterministic color from username
function getColor(username: string) {
  const colors = [
    'bg-violet-600', 'bg-blue-600', 'bg-emerald-600',
    'bg-rose-600', 'bg-amber-600', 'bg-cyan-600', 'bg-indigo-600',
  ]
  const index = username.charCodeAt(0) % colors.length
  return colors[index]
}

export default function Avatar({ username, size = 'md', online }: AvatarProps) {
  return (
    <div className="relative shrink-0">
      <div
        className={clsx(
          'rounded-full flex items-center justify-center font-semibold text-white',
          sizes[size],
          getColor(username)
        )}
      >
        {username.slice(0, 2).toUpperCase()}
      </div>
      {online !== undefined && (
        <span
          className={clsx(
            'absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-bg-secondary',
            online ? 'bg-status-online' : 'bg-text-muted'
          )}
        />
      )}
    </div>
  )
}