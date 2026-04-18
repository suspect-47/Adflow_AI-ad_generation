-- Add public/showcase fields to generated_ads
ALTER TABLE public.generated_ads
  ADD COLUMN IF NOT EXISTS is_public BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS like_count INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_generated_ads_public
  ON public.generated_ads(is_public, created_at DESC) WHERE is_public = true;

-- Allow anyone (anon + authenticated) to read ads that are explicitly public
CREATE POLICY "Anyone can view public ads"
ON public.generated_ads
FOR SELECT
TO anon, authenticated
USING (is_public = true);