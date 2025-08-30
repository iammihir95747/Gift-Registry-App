-- Fix RLS for image uploads
DROP POLICY IF EXISTS "Event images upload" ON storage.objects;
DROP POLICY IF EXISTS "Gift images upload" ON storage.objects;

CREATE POLICY "Event images upload" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'event-images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Gift images upload" ON storage.objects
FOR INSERT TO authenticated  
WITH CHECK (bucket_id = 'giftregistry' AND auth.uid()::text = (storage.foldername(name))[1]);