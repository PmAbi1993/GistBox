Gist X — Markdown-first Personal Gist Site
==========================================

Minimal, fast, and bold — a gist box with an X aesthetic. Create, tag, search, and render Markdown with code highlighting. Supabase powers auth, storage, and search.

Quick Start
-----------
- Prereqs: Node 18+, pnpm (or npm), a Supabase project.
- Copy `.env.local.example` to `.env.local` and fill values:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Supabase Setup
--------------
1. Create a Supabase project and a user for yourself.
2. Run SQL (in order):
   - `supabase/schema.sql`
   - `supabase/policies.sql`
3. Ensure RLS is enabled and policies applied.

Install & Run
-------------
```
pnpm install
pnpm dev
```

Key Commands
------------
- `pnpm dev` — run Next dev server
- `pnpm build && pnpm start` — production build
- `pnpm content:lint` — Agent B stub (remark/frontmatter lint)

Project Structure
-----------------
- `app/` — Next.js App Router
  - `page.tsx` — Dashboard (search, sort, starred)
  - `g/[slug]/page.tsx` — Detail view with Markdown rendering
  - `new/page.tsx` — Create gist (metadata + Markdown editor)
- `app/actions/gists.ts` — CRUD server actions via Supabase
- `components/` — UI building blocks (X-styled)
- `lib/` — Supabase client, utils
- `supabase/` — schema and policies

Theme: X
--------
- Dark by default: true black background, white text, accent `#1D9BF0`.
- Clean lines, high contrast, sparse chrome.

Notes
-----
- Search uses Postgres FTS & trigram indexes. Ensure extensions and indexes are applied.
- Public read is enabled for any gist with `public = true` (no auth required).
- MDX can be added later by swapping `react-markdown` for `next-mdx-remote` or MDX.
