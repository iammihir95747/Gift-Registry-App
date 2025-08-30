-- Fix avatar display by ensuring bucket is public and accessible
UPDATE storage.buckets 
SET public = true 
WHERE id = 'avatars';

-- Ensure RLS policies allow public read access
DROP POLICY IF EXISTS "Public avatar access" ON storage.objects;
CREATE POLICY "Public avatar access" ON storage.objects
FOR SELECT TO anon, authenticated
USING (bucket_id = 'avatars');

-- Test query to check current avatar URLs
SELECT id, name, avatar_url FROM public.profiles WHERE avatar_url IS NOT NULL LIMIT 5;