"use client"
import { Lock, Unlock } from 'lucide-react'
import { useTransition } from 'react'

type Props = {
  initial: boolean
  onToggle: (value: boolean) => Promise<void>
}

export default function PublicToggle({ initial, onToggle }: Props) {
  const [pending, start] = useTransition()
  const Icon = initial ? Unlock : Lock
  return (
    <button
      disabled={pending}
      onClick={() => start(() => onToggle(!initial))}
      className="inline-flex items-center gap-1 text-sm text-neutral-400 hover:text-x-blue"
      aria-label={initial ? 'Make Private' : 'Make Public'}
      title={initial ? 'Make Private' : 'Make Public'}
    >
      <Icon className={`size-4 ${initial ? 'text-x-blue' : ''}`} />
      {initial ? 'Public' : 'Private'}
    </button>
  )
}

