"use server"
import { z } from 'zod'
import { getServerSupabase } from '@/lib/supabase/server'
import { excerpt as makeExcerpt, slugify } from '@/lib/utils'

const GistSchema = z.object({
  title: z.string().min(1),
  subtitle: z.string().optional().default(''),
  body_md: z.string().min(1),
  starred: z.boolean().optional().default(false),
  public: z.boolean().optional().default(false),
  tags: z.array(z.string()).optional().default([])
})

export type GistInput = z.infer<typeof GistSchema>

export async function createGist(input: GistInput) {
  const data = GistSchema.parse(input)
  const supabase = getServerSupabase()
  const slug = slugify(data.title)
  const ex = makeExcerpt(data.body_md)

  const { data: profile, error: pErr } = await supabase.auth.getUser()
  if (pErr || !profile.user) throw new Error('Not authenticated')

  const owner_id = profile.user.id
  // Ensure profile row exists for FK
  await supabase.from('profiles').upsert({ id: owner_id, email: profile.user.email || null })

  const { data: gist, error } = await supabase
    .from('gists')
    .insert({
      owner_id,
      title: data.title,
      subtitle: data.subtitle,
      body_md: data.body_md,
      starred: data.starred,
      public: data.public,
      slug,
      excerpt: ex
    })
    .select('*')
    .single()

  if (error) throw error

  if (data.tags && data.tags.length) {
    // upsert tags, then link
    const { data: upTags, error: tErr } = await supabase
      .from('tags')
      .upsert(data.tags.map((name) => ({ name })), { onConflict: 'name' })
      .select('*')
    if (tErr) throw tErr
    const tagMap = new Map(upTags.map((t) => [t.name.toLowerCase(), t.id]))
    const rows = data.tags
      .map((name) => tagMap.get(name.toLowerCase()))
      .filter(Boolean)
      .map((tag_id) => ({ gist_id: gist.id, tag_id }))
    if (rows.length) {
      const { error: gtErr } = await supabase.from('gist_tags').upsert(rows)
      if (gtErr) throw gtErr
    }
  }

  return gist
}

export async function updateGist(id: string, patch: Partial<GistInput>) {
  const supabase = getServerSupabase()
  const { data: profile, error: pErr } = await supabase.auth.getUser()
  if (pErr || !profile.user) throw new Error('Not authenticated')

  const ex = patch.body_md ? makeExcerpt(patch.body_md) : undefined
  const upd: any = { ...patch }
  if (ex) upd.excerpt = ex
  if (patch.title) upd.slug = slugify(patch.title)

  const { data: gist, error } = await supabase
    .from('gists')
    .update(upd)
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw error

  if (patch.tags) {
    const { data: upTags, error: tErr } = await supabase
      .from('tags')
      .upsert(patch.tags.map((name) => ({ name })), { onConflict: 'name' })
      .select('*')
    if (tErr) throw tErr
    const tagMap = new Map(upTags.map((t) => [t.name.toLowerCase(), t.id]))
    const rows = patch.tags
      .map((name) => tagMap.get(name.toLowerCase()))
      .filter(Boolean)
      .map((tag_id) => ({ gist_id: gist.id, tag_id }))
    const { error: delErr } = await supabase.from('gist_tags').delete().eq('gist_id', gist.id)
    if (delErr) throw delErr
    if (rows.length) {
      const { error: gtErr } = await supabase.from('gist_tags').upsert(rows)
      if (gtErr) throw gtErr
    }
  }

  return gist
}

export async function deleteGist(id: string) {
  const supabase = getServerSupabase()
  const { error } = await supabase.from('gists').delete().eq('id', id)
  if (error) throw error
  return { ok: true }
}

export async function getGistBySlug(slug: string) {
  const supabase = getServerSupabase()
  const { data, error } = await supabase
    .from('gists')
    .select('id, title, subtitle, body_md, starred, public, slug, excerpt, created_at, updated_at')
    .eq('slug', slug)
    .single()
  if (error) throw error
  return data
}

export async function listGists(params: { q?: string; tag?: string; starred?: boolean; public?: boolean; sort?: string; page?: number }) {
  const { q, tag, starred, public: onlyPublic, sort, page = 1 } = params
  const supabase = getServerSupabase()
  let query = supabase
    .from('gists')
    .select('id, title, subtitle, slug, starred, public, excerpt, created_at')

  if (q) query = query.textSearch('search_tsv', q, { type: 'plain' })
  if (starred !== undefined) query = query.eq('starred', starred)
  if (onlyPublic !== undefined) query = query.eq('public', onlyPublic)
  if (tag) {
    const { data: t, error: tErr } = await supabase
      .from('tags')
      .select('id')
      .ilike('name', tag)
      .single()
    if (!tErr && t) {
      const { data: rows, error: rErr } = await supabase
        .from('gist_tags')
        .select('gist_id')
        .eq('tag_id', t.id)
      if (!rErr && rows) {
        query = query.in('id', rows.map((r) => r.gist_id))
      }
    }
  }

  switch (sort) {
    case 'oldest':
      query = query.order('created_at', { ascending: true })
      break
    case 'title':
      query = query.order('title', { ascending: true })
      break
    case 'starred':
      query = query.order('starred', { ascending: false }).order('created_at', { ascending: false })
      break
    default:
      query = query.order('created_at', { ascending: false })
  }

  const limit = 20
  const from = (page - 1) * limit
  const to = from + limit - 1
  query = query.range(from, to)

  const { data } = await query
  return data ?? []
}

export async function updateManyGists(ids: string[], patch: Partial<GistInput>) {
  const supabase = getServerSupabase()
  const { data: profile, error: pErr } = await supabase.auth.getUser()
  if (pErr || !profile.user) throw new Error('Not authenticated')
  if (!ids.length) return { ok: true, count: 0 }
  const { error } = await supabase
    .from('gists')
    .update(patch)
    .in('id', ids)
  if (error) throw error
  return { ok: true }
}

export async function updateGistsByFilter(filter: { q?: string; tag?: string; starred?: boolean; public?: boolean }, patch: Partial<GistInput>) {
  const supabase = getServerSupabase()
  const { data: profile, error: pErr } = await supabase.auth.getUser()
  if (pErr || !profile.user) throw new Error('Not authenticated')
  const owner_id = profile.user.id

  // Build base gists query to find matching ids for this owner
  let q = supabase.from('gists').select('id').eq('owner_id', owner_id)
  if (filter.q) q = q.textSearch('search_tsv', filter.q, { type: 'plain' })
  if (filter.starred !== undefined) q = q.eq('starred', filter.starred)
  if (filter.public !== undefined) q = q.eq('public', filter.public)

  // Apply tag constraint if provided
  let idsByTag: string[] | null = null
  if (filter.tag) {
    const { data: t } = await supabase.from('tags').select('id').ilike('name', filter.tag).single()
    if (t?.id) {
      const { data: rows } = await supabase.from('gist_tags').select('gist_id').eq('tag_id', t.id)
      idsByTag = (rows || []).map((r: any) => r.gist_id)
      if (!idsByTag.length) return { ok: true }
      q = q.in('id', idsByTag)
    } else {
      return { ok: true }
    }
  }

  // Pull ids and update
  const { data: rows } = await q.limit(1000)
  const ids = (rows || []).map((r: any) => r.id)
  if (!ids.length) return { ok: true }
  return updateManyGists(ids, patch)
}
