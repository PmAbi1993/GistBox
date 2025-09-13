-- Public read access for starred gists and their tag links

-- Gists: allow SELECT for starred rows to everyone
DROP POLICY IF EXISTS gists_public_starred_select ON gists;
CREATE POLICY gists_public_starred_select ON gists
  FOR SELECT USING (starred = true);

-- Gist tags: allow SELECT when the linked gist is starred
DROP POLICY IF EXISTS gist_tags_public_starred_select ON gist_tags;
CREATE POLICY gist_tags_public_starred_select ON gist_tags
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM gists g WHERE g.id = gist_id AND g.starred = true
    )
  );
