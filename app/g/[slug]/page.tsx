import { getGistBySlug, updateGist } from '@/app/actions/gists'
import MarkdownViewer from '@/components/MarkdownViewer'
import StarToggle from '@/components/StarToggle'

export default async function GistPage({ params }: { params: { slug: string } }) {
  const gist = await getGistBySlug(params.slug)
  async function toggleStar(value: boolean) {
    'use server'
    await updateGist(gist.id, { starred: value })
  }
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{gist.title}</h1>
          {gist.subtitle ? <p className="text-neutral-400 mt-1">{gist.subtitle}</p> : null}
        </div>
        <StarToggle initial={!!gist.starred} onToggle={toggleStar} />
      </div>
      <MarkdownViewer body={gist.body_md} />
    </div>
  )
}

