-- Gist X schema
create extension if not exists pg_trgm;

create table if not exists profiles (
  id uuid primary key,
  display_name text,
  email text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists gists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id),
  title text not null,
  subtitle text,
  body_md text not null,
  starred boolean not null default false,
  public boolean not null default false,
  slug text unique,
  excerpt text,
  search_tsv tsvector generated always as (
    setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(subtitle, '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(body_md, '')), 'C') ||
    setweight(to_tsvector('simple', coalesce(array_to_string((
      select array_agg(t.name) from tags t join gist_tags gt on gt.tag_id = t.id where gt.gist_id = gists.id
    ), ' '), '')), 'B')
  ) stored,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists tags (
  id uuid primary key default gen_random_uuid(),
  name citext unique
);

create table if not exists gist_tags (
  gist_id uuid references gists(id) on delete cascade,
  tag_id uuid references tags(id) on delete cascade,
  primary key (gist_id, tag_id)
);

-- Indexes
create index if not exists gists_owner_id_idx on gists(owner_id);
create index if not exists gists_starred_idx on gists(starred);
create index if not exists gists_public_idx on gists(public);
create index if not exists gists_search_tsv_idx on gists using gin (search_tsv);
create index if not exists tags_name_idx on tags(lower(name));
create index if not exists gists_title_trgm_idx on gists using gin (title gin_trgm_ops);
create index if not exists gists_subtitle_trgm_idx on gists using gin (subtitle gin_trgm_ops);

-- RLS (enable; policies in policies.sql)
alter table gists enable row level security;
alter table tags enable row level security;
alter table gist_tags enable row level security;
