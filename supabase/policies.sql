-- RLS policies for single-owner v1

-- Profiles: user can read/update self
alter table profiles enable row level security;
drop policy if exists profiles_self on profiles;
create policy profiles_self on profiles for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists gists_owner_isolation on gists;
create policy gists_owner_isolation on gists for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- Public can read any public gist (no auth required)
drop policy if exists gists_public_starred_select on gists;
drop policy if exists gists_public_select on gists;
create policy gists_public_select on gists for select using (public = true);

drop policy if exists tags_read on tags;
create policy tags_read on tags for select using (true);

-- Allow authenticated users to create and update tags (so upserts work)
drop policy if exists tags_write on tags;
drop policy if exists tags_insert_authenticated on tags;
drop policy if exists tags_update_authenticated on tags;
create policy tags_insert_authenticated on tags for insert with check (auth.uid() is not null);
create policy tags_update_authenticated on tags for update using (auth.uid() is not null) with check (auth.uid() is not null);

-- Gist tags: only owner can mutate rows linked to their gists
drop policy if exists gist_tags_owner on gist_tags;
create policy gist_tags_owner on gist_tags for all using (exists (
  select 1 from gists g where g.id = gist_id and g.owner_id = auth.uid()
)) with check (exists (
  select 1 from gists g where g.id = gist_id and g.owner_id = auth.uid()
));

-- Public can read tag links for public gists (to enable public tag filters)
drop policy if exists gist_tags_public_starred_select on gist_tags;
drop policy if exists gist_tags_public_select on gist_tags;
create policy gist_tags_public_select on gist_tags for select using (exists (
  select 1 from gists g where g.id = gist_id and g.public = true
));
