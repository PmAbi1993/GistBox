-- Broaden public read access: allow any public gist to be readable
-- and expose its tag links to anonymous users.

-- Gists: public can select rows where public = true
DROP POLICY IF EXISTS gists_public_starred_select ON gists;
DROP POLICY IF EXISTS gists_public_select ON gists;
CREATE POLICY gists_public_select ON gists
FOR SELECT USING (public = true);

-- Gist tags: public can select links for public gists
DROP POLICY IF EXISTS gist_tags_public_starred_select ON gist_tags;
DROP POLICY IF EXISTS gist_tags_public_select ON gist_tags;
CREATE POLICY gist_tags_public_select ON gist_tags
FOR SELECT USING (EXISTS (
  SELECT 1 FROM gists g WHERE g.id = gist_id AND g.public = true
));

