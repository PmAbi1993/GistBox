-- Allow authenticated users to insert and update tags so upserts succeed
DROP POLICY IF EXISTS tags_write ON tags;
DROP POLICY IF EXISTS tags_insert_authenticated ON tags;
DROP POLICY IF EXISTS tags_update_authenticated ON tags;
CREATE POLICY tags_insert_authenticated ON tags
FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY tags_update_authenticated ON tags
FOR UPDATE USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

