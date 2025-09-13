import { getGistBySlug, updateGist } from '@/app/actions/gists'
import MarkdownViewer from '@/components/MarkdownViewer'
import StarToggle from '@/components/StarToggle'
import PublicToggle from '@/components/PublicToggle'
import { getServerSupabase } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'

export default async function GistPage({ params }: { params: { slug: string } }) {
  let gist: any
  try {
    gist = await getGistBySlug(params.slug)
  } catch {
    // Either not found or not accessible due to RLS (private)
    return notFound()
  }
  const supabase = getServerSupabase()
  const { data } = await supabase.auth.getUser()
  const user = data.user
  async function toggleStar(value: boolean) {
    'use server'
    try {
      await updateGist(gist.id, { starred: value })
    } catch {
      // If not signed in, bounce to sign-in and come back
      redirect(`/auth/sign-in?next=/g/${gist.slug}`)
    }
  }
  async function togglePublic(value: boolean) {
    'use server'
    try {
      await updateGist(gist.id, { public: value })
    } catch {
      redirect(`/auth/sign-in?next=/g/${gist.slug}`)
    }
  }
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{gist.title}</h1>
            {gist.starred ? (
              <span className="text-[10px] px-1.5 py-0.5 rounded border border-neutral-800 bg-neutral-900 text-neutral-300">Starred</span>
            ) : null}
            <span className="text-[10px] px-1.5 py-0.5 rounded border border-neutral-800 bg-neutral-900 text-neutral-300">{gist.public ? 'Public' : 'Private'}</span>
          </div>
          {gist.subtitle ? <p className="text-neutral-400 mt-1">{gist.subtitle}</p> : null}
        </div>
        <div className="flex items-center gap-3">
          {user ? <StarToggle initial={!!gist.starred} onToggle={toggleStar} /> : null}
          {user ? <PublicToggle initial={!!(gist as any).public} onToggle={togglePublic} /> : null}
        </div>
      </div>
      <MarkdownViewer body={gist.body_md} />
    </div>
  )
}
