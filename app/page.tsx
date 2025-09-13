import { listGists, updateManyGists, updateGistsByFilter } from './actions/gists'
import SearchBar from '@/components/SearchBar'
import GistCard from '@/components/GistCard'
import Link from 'next/link'
import { Star, Globe, ArrowDownAZ, Calendar } from 'lucide-react'
import { getServerSupabase } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import BulkControls from '@/components/BulkControls'
import FilterChips from '@/components/FilterChips'
import TagSidebar from '@/components/TagSidebar'

export default async function Page({ searchParams }: { searchParams: { [k: string]: string | string[] | undefined } }) {
  const q = typeof searchParams.q === 'string' ? searchParams.q : undefined
  const sort = typeof searchParams.sort === 'string' ? searchParams.sort : undefined
  const starred = typeof searchParams.starred === 'string' ? searchParams.starred === 'true' : undefined
  const onlyPublic = typeof searchParams.public === 'string' ? searchParams.public === 'true' : undefined
  const tag = typeof searchParams.tag === 'string' ? searchParams.tag : undefined
  const hasSupabase = !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  const gists = hasSupabase ? await listGists({ q, sort, starred, public: onlyPublic, tag }) : []
  let user: any = null
  let tagsByGist: Record<string, string[]> = {}
  if (hasSupabase) {
    const supabase = getServerSupabase()
    const [{ data: userData }, tagRows] = await Promise.all([
      supabase.auth.getUser(),
      (async () => {
        if (!gists.length) return { data: [] as any[] }
        const ids = gists.map((g: any) => g.id)
        const { data } = await supabase
          .from('gist_tags')
          .select('gist_id, tags(name)')
          .in('gist_id', ids)
        return { data: data || [] }
      })()
    ])
    user = userData?.user || null
    for (const row of (tagRows as any).data) {
      const tagsField: any = (row as any).tags
      const name: string | undefined = Array.isArray(tagsField) ? tagsField[0]?.name : tagsField?.name
      if (!name) continue
      if (!tagsByGist[row.gist_id]) tagsByGist[row.gist_id] = []
      if (!tagsByGist[row.gist_id].includes(name)) tagsByGist[row.gist_id].push(name)
    }
  }

  async function bulkAction(formData: FormData) {
    'use server'
    const ids = formData.getAll('ids') as string[]
    const intent = String(formData.get('intent') || '')
    const selectAll = String(formData.get('selectAll') || '')
    const filtersJson = String(formData.get('filters') || '{}')
    if (!ids.length) return
    try {
      const patch = intent === 'star' ? { starred: true }
        : intent === 'unstar' ? { starred: false }
        : intent === 'public' ? { public: true }
        : intent === 'private' ? { public: false }
        : null
      if (!patch) return
      if (selectAll === 'results') {
        const filters = JSON.parse(filtersJson || '{}') as { q?: string; starred?: boolean; public?: boolean; tag?: string }
        await updateGistsByFilter(filters, patch)
      } else {
        await updateManyGists(ids, patch)
      }
    } catch {
      redirect('/auth/sign-in?next=/')
    }
    revalidatePath('/')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="max-w-xl w-full"><SearchBar /></div>
        <div className="flex items-center gap-2 text-sm">
          <Link href="/?starred=true" className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-neutral-800 hover:bg-neutral-900">
            <Star className="size-4" />
            Starred
          </Link>
          <Link href="/?public=true" className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-neutral-800 hover:bg-neutral-900">
            <Globe className="size-4" />
            Public
          </Link>
          <Link href="/?sort=title" className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-neutral-800 hover:bg-neutral-900">
            <ArrowDownAZ className="size-4" />
            Title
          </Link>
          <Link href="/?sort=oldest" className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-neutral-800 hover:bg-neutral-900">
            <Calendar className="size-4" />
            Oldest
          </Link>
          {(q || starred !== undefined || onlyPublic !== undefined || tag) ? (
            <Link href="/" className="px-3 py-1.5 rounded-md border border-neutral-800 hover:bg-neutral-900">Clear filters</Link>
          ) : null}
          {user ? (
            <Link href="/new" className="px-3 py-1.5 rounded-md bg-white text-black font-medium">New</Link>
          ) : null}
        </div>
      </div>

      <FilterChips q={q} starred={starred} publicOnly={onlyPublic} tag={tag} />

      <div className="grid lg:grid-cols-[220px_1fr] gap-6">
        <TagSidebar tags={await (async () => {
          // Compute top tags for current filter set (ignoring tag to allow navigation)
          if (!hasSupabase) return [] as Array<{ name: string; count: number }>
          const supabase = getServerSupabase()
          // First, fetch all matching gist ids (ignoring tag)
          let q1 = supabase.from('gists').select('id')
          if (q) q1 = q1.textSearch('search_tsv', q, { type: 'plain' })
          if (starred !== undefined) q1 = q1.eq('starred', starred)
          if (onlyPublic !== undefined) q1 = q1.eq('public', onlyPublic)
          const { data: all } = await q1.limit(1000)
          const ids = (all || []).map((r: any) => r.id)
          if (!ids.length) return []
          const { data: rows } = await supabase
            .from('gist_tags')
            .select('gist_id, tags(name)')
            .in('gist_id', ids)
          const counts = new Map<string, number>()
          for (const r of rows || []) {
            const tagsField: any = (r as any).tags
            const name: string | undefined = Array.isArray(tagsField) ? tagsField[0]?.name : tagsField?.name
            if (!name) continue
            counts.set(name, (counts.get(name) || 0) + 1)
          }
          return Array.from(counts.entries())
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 20)
        })()} activeTag={tag} />

        {user && gists?.length ? (
          <form id="bulkForm" action={bulkAction} className="space-y-3">
          <input type="hidden" name="selectAll" value="" />
          <input type="hidden" name="filters" value={JSON.stringify({ q, starred, public: onlyPublic, tag })} />
          <div className="flex items-center gap-3 text-sm flex-wrap">
            <BulkControls formId="bulkForm" />
            <div className="flex items-center gap-2">
              <button name="intent" value="star" className="px-3 py-1.5 rounded-md border border-neutral-800 hover:bg-neutral-900">Star</button>
              <button name="intent" value="unstar" className="px-3 py-1.5 rounded-md border border-neutral-800 hover:bg-neutral-900">Unstar</button>
              <button name="intent" value="public" className="px-3 py-1.5 rounded-md border border-neutral-800 hover:bg-neutral-900">Make public</button>
              <button name="intent" value="private" className="px-3 py-1.5 rounded-md border border-neutral-800 hover:bg-neutral-900">Make private</button>
            </div>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
            {gists.map((g) => (
              <div key={g.id} className="relative w-full">
                <input type="checkbox" name="ids" value={(g as any).id} className="absolute left-3 top-3 z-10 size-4 accent-x-blue" />
                <GistCard {...(g as any)} tags={tagsByGist[(g as any).id]} />
              </div>
            ))}
          </div>
          </form>
        ) : gists?.length ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
            {gists.map((g) => (
              <GistCard key={g.id} {...(g as any)} tags={tagsByGist[(g as any).id]} />
            ))}
          </div>
        ) : (
        <div className="text-center text-neutral-400 py-24 border border-dashed border-neutral-800 rounded-lg">
          {hasSupabase ? (
            <>
              <p>No gists yet.</p>
              {user ? (
                <p className="mt-2"><Link href="/new" className="text-x-blue hover:underline">Create your first gist →</Link></p>
              ) : (
                <p className="mt-2"><Link href="/auth/sign-in?next=/new" className="text-x-blue hover:underline">Sign in to create your first gist →</Link></p>
              )}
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
    </div>
  )
}
