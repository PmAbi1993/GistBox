"use client"
import { Star } from 'lucide-react'
import { useTransition } from 'react'

type Props = {
  initial: boolean
  onToggle: (value: boolean) => Promise<void>
}

export default function StarToggle({ initial, onToggle }: Props) {
  const [pending, start] = useTransition()
  return (
    <button
      disabled={pending}
      onClick={() => start(() => onToggle(!initial))}
      className="inline-flex items-center gap-1 text-sm text-neutral-400 hover:text-x-blue"
      aria-label={initial ? 'Unstar' : 'Star'}
      title={initial ? 'Unstar' : 'Star'}
    >
      <Star className={`size-4 ${initial ? 'fill-x-blue text-x-blue' : ''}`} />
      {initial ? 'Starred' : 'Star'}
    </button>
  )
}

