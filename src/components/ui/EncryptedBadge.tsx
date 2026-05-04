import { ShieldCheck } from 'lucide-react'

interface Props {
  full?: boolean
}

export default function EncryptedBadge({ full = false }: Props) {
  if (full) {
    return (
      <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/10 
                      border border-emerald-500/20 rounded-full">
        <ShieldCheck size={12} className="text-emerald-400" />
        <span className="text-xs font-medium text-emerald-400 font-mono">
          End-to-end encrypted
        </span>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-1">
      <ShieldCheck size={11} className="text-emerald-400" />
      <span className="text-[10px] text-emerald-400 font-mono">E2EE</span>
    </div>
  )
}