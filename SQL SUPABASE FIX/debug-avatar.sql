-- Check current profiles table structure
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'profiles' AND table_schema = 'public';

-- Check if there are any profiles with avatar_url
SELECT id, name, avatar_url FROM public.profiles WHERE avatar_url IS NOT NULL;

-- Check storage buckets
SELECT * FROM storage.buckets WHERE id = 'avatars';