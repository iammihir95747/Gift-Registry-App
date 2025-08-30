-- Fix bucket policies for correct bucket names
INSERT INTO storage.buckets (id, name, public)
VALUES 
  ('event-images', 'event-images', true),
  ('giftregistry', 'giftregistry', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Event images policies
DROP POLICY IF EXISTS "Event images upload" ON storage.objects;
DROP POLICY IF EXISTS "Event images read" ON storage.objects;

CREATE POLICY "Event images upload" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'event-images');

CREATE POLICY "Event images read" ON storage.objects
FOR SELECT TO anon, authenticated
USING (bucket_id = 'event-images');

-- Gift images policies
DROP POLICY IF EXISTS "Gift images upload" ON storage.objects;
DROP POLICY IF EXISTS "Gift images read" ON storage.objects;

CREATE POLICY "Gift images upload" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'giftregistry');

CREATE POLICY "Gift images read" ON storage.objects
FOR SELECT TO anon, authenticated
USING (bucket_id = 'giftregistry');