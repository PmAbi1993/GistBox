import Link from 'next/link'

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
    <Link
      href={`/g/${props.slug}`}
      aria-label={`${props.title}${props.subtitle ? ` — ${props.subtitle}` : ''}`}
      className="block w-full min-h-[104px] rounded-xl border border-neutral-900 hover:border-neutral-700 bg-neutral-950 p-4 group transition-colors focus:outline-none focus:ring-2 focus:ring-x-blue/40"
    >
      <div className="flex h-full flex-col justify-center">
        <h3 className="text-base sm:text-lg font-semibold leading-tight group-hover:text-white whitespace-normal">
          {props.title}
        </h3>
        {props.subtitle ? (
          <p className="text-sm text-neutral-400 mt-1 whitespace-normal">
            {props.subtitle}
          </p>
        ) : null}
      </div>
    </Link>
  )
}
