-- Create schema
drop extension if exists pg_trgm cascade;
create extension if not exists pg_trgm;
create extension if not exists citext;

-- Create tables
create table if not exists profiles (
  id uuid primary key,
  display_name text,
  email text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- First create the tables without the generated column
create table if not exists gists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id),
  title text not null,
  subtitle text,
  body_md text not null,
  starred boolean not null default false,
  slug text unique,
  excerpt text,
  search_tsv tsvector,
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

-- Create indexes
create index if not exists gists_owner_id_idx on gists(owner_id);
create index if not exists gists_starred_idx on gists(starred);
create index if not exists tags_name_idx on tags(lower(name));
create index if not exists gists_title_trgm_idx on gists using gin (title gin_trgm_ops);
create index if not exists gists_subtitle_trgm_idx on gists using gin (subtitle gin_trgm_ops);

-- Create a function to update the search_tsv column
create or replace function update_gists_search_tsv()
returns trigger as $$
begin
  new.search_tsv := 
    setweight(to_tsvector('simple', coalesce(new.title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(new.subtitle, '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(new.body_md, '')), 'C');
  return new;
end;
$$ language plpgsql;

-- Create a trigger to update search_tsv on insert or update
create or replace trigger gists_search_tsv_trigger
before insert or update on gists
for each row execute function update_gists_search_tsv();

-- Create index for search
create index if not exists gists_search_tsv_idx on gists using gin (search_tsv);

-- Enable RLS
alter table gists enable row level security;
alter table tags enable row level security;
alter table gist_tags enable row level security;

-- Apply RLS policies
-- Profiles: user can read/update self
alter table profiles enable row level security;
drop policy if exists profiles_self on profiles;
create policy profiles_self on profiles for all using (auth.uid() = id) with check (auth.uid() = id);

-- Gists: only owner read/write
drop policy if exists gists_owner_isolation on gists;
create policy gists_owner_isolation on gists for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- Tags: scoped by owner via join on gist_tags
drop policy if exists tags_read on tags;
create policy tags_read on tags for select using (true);

drop policy if exists tags_write on tags;
create policy tags_write on tags for insert with check (exists (
  select 1 from gists g join gist_tags gt on gt.gist_id = g.id where g.owner_id = auth.uid()
));

-- Gist tags: only owner can mutate rows linked to their gists
drop policy if exists gist_tags_owner on gist_tags;
create policy gist_tags_owner on gist_tags for all using (exists (
  select 1 from gists g where g.id = gist_id and g.owner_id = auth.uid()
)) with check (exists (
  select 1 from gists g where g.id = gist_id and g.owner_id = auth.uid()
));
