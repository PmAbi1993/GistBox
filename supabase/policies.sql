-- RLS policies for single-owner v1

-- Profiles: user can read/update self
alter table profiles enable row level security;
drop policy if exists profiles_self on profiles;
create policy profiles_self on profiles for all using (auth.uid() = id) with check (auth.uid() = id);

-- Gists: only owner read/write (make public read in future if needed)
drop policy if exists gists_owner_isolation on gists;
create policy gists_owner_isolation on gists for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- Tags: scoped by owner via join on gist_tags (simple approach: allow insert/select for anyone authed, but mutations only tied to their gists)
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

