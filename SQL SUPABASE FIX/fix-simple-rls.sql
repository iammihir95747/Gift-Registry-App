-- Simple RLS fix for image uploads
DROP POLICY IF EXISTS "Event images upload" ON storage.objects;
DROP POLICY IF EXISTS "Gift images upload" ON storage.objects;
DROP POLICY IF EXISTS "Event images read" ON storage.objects;
DROP POLICY IF EXISTS "Gift images read" ON storage.objects;

-- Allow authenticated users to upload to event-images
CREATE POLICY "Event images upload" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'event-images');

-- Allow authenticated users to upload to giftregistry  
CREATE POLICY "Gift images upload" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'giftregistry');

-- Allow public read access
CREATE POLICY "Event images read" ON storage.objects
FOR SELECT TO anon, authenticated
USING (bucket_id = 'event-images');

CREATE POLICY "Gift images read" ON storage.objects
FOR SELECT TO anon, authenticated
USING (bucket_id = 'giftregistry');