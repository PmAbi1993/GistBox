import { createGist } from '@/app/actions/gists'
import MdEditorField from '@/components/MdEditorField'
import { redirect } from 'next/navigation'
import { getServerSupabase } from '@/lib/supabase/server'

export default async function NewPage({ searchParams }: { searchParams?: { error?: string } }) {
  // Gate this page: only authenticated users can create gists
  const supabase = getServerSupabase()
  const { data } = await supabase.auth.getUser()
  if (!data.user) {
    redirect('/auth/sign-in?next=/new')
  }

  async function action(formData: FormData) {
    'use server'
    const title = String(formData.get('title') || '')
    const subtitle = String(formData.get('subtitle') || '')
    const body_md = String(formData.get('body_md') || '')
    const starred = formData.get('starred') === 'on'
    const isPublic = formData.get('public') === 'on'
    const tagsStr = String(formData.get('tags') || '')
    const tags = tagsStr
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    try {
      const gist = await createGist({ title, subtitle, body_md, starred, public: isPublic, tags })
      redirect(`/g/${gist.slug}`)
    } catch (e: any) {
      const msg = typeof e?.message === 'string' ? e.message : String(e)
      // Only route to sign-in if truly unauthenticated
      if (/not authenticated|invalid jwt|jwt expired|auth/i.test(msg)) {
        redirect('/auth/sign-in?next=/new')
      }
      redirect(`/new?error=${encodeURIComponent(msg)}`)
    }
  }

  return (
    <form action={action} className="space-y-6">
      {searchParams?.error ? (
        <div className="text-sm text-red-500">{searchParams.error}</div>
      ) : null}
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="space-y-2">
          <label className="text-sm text-neutral-300">Title</label>
          <input name="title" required className="w-full px-3 py-2 rounded-md bg-black border border-neutral-800 outline-none focus:border-x-blue" placeholder="Build an LLM-powered CLI" />
        </div>
        <div className="space-y-2">
          <label className="text-sm text-neutral-300">Subtitle</label>
          <input name="subtitle" className="w-full px-3 py-2 rounded-md bg-black border border-neutral-800 outline-none focus:border-x-blue" placeholder="Notes and code snippets" />
        </div>
      </div>
      <div className="grid sm:grid-cols-3 gap-3">
        <div className="space-y-2 sm:col-span-2">
          <label className="text-sm text-neutral-300">Tags (comma separated)</label>
          <input name="tags" className="w-full px-3 py-2 rounded-md bg-black border border-neutral-800 outline-none focus:border-x-blue" placeholder="nextjs, supabase, markdown" />
        </div>
        <div className="flex flex-col gap-3">
          <label className="flex items-center gap-2 text-sm text-neutral-300">
            <input type="checkbox" name="starred" className="size-4" /> Starred
          </label>
          <label className="flex items-center gap-2 text-sm text-neutral-300">
            <input type="checkbox" name="public" className="size-4" /> Public
          </label>
        </div>
      </div>
      <MdEditorField />
      <div className="flex justify-end">
        <button type="submit" className="px-4 py-2 rounded-md bg-white text-black font-medium">Save</button>
      </div>
    </form>
  )
}

export const dynamic = 'force-dynamic'
