# AGENTS.md — Gist Personal Website

> Owner: You (Abhijith P M)  
> Status: v1 (draft for build)  
> Last updated: 13 Sep 2025 (AEST)

## 1) Product Brief
Create a personal “Gist site” where you can write, tag, search, and showcase all your gists (notes, code, tutorials) with a clean dashboard and detailed view. Backed by Supabase for auth, storage, and search. Content is Markdown-first (with fenced code blocks). Optional: MDX for richer embeds.

### Goals
- **Gist CRUD**: Create, read, update, delete gists.
- **Markdown-first content**: Single file can contain prose + code + comments + tutorials.
- **Supabase backend**: Persist gists, tags, stars, and search indices.
- **Dashboard**: List view with search, sort, filters (tags, starred), and quick actions.
- **Detail screen**: Render the full Markdown/MDX with code highlighting.
- **Metadata on save**: `title`, `subtitle`, `starred`, `tags[]`.

### Non‑Goals (v1)
- Multi-user public platform (v1 is single owner; future: public read-only sharing).
- Complex WYSIWYG; the editor is Markdown with preview & slash-commands.

### Why Markdown?
- Human-readable, versionable, and diff-friendly. Great for code + narrative.
- Supports fenced code blocks and inline snippets.
- Easy to render (remark/rehype) and extend to **MDX** later (charts, React components).

> **Note**: You’re right—Markdown is the ideal default. If you later need notebook-like interactivity, switch to **MDX** or store a canonical Markdown plus an AST cache for fast rendering.

---

## 2) System Overview
- **Frontend**: Next.js (App Router), React Server Components, Tailwind, shadcn/ui, lucide-react icons, `react-markdown` or `next-mdx-remote` (optional), code highlighting via `rehype-prism-plus`.
- **Backend**: Supabase (Postgres + Auth + RLS + Edge Functions).
- **Search**: Postgres full-text search (TSVECTOR) + `pg_trgm` for fuzzy search across title, subtitle, body, tags.
- **Storage**: Gists in Postgres as Markdown text; optional object storage for attached assets (images).
- **Auth**: Supabase email/password or OAuth (but single owner in v1). RLS ensures only owner can mutate.

---

## 3) Data Model (Supabase)

### Tables
**`profiles`**
- `id uuid PK` (auth.uid)
- `display_name text`
- `email text`
- Timestamps

**`gists`**
- `id uuid PK DEFAULT gen_random_uuid()`
- `owner_id uuid NOT NULL REFERENCES profiles(id)`
- `title text NOT NULL`
- `subtitle text`
- `body_md text NOT NULL`  // canonical Markdown
- `starred boolean NOT NULL DEFAULT false`
- `slug text UNIQUE`  // generated from title; stable permalinks
- `excerpt text`  // first N chars stripped to preview
- `search_tsv tsvector`  // generated column (title + subtitle + body + tags)
- `created_at timestamptz DEFAULT now()`
- `updated_at timestamptz DEFAULT now()`

**`tags`**
- `id uuid PK`
- `name citext UNIQUE`

**`gist_tags`** (junction)
- `gist_id uuid REFERENCES gists(id) ON DELETE CASCADE`
- `tag_id uuid REFERENCES tags(id) ON DELETE CASCADE`
- `PRIMARY KEY (gist_id, tag_id)`

**`gist_revisions`** (optional v1.1)
- `id uuid PK`
- `gist_id uuid REFERENCES gists(id) ON DELETE CASCADE`
- `body_md text`
- `created_at timestamptz DEFAULT now()`

### Indexes & Search
- `CREATE INDEX gists_owner_id_idx ON gists(owner_id);`
- `CREATE INDEX gists_starred_idx ON gists(starred);`
- `CREATE INDEX tags_name_idx ON tags(LOWER(name));`
- FTS: `ALTER TABLE gists ADD COLUMN search_tsv tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(subtitle, '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(body_md, '')), 'C') ||
    setweight(to_tsvector('simple', coalesce(array_to_string(
      (SELECT array_agg(t.name) FROM tags t JOIN gist_tags gt ON gt.tag_id=t.id WHERE gt.gist_id = gists.id), ' '), '')), 'B')
  ) STORED;`
- `CREATE INDEX gists_search_tsv_idx ON gists USING GIN (search_tsv);`
- Optional: `pg_trgm` for fuzzy search: `CREATE EXTENSION IF NOT EXISTS pg_trgm;` + trigram indexes on title & subtitle.

### Row Level Security (RLS)
Enable RLS on `gists`, `tags`, `gist_tags`, `gist_revisions`.

