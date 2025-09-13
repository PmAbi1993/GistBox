-- Add public column to gists and update policies to require public AND starred for anonymous reads
alter table gists add column if not exists public boolean not null default false;

-- Update policies to include public AND starred
drop policy if exists gists_public_starred_select on gists;
create policy gists_public_starred_select on gists for select using (starred = true and public = true);

drop policy if exists gist_tags_public_starred_select on gist_tags;
create policy gist_tags_public_starred_select on gist_tags for select using (exists (
  select 1 from gists g where g.id = gist_id and g.starred = true and g.public = true
));
