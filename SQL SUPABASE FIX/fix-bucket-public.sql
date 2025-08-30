-- Make avatars bucket public
UPDATE storage.buckets SET public = true WHERE id = 'avatars';

-- Check if file exists
SELECT name FROM storage.objects WHERE bucket_id = 'avatars' LIMIT 5;