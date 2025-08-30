# rork-event-gift-registry-manager-clone
Created by Rork

## Solutions

### 1. Fixing Row Level Security Issue for Image Uploads

When uploading images, you may encounter the error: "Upload error: new row violates row-level security policy". This happens because the storage buckets don't have proper RLS policies configured.

To fix this issue, run the following SQL code in your Supabase SQL editor:

```sql
-- First, ensure the storage schema and buckets exist
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('images', 'images', true),
  ('event-images', 'event-images', true),
  ('giftregistry', 'giftregistry', true),
  ('event-covers', 'event-covers', true),
  ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- Enable RLS on the objects table in storage schema
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Remove any existing conflicting policies
DROP POLICY IF EXISTS "Anyone can upload" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can read" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated can update" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated can delete" ON storage.objects;

-- Create policies for authenticated users to upload and access files
-- Policy for inserting (uploading) objects
CREATE POLICY "Users can upload images" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id IN ('images', 'event-images', 'giftregistry', 'event-covers', 'avatars')
);

-- Policy for selecting (accessing) objects
CREATE POLICY "Public can read images" ON storage.objects FOR SELECT TO anon, authenticated
USING (
  bucket_id IN ('images', 'event-images', 'giftregistry', 'event-covers', 'avatars')
);

-- Policy for updating objects
CREATE POLICY "Users can update their own images" ON storage.objects FOR UPDATE TO authenticated
USING (
  owner = auth.uid()
);

-- Policy for deleting objects
CREATE POLICY "Users can delete their own images" ON storage.objects FOR DELETE TO authenticated
USING (
  owner = auth.uid()
);
```

### Alternative Solution (If the above doesn't work)

If you're still getting the error, try this alternative approach:

```sql
-- Disable RLS temporarily to test if that's the issue
ALTER TABLE storage.objects DISABLE ROW LEVEL SECURITY;

-- Test uploading - if it works, then re-enable RLS and adjust policies
-- ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
```

### Debugging Steps

1. Check if your buckets exist:
   ```sql
   SELECT * FROM storage.buckets;
   ```

2. Check if RLS is enabled on storage.objects:
   ```sql
   SELECT relname, relrowsecurity
   FROM pg_class
   WHERE relname = 'objects' AND relnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'storage');
   ```

3. Check existing policies:
   ```sql
   SELECT * FROM pg_policy WHERE polrelid = 'storage.objects'::regclass;
   ```

### 2. Fixing Deprecated ImagePicker API

The project was using the deprecated `ImagePicker.MediaTypeOptions.Images` API. This has been updated to use the new `['images']` array format in the following files:

1. lib/supabase.ts
2. utils/imageUtils.ts
3. app/gift/create.tsx
4. app/gift/[id]/edit.tsx
5. app/(tabs)/create.tsx
6. app/event/[id]/edit.tsx

All instances of:
```javascript
mediaTypes: ImagePicker.MediaTypeOptions.Images
```

Have been updated to:
```javascript
mediaTypes: ['images']
```

npx eas build -p android --profile development
// run in anroroid in development mod.


eas build --platform android --profile production


