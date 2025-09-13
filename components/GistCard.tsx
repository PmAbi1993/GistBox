import Link from 'next/link'
import { Star } from 'lucide-react'

type Props = {
  id: string
  title: string
  subtitle?: string | null
  slug: string
  starred?: boolean
  public?: boolean
  excerpt?: string | null
  created_at?: string
  tags?: string[]
}

export default function GistCard(props: Props) {
  return (
    <Link href={`/g/${props.slug}`} className="block rounded-lg border border-neutral-900 hover:border-neutral-700 bg-neutral-950 p-4 group">
      <div className="flex items-center gap-2">
        <h3 className="text-base font-semibold leading-tight group-hover:text-white">{props.title}</h3>
        {props.starred ? (
          <>
            <Star className="size-4 text-x-blue fill-x-blue" />
            <span className="text-[10px] px-1.5 py-0.5 rounded border border-neutral-800 bg-neutral-900 text-neutral-300">Starred</span>
          </>
        ) : null}
        {props.public ? (
          <span className="text-[10px] px-1.5 py-0.5 rounded border border-neutral-800 bg-neutral-900 text-neutral-300">Public</span>
        ) : null}
      </div>
      {props.subtitle ? (
        <p className="text-sm text-neutral-400 mt-1">{props.subtitle}</p>
      ) : null}
      {props.excerpt ? (
        <p className="text-sm text-neutral-500 mt-3 line-clamp-2">{props.excerpt}</p>
      ) : null}
      {props.tags && props.tags.length ? (
        <div className="flex flex-wrap gap-1.5 mt-3">
          {props.tags.map((t) => (
            <Link
              key={t}
              href={`/?tag=${encodeURIComponent(t)}`}
              className="text-[10px] px-1.5 py-0.5 rounded border border-neutral-800 bg-neutral-900 text-neutral-300 hover:border-neutral-700"
            >
              {t}
            </Link>
          ))}
        </div>
      ) : null}
    </Link>
  )
}
