"use client"
import { useState } from 'react'
import MarkdownViewer from './MarkdownViewer'
import { cn } from '@/lib/utils'

type Props = {
  value: string
  onChange: (v: string) => void
}

export default function MdEditor({ value, onChange }: Props) {
  const [preview, setPreview] = useState(true)
  return (
    <div className="border border-neutral-800 rounded-lg overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b border-neutral-800 bg-neutral-950">
        <div className="text-xs text-neutral-400">Markdown</div>
        <div className="flex gap-1">
          <button
            className={cn(
              'px-2 py-1 rounded-md text-xs',
              preview ? 'bg-white text-black' : 'hover:bg-neutral-900'
            )}
            onClick={() => setPreview(!preview)}
          >
            {preview ? 'Edit' : 'Preview'}
          </button>
        </div>
      </div>
      <div className="grid md:grid-cols-2 gap-0">
        <textarea
          className="min-h-[320px] w-full resize-y bg-black p-3 outline-none md:border-r border-neutral-800 font-mono text-sm"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={false}
        />
        <div className={cn('min-h-[320px] p-3 bg-neutral-950', preview ? 'block' : 'hidden md:block')}>
          <MarkdownViewer body={value} />
        </div>
      </div>
    </div>
  )
}

