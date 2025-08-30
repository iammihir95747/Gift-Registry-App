-- Complete Avatar Storage Fix
-- This script fixes all avatar-related storage and database issues

-- 1. Ensure avatars bucket exists and is public
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 2. Enable RLS on storage.objects
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- 3. Drop existing conflicting policies
DROP POLICY IF EXISTS "Avatar uploads for authenticated users" ON storage.objects;
DROP POLICY IF EXISTS "Avatar access for everyone" ON storage.objects;
DROP POLICY IF EXISTS "Avatar updates for owners" ON storage.objects;
DROP POLICY IF EXISTS "Avatar deletes for owners" ON storage.objects;

-- 4. Create comprehensive avatar storage policies
-- Allow authenticated users to upload avatars
CREATE POLICY "Avatar uploads for authenticated users" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'avatars' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow everyone to view avatars (public read)
CREATE POLICY "Avatar access for everyone" ON storage.objects
FOR SELECT TO anon, authenticated
USING (bucket_id = 'avatars');

-- Allow users to update their own avatars
CREATE POLICY "Avatar updates for owners" ON storage.objects
FOR UPDATE TO authenticated
USING (
  bucket_id = 'avatars' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow users to delete their own avatars
CREATE POLICY "Avatar deletes for owners" ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'avatars' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- 5. Ensure profiles table has avatar_url column
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url TEXT;

-- 6. Create function to get avatar URL
CREATE OR REPLACE FUNCTION get_avatar_url(user_id UUID)
RETURNS TEXT AS $$
DECLARE
  avatar_path TEXT;
  public_url TEXT;
BEGIN
  -- Get the avatar path from profiles
  SELECT avatar_url INTO avatar_path
  FROM public.profiles
  WHERE id = user_id;
  
  -- If no avatar path, return null
  IF avatar_path IS NULL THEN
    RETURN NULL;
  END IF;
  
  -- If it's already a full URL, return as is
  IF avatar_path LIKE 'http%' THEN
    RETURN avatar_path;
  END IF;
  
  -- Otherwise, construct the public URL
  SELECT 
    'https://hynejcpugcdaolbyrwhy.supabase.co/storage/v1/object/public/avatars/' || avatar_path
  INTO public_url;
  
  RETURN public_url;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. Test the setup
DO $$
BEGIN
  -- Check if avatars bucket exists
  IF NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'avatars') THEN
    RAISE EXCEPTION 'Avatars bucket was not created successfully';
  END IF;
  
  -- Check if RLS is enabled
  IF NOT EXISTS (
    SELECT 1 FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE c.relname = 'objects' 
    AND n.nspname = 'storage' 
    AND c.relrowsecurity = true
  ) THEN
    RAISE EXCEPTION 'RLS is not enabled on storage.objects';
  END IF;
  
  RAISE NOTICE 'Avatar storage setup completed successfully!';
END $$;