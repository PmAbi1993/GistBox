"use client"
import { useEffect, useMemo, useState } from 'react'

export default function BulkControls({ formId }: { formId: string }) {
  const [count, setCount] = useState(0)
  const [allResults, setAllResults] = useState(false)
  const form = useMemo(() => (typeof document !== 'undefined' ? document.getElementById(formId) as HTMLFormElement | null : null), [formId])

  useEffect(() => {
    if (!form) return
    const boxes = Array.from(form.querySelectorAll('input[name="ids"][type="checkbox"]')) as HTMLInputElement[]
    const update = () => setCount(boxes.filter((b) => b.checked).length)
    boxes.forEach((b) => b.addEventListener('change', update))
    update()
    return () => boxes.forEach((b) => b.removeEventListener('change', update))
  }, [form])

  function setAll(checked: boolean) {
    if (!form) return
    const boxes = Array.from(form.querySelectorAll('input[name="ids"][type="checkbox"]')) as HTMLInputElement[]
    boxes.forEach((b) => (b.checked = checked))
    setCount(checked ? boxes.length : 0)
  }

  return (
    <div className="flex items-center gap-3 text-sm">
      <label className="inline-flex items-center gap-2">
        <input
          type="checkbox"
          checked={allResults}
          onChange={(e) => {
            setAllResults(e.target.checked)
            const input = form?.querySelector('input[name="selectAll"]') as HTMLInputElement | null
            if (input) input.value = e.target.checked ? 'results' : ''
          }}
          className="size-4"
        />
        Select all results
      </label>
      {!allResults && (
        <>
          <button type="button" onClick={() => setAll(true)} className="px-3 py-1.5 rounded-md border border-neutral-800 hover:bg-neutral-900">Select all</button>
          <button type="button" onClick={() => setAll(false)} className="px-3 py-1.5 rounded-md border border-neutral-800 hover:bg-neutral-900">Clear selection</button>
          <span className="text-neutral-400">Selected: {count}</span>
        </>
      )}
      {allResults && <span className="text-neutral-400">All results will be affected</span>}
    </div>
  )
}