Policies (single-owner v1):
```sql
-- Enable RLS
ALTER TABLE gists ENABLE ROW LEVEL SECURITY;

-- Only owner can read/write their rows
CREATE POLICY gists_owner_isolation ON gists
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

-- Allow public read (optional):
-- CREATE POLICY gists_public_read ON gists FOR SELECT USING (true);
```

---

## 4) Content Format & Metadata

### Canonical format
- **`body_md`**: Markdown (CommonMark + fenced code blocks). Prefer 80–100 char soft-wrap for diffs.
- **Metadata** is stored as **columns** (source of truth) and may also be embedded as **YAML frontmatter** for portability.

**Example frontmatter + Markdown**
```md
---
title: "Understanding AsyncStream with backpressure"
subtitle: "Swift Concurrency patterns in practice"
starred: true
tags: [swift, concurrency, asyncstream]
---

# Understanding AsyncStream with backpressure

> TL;DR: Use a bounded buffer and finish the stream on teardown.

```swift
for await value in stream {
  // ...
}
```
```

- On save: parse frontmatter → upsert columns and tags; keep entire file as Markdown.
- On render: prefer DB columns, frontmatter acts as backup/export.

---

## 5) API & Edge Functions

### Client-side operations (via Supabase JS)
- `createGist({ title, subtitle, body_md, starred, tags[] })`
- `updateGist(id, patch)`
- `deleteGist(id)`
- `getGistBySlug(slug)` or `getGist(id)`
- `listGists({ q, tag, starred, sort, limit, offset })`

### Search query
- Full-text: `WHERE search_tsv @@ plainto_tsquery($q)`
- Fuzzy: trigram `similarity(title, $q) > 0.2`
- Combine filters: `AND (tag IN tags[]) AND (starred = true)`

### Edge Functions (optional)
- **/functions/ingest-frontmatter**: Normalize frontmatter ↔ columns
- **/functions/reindex**: Batch rebuild TSVECTOR
- **/functions/export**: Export to GitHub repo or local backup

---

## 6) Frontend Architecture (Next.js)

### Pages (App Router)
- `/` → **Dashboard** (list of gists)
  - Search input (debounced), tag chips, starred toggle
  - Sort menu (Newest, Oldest, Title A→Z, Starred first)
  - List item: title · subtitle · tags · star
  - Quick actions: edit, delete, copy link
- `/g/:slug` → **Detail**
  - Render Markdown/MDX + syntax highlighting
  - Metadata header (title, subtitle, tags, star toggle)
  - Share / copy link
- `/new` → **Create/Edit** (same component)
  - Title, subtitle, star, tags (creatable select)
  - Editor: split view (Markdown + preview)
  - Save & publish; autosave draft; keyboard shortcuts (⌘S)

### Components
- `GistCard`, `TagChips`, `SearchBar`, `StarToggle`, `MarkdownViewer`, `MdEditor`, `EmptyState`, `ConfirmDialog`

### State
- Server actions for CRUD; caching via React Query (optional) or RSC data fetching.
- Optimistic updates for star/tags.

### Styling
- Tailwind + shadcn/ui; prefer semantic tokens.

---

## 7) Agents (Autonomous Tasks & Responsibilities)

> This section defines small, focused “agents” (automation units or assistant prompts) you can run locally or in CI to keep content & quality high. They aren’t required at runtime, but codify repeatable tasks.

### Agent A — **Schema & Policy Guard**
- **Goal**: Ensure Supabase schema & RLS conform to this doc.
- **Runs**: pre-commit & CI.
- **Inputs**: `schema.sql`, migrations, `policies.sql`.
- **Actions**: Lint SQL, verify indexes exist, fail CI on drift.
- **Acceptance**: `gists` has RLS, `search_tsv` exists, indexes created.

### Agent B — **Markdown Lint & Frontmatter Normalizer**
- **Goal**: Enforce Markdown style and consistent frontmatter.
- **Runs**: local script `pnpm content:lint`.
- **Inputs**: `body_md`, optional YAML frontmatter.
- **Actions**: `remark` + custom rule to sync frontmatter ↔ DB columns.
- **Acceptance**: No broken headings, fenced blocks valid, frontmatter keys allowed.

### Agent C — **Search Quality Tuner**
- **Goal**: Keep TS queries fast & relevant.
- **Runs**: weekly.
- **Inputs**: recent queries, click-throughs.
- **Actions**: analyze slow queries, suggest indexes; adjust weights.
- **Acceptance**: P95 search < 50ms, CTR ≥ baseline.

### Agent D — **Exporter**
- **Goal**: Backup gists to Git repo (optionally GitHub Gist) as `.md`.
- **Runs**: nightly or manual.
- **Actions**: Pull from DB, write MD with frontmatter, commit.
- **Acceptance**: Zero drift between DB and export branch.

