
DROP POLICY IF EXISTS "Avatars publicly readable" ON storage.objects;
DROP POLICY IF EXISTS "Ad images publicly readable" ON storage.objects;

CREATE POLICY "Avatar owner can list" ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Ad image owner can list" ON storage.objects FOR SELECT
  USING (bucket_id = 'ad-images' AND auth.uid()::text = (storage.foldername(name))[1]);
