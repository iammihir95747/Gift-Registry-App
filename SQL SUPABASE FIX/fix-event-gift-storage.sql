-- Fix event and gift image storage
INSERT INTO storage.buckets (id, name, public)
VALUES 
  ('event-covers', 'event-covers', true),
  ('giftregistry', 'giftregistry', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Create policies for event covers
DROP POLICY IF EXISTS "Event covers upload" ON storage.objects;
DROP POLICY IF EXISTS "Event covers read" ON storage.objects;

CREATE POLICY "Event covers upload" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'event-covers');

CREATE POLICY "Event covers read" ON storage.objects
FOR SELECT TO anon, authenticated
USING (bucket_id = 'event-covers');

-- Create policies for gift images
DROP POLICY IF EXISTS "Gift images upload" ON storage.objects;
DROP POLICY IF EXISTS "Gift images read" ON storage.objects;

CREATE POLICY "Gift images upload" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'giftregistry');

CREATE POLICY "Gift images read" ON storage.objects
FOR SELECT TO anon, authenticated
USING (bucket_id = 'giftregistry');