### Agent E — **Content QA**
- **Goal**: Spot check rendering & broken code fences.
- **Runs**: CI (Playwright screenshots of top N gists).
- **Acceptance**: No runtime MDX errors; code blocks highlighted.

---

## 8) Flows

### Create / Save Gist
1. User opens `/new` → enters metadata + Markdown.
2. Client parses frontmatter (if present) → merges with form.
3. **Server action** creates row in `gists`, upserts `tags`, fills `gist_tags`, computes `excerpt`.
4. Trigger to build `search_tsv` (generated column).
5. Client navigates to `/g/:slug`.

### Update Gist
- Similar to create; update `updated_at`. Optionally write to `gist_revisions`.

### Search (Dashboard)
1. Debounced input `q` → server action → SQL (fts + trigram fallback)
2. Apply filters: tags, starred, sort
3. Render list with pagination

### Delete Gist
- Soft delete (optional): add `deleted_at`; hide from UI. v1 can hard delete.

---

## 9) Security & Privacy
- RLS enforced; only owner can write.
- Optional public read for selected gists via signed URLs or `public` flag.
- Rate-limit edge functions.
- Avoid storing secrets in frontmatter; use environment variables.

---

## 10) Performance
- Use RSC for server data. Cache list queries.
- Index `search_tsv`, `title`, `created_at`.
- Pre-compute `excerpt`. Lazy-load heavy code highlighter in client only for editor.

---

## 11) Testing & Quality Gates
- **Unit**: utils (slugify, frontmatter parser).
- **Integration**: CRUD server actions (Vitest).
- **E2E**: Playwright (create → view → search → edit → delete).
- **Visual**: Snapshot Markdown rendering.
- **SQL**: migration tests on ephemeral DB.

**Acceptance Criteria (v1)**
- Create/edit/delete a gist with title, subtitle, star, tags.
- Dashboard shows list w/ search, tag filter, starred filter.
- Detail route renders full Markdown with code highlighting.
- Search returns relevant results for title/body/tag queries in < 100ms (local).

---

## 12) Implementation Guide (Quick Start)

### 12.1 Install & Scaffold
```bash
pnpm dlx create-next-app@latest gist-site --ts --eslint --tailwind --app
cd gist-site
pnpm add @supabase/supabase-js @supabase/ssr zod react-hook-form
pnpm add remark remark-gfm rehype-slug rehype-autolink-headings rehype-prism-plus react-markdown
pnpm add class-variance-authority clsx lucide-react
```

### 12.2 Supabase
- Create project; copy `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Run SQL for tables, indexes, RLS (see §3).

### 12.3 Server Actions (examples)
```ts
// app/actions/gists.ts
'use server'
import { createClient } from '@supabase/ssr'
import { z } from 'zod'

const GistSchema = z.object({
  title: z.string().min(1),
  subtitle: z.string().optional(),
  body_md: z.string().min(1),
  starred: z.boolean().optional().default(false),
  tags: z.array(z.string()).optional().default([]),
})

export async function createGist(formData: FormData) { /* ... */ }
export async function updateGist(id: string, patch: any) { /* ... */ }
export async function deleteGist(id: string) { /* ... */ }
export async function listGists(params: { q?: string; tag?: string; starred?: boolean; sort?: string; page?: number; }) { /* ... */ }
```

### 12.4 UI Sketch (shadcn/ui)
- Dashboard: `Card` list with `Input` (search), `Badge` (tags), `Switch` (star), `DropdownMenu` (sort)
- Detail: `Prose` component wraps `react-markdown`
- Editor: `Textarea` + preview pane

---

## 13) Migration & Export Strategy
- Nightly export (Agent D) to `/content/*.md` with frontmatter.
- Optional GitHub Actions to publish a static export for SEO-friendly snapshots.

---

## 14) Backlog (v1.1+)
- MDX support with interactive sandboxes.
- Public share links with Open Graph cards.
- Revisions (diff viewer).
- Offline drafts & conflict resolution.
- RSS feed / sitemap.

---

## 15) Env & Secrets
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=   # for CI agents only
```

---

## 16) FAQ
**Q: Is Markdown enough for code + tutorials?**  
**A:** Yes. Use fenced blocks, callouts, tables. If you need interactive components, add MDX later.

**Q: Where is metadata stored?**  
**A:** As DB columns (canonical). Frontmatter is optional for portability/export.

**Q: How does search work?**  
**A:** Postgres FTS over title/subtitle/body/tags with weighted ranking; trigram for fuzzy.

---

**Ship It Checklist**
- [ ] Supabase schema migrated with RLS
- [ ] Indexes in place (fts + created_at)
- [ ] CRUD server actions wired
- [ ] Dashboard list + search + filters
- [ ] Detail route render & highlight
- [ ] Editor with autosave, tags, star
- [ ] E2E happy path passing

