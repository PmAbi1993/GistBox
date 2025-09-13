import { listGists } from './actions/gists'
import SearchBar from '@/components/SearchBar'
import GistCard from '@/components/GistCard'
import Link from 'next/link'

export default async function Page({ searchParams }: { searchParams: { [k: string]: string | string[] | undefined } }) {
  const q = typeof searchParams.q === 'string' ? searchParams.q : undefined
  const sort = typeof searchParams.sort === 'string' ? searchParams.sort : undefined
  const starred = typeof searchParams.starred === 'string' ? searchParams.starred === 'true' : undefined
  const hasSupabase = !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  const gists = hasSupabase ? await listGists({ q, sort, starred }) : []

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="max-w-xl w-full"><SearchBar /></div>
        <div className="flex items-center gap-2 text-sm">
          <Link href="/?starred=true" className="px-3 py-1.5 rounded-md border border-neutral-800 hover:bg-neutral-900">Starred</Link>
          <Link href="/?sort=title" className="px-3 py-1.5 rounded-md border border-neutral-800 hover:bg-neutral-900">Title</Link>
          <Link href="/?sort=oldest" className="px-3 py-1.5 rounded-md border border-neutral-800 hover:bg-neutral-900">Oldest</Link>
          <Link href="/new" className="px-3 py-1.5 rounded-md bg-white text-black font-medium">New</Link>
        </div>
      </div>

      {gists?.length ? (
        <div className="grid md:grid-cols-2 gap-3">
          {gists.map((g) => (
            <GistCard key={g.id} {...(g as any)} />
          ))}
        </div>
      ) : (
        <div className="text-center text-neutral-400 py-24 border border-dashed border-neutral-800 rounded-lg">
          {hasSupabase ? (
            <>
              <p>No gists yet.</p>
              <p className="mt-2"><Link href="/new" className="text-x-blue hover:underline">Create your first gist →</Link></p>
            </>
          ) : (
            <>
              <p>Set Supabase env vars to enable data.</p>
              <p className="mt-2 text-xs text-neutral-500">Copy .env.local.example to .env.local and fill values.</p>
            </>
          )}
        </div>
      )}
    </div>
  )
}
