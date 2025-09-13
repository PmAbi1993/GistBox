import { getGistBySlug, updateGist } from '@/app/actions/gists'
import MarkdownViewer from '@/components/MarkdownViewer'
import StarToggle from '@/components/StarToggle'
import { getServerSupabase } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function GistPage({ params }: { params: { slug: string } }) {
  const gist = await getGistBySlug(params.slug)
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
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{gist.title}</h1>
          {gist.subtitle ? <p className="text-neutral-400 mt-1">{gist.subtitle}</p> : null}
        </div>
        {user ? <StarToggle initial={!!gist.starred} onToggle={toggleStar} /> : null}
      </div>
      <MarkdownViewer body={gist.body_md} />
    </div>
  )
}
