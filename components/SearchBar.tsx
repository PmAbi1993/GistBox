"use client"
import { useDebouncedCallback } from 'use-debounce'
import { Search } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useState, useEffect } from 'react'

export default function SearchBar() {
  const router = useRouter()
  const params = useSearchParams()
  const [value, setValue] = useState(params.get('q') ?? '')

  useEffect(() => {
    setValue(params.get('q') ?? '')
  }, [params])

  const onChange = useDebouncedCallback((val: string) => {
    const sp = new URLSearchParams(params.toString())
    if (val) sp.set('q', val)
    else sp.delete('q')
    router.push('?' + sp.toString())
  }, 250)

  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-neutral-400" />
      <input
        className="w-full pl-9 pr-3 py-2 rounded-md bg-neutral-950 border border-neutral-800 outline-none focus:border-x-blue"
        placeholder="Search gists…"
        value={value}
        onChange={(e) => {
          setValue(e.target.value)
          onChange(e.target.value)
        }}
      />
    </div>
  )
}

