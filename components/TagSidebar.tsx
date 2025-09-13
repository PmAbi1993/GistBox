import Link from 'next/link'

type Tag = { name: string; count: number }

export default function TagSidebar({ tags, activeTag }: { tags: Tag[]; activeTag?: string }) {
  if (!tags.length) return null
  return (
    <aside className="hidden lg:block">
      <div className="sticky top-20">
        <h3 className="text-sm font-medium mb-3 text-neutral-300">Top tags</h3>
        <ul className="space-y-1">
          {tags.map((t) => {
            const href = `/?tag=${encodeURIComponent(t.name)}`
            const active = activeTag && activeTag.toLowerCase() === t.name.toLowerCase()
            return (
              <li key={t.name}>
                <Link href={href} className={`flex items-center justify-between px-2 py-1 rounded-md text-sm ${active ? 'bg-neutral-900 border border-neutral-800' : 'hover:bg-neutral-900/50'}`}>
                  <span className="truncate">{t.name}</span>
                  <span className="text-neutral-400">{t.count}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </aside>
  )
}

