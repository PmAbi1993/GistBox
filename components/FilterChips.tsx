import Link from 'next/link'

type Props = {
  q?: string
  starred?: boolean
  publicOnly?: boolean
  tag?: string
}

function strip(params: URLSearchParams, key: string) {
  const p = new URLSearchParams(params)
  p.delete(key)
  return p
}

export default function FilterChips({ q, starred, publicOnly, tag }: Props) {
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (starred !== undefined) params.set('starred', String(starred))
  if (publicOnly !== undefined) params.set('public', String(publicOnly))
  if (tag) params.set('tag', tag)

  const chips: Array<{ label: string; href: string } > = []

  if (q) {
    const p = new URLSearchParams(params)
    p.delete('q')
    chips.push({ label: `q: ${q}`, href: p.toString() ? `/?${p.toString()}` : '/' })
  }
  if (starred !== undefined) {
    const p = new URLSearchParams(params)
    p.delete('starred')
    chips.push({ label: starred ? 'Starred' : 'Not starred', href: p.toString() ? `/?${p.toString()}` : '/' })
  }
  if (publicOnly !== undefined) {
    const p = new URLSearchParams(params)
    p.delete('public')
    chips.push({ label: publicOnly ? 'Public' : 'Private', href: p.toString() ? `/?${p.toString()}` : '/' })
  }
  if (tag) {
    const p = new URLSearchParams(params)
    p.delete('tag')
    chips.push({ label: `tag: ${tag}`, href: p.toString() ? `/?${p.toString()}` : '/' })
  }

  if (!chips.length) return null

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {chips.map((c) => (
        <Link key={c.label} href={c.href} className="text-[11px] px-2 py-1 rounded-md border border-neutral-800 hover:border-neutral-700">
          {c.label} ×
        </Link>
      ))}
      <Link href="/" className="text-[11px] px-2 py-1 rounded-md border border-neutral-800 hover:border-neutral-700">Clear all</Link>
    </div>
  )
}
